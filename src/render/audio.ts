import type { Settings } from '../save/settingsStore';

export const channels = ['master', 'effects', 'music', 'ambience'] as const;
export type Channel = typeof channels[number];
export type Levels = Record<Channel, number>;
const defaults: Levels = { master: 70, effects: 80, music: 35, ambience: 40 };

export function readLevels(settings: Settings): Levels {
  const levels = { ...defaults };
  for (const key of channels) {
    const value = settings.audio?.[key];
    if (typeof value === 'number' && Number.isFinite(value)) levels[key] = Math.max(0, Math.min(100, Math.round(value)));
  }
  return levels;
}

// Gains are relative to the normalised files. Cooldowns group simultaneous hits of one area attack.
const effects = {
  swing: [0.65, 65], hit: [0.7, 85], steel: [0.47, 110], crit: [0.8, 120], ice: [0.65, 140],
  bow: [0.68, 65], fire: [0.58, 100], blast: [0.56, 150], rift: [0.58, 130], bolt: [0.52, 70],
  horn: [0.67, 400], roll: [0.56, 140], bone: [0.4, 180], growl: [0.28, 1650],
  nova: [0.85, 160], roar: [0.83, 650], coin: [0.52, 250], reward: [0.72, 440],
  click: [0.42, 55], craft: [0.65, 160], potion: [0.66, 260],
} as const;
export type Effect = keyof typeof effects;
export type Music = 'menu' | 'battle' | 'boss';
export type Ambience = 'crypt' | 'temple';
const scores = {
  temple: { battle: ['battle', 'limestone', 'sun-court'], boss: ['fallen-king', 'gold-altar'] },
  crypt: { battle: ['corridors', 'ossuary', 'vault'], boss: ['boss', 'collector'] },
} as const;
type Score = typeof scores[Ambience]['battle' | 'boss'][number] | 'menu';
type Track = Score | Ambience;

export function chooseTrack<T extends string>(pool: readonly [T, ...T[]], last?: T): T {
  const choices = pool.filter(id => id !== last);
  return choices.length ? choices[Math.floor(Math.random() * choices.length)]! : pool[0];
}

const alternates = { hit: 'crack', growl: 'rasp', swing: 'slash' } as const;
type Clip = Effect | Track | typeof alternates[keyof typeof alternates];
type Bus = 'music' | 'ambience';
interface Voice { id: Track; source: AudioBufferSourceNode; gain: GainNode }

export class Soundscape {
  private ctx?: AudioContext;
  private buses?: Record<Channel, GainNode>;
  private buffers = new Map<Clip, Promise<AudioBuffer | undefined>>();
  private last = new Map<string, number>();
  private previous = new Map<Effect, Clip>();
  private voices = new Set<AudioBufferSourceNode>();
  private tracks: Partial<Record<Bus, Voice>> = {};
  private wanted: { music: Score; ambience?: Ambience } = { music: 'menu' };
  private recent = new Map<string, Score>();
  private intensity = 1;
  private bass: BiquadFilterNode | undefined;
  private cryptPan: StereoPannerNode | undefined;
  private quiet = false;
  private levels: Levels;
  private disposed = false;

  constructor(settings: Settings) {
    this.levels = readLevels(settings);
  }

  install(): void {
    // Create the only audio context on a real gesture, including iOS touch release.
    for (const name of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(name, this.unlock, true);
    document.addEventListener('visibilitychange', this.visibility);
  }

  destroy(): void {
    this.disposed = true;
    for (const name of ['pointerdown', 'touchend', 'keydown']) window.removeEventListener(name, this.unlock, true);
    document.removeEventListener('visibilitychange', this.visibility);
    void this.ctx?.close().catch(() => {});
    this.buffers.clear();
  }

  private readonly visibility = (): void => {
    if (!this.ctx) return;
    if (document.hidden) {
      for (const voice of this.voices) voice.stop();
      void this.ctx.suspend().catch(() => {});
    } else this.unlock();
  };

  private readonly unlock = (): void => {
    if (this.disposed || document.hidden || typeof AudioContext === 'undefined') return;
    if (!this.ctx) {
      try {
        const c = new AudioContext();
        this.ctx = c;
        const master = c.createGain();
        const limiter = c.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.ratio.value = 8;
        limiter.attack.value = 0.003;
        master.connect(limiter).connect(c.destination);
        const bus = (): GainNode => {
          const node = c.createGain();
          node.connect(master);
          return node;
        };
        this.buses = { master, effects: bus(), music: bus(), ambience: bus() };
        this.applyLevels(this.levels);
        for (const id of Object.keys(effects) as Effect[]) void this.load(id);
        for (const id of Object.values(alternates)) void this.load(id);
      } catch {
        return; // Unsupported audio must never block play.
      }
    }
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  };

  private load(id: Clip): Promise<AudioBuffer | undefined> {
    const existing = this.buffers.get(id);
    if (existing) return existing;
    const ctx = this.ctx!;
    const pending = fetch(import.meta.env.BASE_URL + 'audio/' + id + '.mp3')
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return ctx.decodeAudioData(await response.arrayBuffer());
      })
      .catch(() => {
        this.buffers.delete(id);
        return undefined;
      });
    this.buffers.set(id, pending);
    return pending;
  }

  applyLevels(levels: Levels): void {
    this.levels = levels;
    if (!this.ctx || !this.buses) return;
    for (const key of channels) {
      const dim = this.quiet && (key === 'music' || key === 'ambience') ? 0.35 : 1;
      this.buses[key].gain.setTargetAtTime(levels[key] / 100 * dim, this.ctx.currentTime, 0.025);
    }
    this.sync('music');
    this.sync('ambience');
  }

  scene(music: Music, ambience?: Ambience): void {
    if (music !== 'menu' && ambience) {
      const key = ambience + music;
      const track = chooseTrack<Score>(scores[ambience][music], this.recent.get(key));
      this.recent.set(key, track);
      this.wanted = { music: track, ambience };
    } else this.wanted = { music };
    this.quiet = false;
    this.applyLevels(this.levels);
    if (music === 'battle') this.roomMix('explore', 0);
    else this.setIntensity(1);
  }

  roomMix(state: 'explore' | 'fight' | 'altar', progress: number): void {
    if (this.wanted.ambience === 'crypt') {
      this.setIntensity(state === 'altar' ? 1 : state === 'fight' ? 0.55 + 0.4 * progress : 0.08);
      if (this.ctx && this.cryptPan) {
        this.cryptPan.pan.setTargetAtTime(Math.random() - 0.5, this.ctx.currentTime, 1.2);
      }
    } else this.setIntensity(state === 'fight' ? 1 : 0.55);
  }

  private setIntensity(value: number): void {
    this.intensity = value;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.tracks.music?.gain.gain.setTargetAtTime(value, now, 0.55);
    this.bass?.gain.setTargetAtTime((value - 1) * 16, now, 0.45);
  }

  duck(quiet: boolean): void {
    this.quiet = quiet;
    this.applyLevels(this.levels);
  }

  private sync(bus: Bus): void {
    const ctx = this.ctx;
    if (!ctx || !this.buses) return;
    const id = this.wanted[bus];
    const old = this.tracks[bus];
    if (old && old.id === id) return;
    if (old) {
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.14);
      old.source.stop(ctx.currentTime + 0.8);
      if (bus === 'music') {
        this.bass = undefined;
        if (old.id !== 'menu') this.buffers.delete(old.id);
      } else this.cryptPan = undefined;
      delete this.tracks[bus];
    }
    if (!id || !this.levels.master || !this.levels[bus]) return;
    void this.load(id).then((buffer) => {
      if (!buffer || this.disposed || this.wanted[bus] !== id || this.tracks[bus]) return;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(bus === 'music' ? this.intensity : 1, ctx.currentTime, 0.25);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      if (id === 'menu') {
        // Match the same phase of the sustained note inside both MP3 edges.
        source.loopStart = 0.0243;
        source.loopEnd = 35.28345;
      }
      if (bus === 'music' && id !== 'menu') {
        const bass = this.bass = ctx.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 180;
        bass.gain.value = (this.intensity - 1) * 16;
        source.connect(bass).connect(gain);
      } else if (id === 'crypt') {
        this.cryptPan = ctx.createStereoPanner();
        this.cryptPan.pan.value = Math.random() - 0.5;
        source.connect(this.cryptPan).connect(gain);
      } else source.connect(gain);
      gain.connect(this.buses![bus]);
      source.start();
      this.tracks[bus] = { source, gain, id };
    });
  }

  play(id: Effect, strength = 1, rate = 1, priority = false): void {
    const ctx = this.ctx;
    if (!ctx || this.disposed || !this.buses || document.hidden || !this.levels.master || !this.levels.effects) return;
    const [volume, interval] = effects[id];
    const now = performance.now();
    // Do not let incoming damage suppress our own sword impact or a nearby grunt mask a summon.
    const gate = priority ? id + ':priority' : id;
    if (now - (this.last.get(gate) ?? -Infinity) < interval) return;
    this.last.set(gate, now);
    let clip: Clip = id;
    if (!priority && (id === 'growl' || id === 'swing' || id === 'hit')) {
      if (this.previous.get(id) === id || (!this.previous.has(id) && Math.random() < 0.5)) clip = alternates[id];
      this.previous.set(id, clip);
    }
    void this.load(clip).then((buffer) => {
      if (!buffer || this.disposed || document.hidden || performance.now() - now > 180) return;
      // Reserve three voices for player feedback and warnings in dense packs.
      if (this.voices.size >= (priority ? 14 : 11)) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate * (priority ? 1 : 0.95 + Math.random() * 0.1);
      const gain = ctx.createGain();
      gain.gain.value = volume * strength;
      source.connect(gain).connect(this.buses!.effects);
      this.voices.add(source);
      source.onended = () => this.voices.delete(source);
      source.start();
    });
  }
}
