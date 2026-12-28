import type { CharacterRecord } from '../core/progression/profile';
import type { RunState } from '../core/run/types';
import type { Policy } from '../../supabase/functions/beta-events/contract';
import { batch, deliver, emptyQueue, prune, settle, type DeliveryStats, type EventRow, type Queue } from './betaDelivery';

export interface BetaConfig {
  policy: Policy;
  build: string;
  endpoint: string;
  erase: (id: string, proof: string) => Promise<boolean>;
}

type Choice = 'ask' | 'on' | 'off' | 'deleting';
type Hero = Pick<CharacterRecord, 'id' | 'classId' | 'level'>;
type Run = Pick<RunState, 'mapLevel' | 'mission' | 'chapterTarget'>;
type Result = Pick<RunState, 'status' | 'failReason' | 'elapsed'>;

interface State {
  choice: Choice;
  identity?: { id: string; proof: string };
  heroes: Record<string, string>;
  qa: 'clean' | 'used' | 'unknown';
  signature: string | null;
  queue: Queue;
}

export const KEY = 'arpg.beta.events.v1';
const uuid = () => crypto.randomUUID();
const validId = (value: unknown) => typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value);

// All profile and scene hooks snapshot only the fields needed at the boundary.
// Storage work runs later under a short cross-tab lock, never around gameplay.
export class BetaEvents {
  readonly stats: DeliveryStats = { conflicts: 0, rejected: {} };
  choice: Choice | 'unavailable' = 'unavailable';
  hasHistory = false;
  private session: string | undefined;
  private run: string | undefined;
  private installation: string | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private expiry: ReturnType<typeof setTimeout> | undefined;
  private request: AbortController | undefined;
  private stopped = false;
  private ready = false;

  constructor(private readonly config: BetaConfig) {}

  private stop(): void {
    this.session = this.run = undefined;
    clearTimeout(this.timer);
    clearTimeout(this.expiry);
    this.timer = undefined;
    this.request?.abort();
  }

  private async update(change: (s: State) => void, initialize = false): Promise<boolean> {
    if (this.stopped) return false;
    try {
      return await navigator.locks.request(KEY, () => {
        const raw = localStorage.getItem(KEY);
        if (!raw && !initialize) throw Error();
        const s: State = raw ? JSON.parse(raw) : {
          choice: 'ask', heroes: {}, qa: 'unknown', signature: null, queue: emptyQueue(),
        };
        if (s.identity && (!validId(s.identity.id) || !validId(s.identity.proof) || s.identity.id === s.identity.proof)) throw Error();
        if ((s.choice === 'on' || s.choice === 'deleting') && !s.identity) throw Error();
        if (!initialize && this.installation !== s.identity?.id) this.stop();
        if (s.choice !== 'on') this.stop();
        const now = Date.now();
        const { policy } = this.config;
        if (now < policy.start || now >= policy.end) {
          this.stop();
          s.queue = emptyQueue();
          s.choice = 'off';
        } else {
          change(s);
          if (s.choice === 'on' && s.identity) prune(s.queue, s.identity.id, policy, Date.now());
          else s.queue = emptyQueue();
        }
        const next = JSON.stringify(s);
        if (raw !== next || initialize) {
          localStorage.setItem(KEY, next);
          if (localStorage.getItem(KEY) !== next) throw Error();
        }
        this.installation = s.identity?.id;
        this.hasHistory = !!s.identity;
        this.choice = s.choice;
        if (this.session) {
          clearTimeout(this.expiry);
          const oldest = s.queue.events[0];
          const deadline = oldest ? Math.min(policy.end, Date.parse(String(oldest.at)) + 30 * 86400000) : policy.end;
          this.expiry = setTimeout(() => this.sync(), Math.min(2147483647, deadline - Date.now()));
        }
        return true;
      });
    } catch {
      this.stop();
      this.stopped = true;
      this.choice = 'unavailable';
      return false;
    }
  }

  async menu(hasCharacter: boolean, signature: string | null, fresh: boolean): Promise<boolean> {
    if (this.ready) return false;
    this.ready = true;
    await this.update(s => {
      if (fresh || !signature || signature !== s.signature) {
        s.heroes = {};
        s.qa = fresh ? 'clean' : 'unknown';
      }
      s.signature = signature;
      this.start(s, hasCharacter);
    }, true);
    this.schedule();
    return this.choice === 'ask';
  }

  saved(signature: string | null, ids: string[]): void {
    if (!this.ready) return;
    void this.update(s => {
      s.signature = signature;
      for (const id of Object.keys(s.heroes)) if (!ids.includes(id)) delete s.heroes[id];
    });
  }

  qaUsed(): void {
    void this.update(s => { s.qa = 'used'; });
  }

  async consent(on: boolean, hasCharacter: boolean): Promise<void> {
    this.stop();
    await this.update(s => {
      if (s.choice === 'deleting') return;
      s.choice = on ? 'on' : 'off';
      if (on) {
        s.identity ??= { id: uuid(), proof: uuid() };
        this.start(s, hasCharacter);
      }
    });
    this.schedule();
  }

  async erase(): Promise<boolean> {
    this.stop();
    let identity: State['identity'];
    if (!await this.update(s => {
      identity = s.identity;
      if (identity) s.choice = 'deleting';
    }) || !identity) return false;
    try {
      if (!await this.config.erase(identity.id, identity.proof)) return false;
    } catch {
      return false;
    }
    return this.update(s => {
      if (s.choice !== 'deleting' || s.identity?.id !== identity?.id) return;
      delete s.identity;
      s.heroes = {};
      s.choice = 'off';
    });
  }

  private start(s: State, hasCharacter: boolean): void {
    if (s.choice !== 'on') return;
    this.session = uuid();
    this.append(s, { event: 'session_started', has_character: hasCharacter }, Date.now());
  }

  private append(s: State, fields: EventRow, at: number): void {
    if (!this.session || !s.identity || s.choice !== 'on') return;
    s.queue.events.push({
      v: 1, event_id: uuid(), session_id: this.session, installation_id: s.identity.id,
      build_id: this.config.build, at: new Date(at).toISOString(), qa: s.qa, ...fields,
    });
  }

  private capture(fields: (s: State) => EventRow | undefined): void {
    const session = this.session;
    if (!session) return;
    const at = Date.now();
    void this.update(s => {
      if (session !== this.session) return;
      const event = fields(s);
      if (event) this.append(s, event, at);
    }).then(() => this.schedule());
  }

  created({ id, classId }: Hero): void {
    this.capture(s => ({ event: 'character_created', character_id: s.heroes[id] = uuid(), class_id: classId }));
  }

  started({ id, classId, level }: Hero, run: Run): void {
    const mission = run.mission ? { mission: run.mission.kind, target: run.mission.target }
      : run.chapterTarget !== undefined ? { mission: 'chapter_boss', target: run.chapterTarget } : { mission: 'standard' };
    const map = run.mapLevel;
    this.capture(s => ({
      event: 'run_started', run_id: this.run = uuid(), character_id: s.heroes[id] ??= uuid(),
      class_id: classId, level_before: level, map_level: map, ...mission,
    }));
  }

  ended({ status, failReason, elapsed }: Result, level: number, confirmed: boolean): void {
    const outcome = status === 'won' ? 'won' : status === 'failed' ? failReason : null;
    this.capture(() => {
      const id = this.run;
      this.run = undefined;
      if (!id || !outcome || (outcome === 'abandoned' && !confirmed)) return;
      return { event: 'run_ended', run_id: id, outcome, elapsed_s: Math.floor(elapsed), level_after: level };
    });
  }

  private schedule(delay = 1500): void {
    if (!this.session || this.timer || this.request) return;
    this.timer = setTimeout(() => void this.flush(), Math.min(delay, 2147483647));
  }

  async flush(hide = false): Promise<void> {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!this.session || this.request) return;
    const controller = new AbortController();
    this.request = controller;
    let sent: EventRow[] = [];
    let delay = 0;
    try {
      await this.update(s => {
        if (!this.session || !s.queue.events.length) return;
        prune(s.queue, s.identity!.id, this.config.policy, Date.now());
        delay = s.queue.retryAt - Date.now();
        if (delay <= 0) sent = batch(s.queue);
      });
      if (!sent.length || controller.signal.aborted || !this.session) return;
      const session = this.session;
      const reply = await deliver(this.config.endpoint, sent, controller, hide);
      await this.update(s => {
        if (this.session !== session) return;
        settle(s.queue, sent, reply, this.stats, Date.now());
        delay = s.queue.events.length ? Math.max(1000, s.queue.retryAt - Date.now()) : 0;
      });
    } finally {
      this.request = undefined;
      if (delay > 0) this.schedule(delay);
    }
  }

  sync(): void {
    void this.update(() => {});
  }

  destroy(): void {
    this.stop();
    this.stopped = true;
  }
}
