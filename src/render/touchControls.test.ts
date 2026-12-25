import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { touchControls } from '../data/controls';
import { TouchControls } from './touchControls';

vi.mock('phaser', () => ({
  Input: { Events: { POINTER_DOWN: 'down', POINTER_MOVE: 'move', POINTER_UP: 'up', POINTER_UP_OUTSIDE: 'outside' } },
  Scenes: { Events: { SHUTDOWN: 'shutdown' } },
}));
vi.mock('./ui', () => ({ pinToScreen: () => ({ clear: vi.fn() }) }));

function setup() {
  const handlers = new Map<string, (pointer: object, over: object[]) => void>();
  const scene = {
    add: { graphics: vi.fn() },
    events: { once: vi.fn() },
    time: { now: 1 },
    scale: { width: 568, height: 320 },
    input: {
      on(event: string, handler: (pointer: object, over: object[]) => void, context: unknown) {
        handlers.set(event, handler.bind(context));
      },
    },
  };
  const diagonal = 78 / Math.SQRT2;
  const buttons = [
    { slot: 0, x: 525, y: 267, r: 45 },
    { slot: 2, x: 525 - diagonal, y: 267 - diagonal, r: 35 },
    { slot: 3, x: 525, y: 189, r: 35 },
  ];
  const controls = new TouchControls(scene as unknown as Phaser.Scene, () => buttons, touchControls, vi.fn(), () => true);
  function send(event: string, x: number, y = 189, id = 1, wasCanceled = false, over: object[] = []) {
    handlers.get(event)!({ x, y, id, wasTouch: true, wasCanceled }, over);
  }
  return { controls, send, buttons };
}

describe('touch skill releases', () => {
  it('keeps a short in-button move a tap even past the drag threshold', () => {
    const { controls, send } = setup();
    send('down', 525);
    send('move', 555);
    send('up', 555);
    expect(controls.nextRelease()).toEqual({ slot: 3, dir: undefined, fraction: 1 });
  });

  it('uses the preview vector at the screen edges and cancels on return in all eight directions', () => {
    const { controls, send, buttons } = setup();
    for (const button of buttons.slice(1)) {
      for (const offset of [-16, 0, 16]) {
        const x = button.x + offset;
        const y = button.y;
        for (let i = 0; i < 8; i++) {
          const dx = Math.cos(i * Math.PI / 4);
          const dy = Math.sin(i * Math.PI / 4);
          const length = Math.min(120, dx > 0 ? (567 - x) / dx : Infinity, dy > 0 ? (319 - y) / dy : Infinity);
          send('down', x, y);
          // Walk outwards to the first whole pixel that activates manual aim.
          for (let step = 22; step <= length && !controls.dragAim(); step++) {
            send('move', x + dx * step, y + dy * step);
          }
          expect(controls.dragAim()?.fraction).toBeCloseTo(0.15);
          send('move', x + dx * length, y + dy * length);
          const preview = controls.dragAim()!;
          expect(preview.cancel).toBe(false);
          expect(preview.fraction).toBeCloseTo(1);
          send('up', x + dx * length, y + dy * length);
          expect(controls.nextRelease()).toEqual({ slot: button.slot, dir: { x: preview.dx, y: preview.dy }, fraction: preview.fraction });
          send('down', x, y);
          send('move', x + dx * length, y + dy * length);
          send('up', x, y);
          expect(controls.nextRelease()).toBeUndefined();
        }
      }
    }
  });

  it('cancels a return reported only in the final touch event', () => {
    const { controls, send } = setup();
    send('down', 525);
    send('move', 420);
    send('up', 490);
    expect(controls.nextRelease()).toBeUndefined();
  });

  it('drops system cancellation even outside the canvas', () => {
    const { controls, send } = setup();
    send('down', 525);
    send('move', 420);
    send('outside', 410, 189, 1, true);
    expect(controls.nextRelease()).toBeUndefined();
  });

  it('keeps movement and attack active through a third finger on an interactive HUD control', () => {
    const { controls, send } = setup();
    send('down', 90, 210);
    send('move', 130, 210);
    send('down', 525, 267, 2);
    send('down', 389, 279, 3, false, [{}]);
    send('up', 389, 279, 3);
    expect(controls.moveDirection()).toEqual({ x: 1, y: 0 });
    expect(controls.attackHeld()).toBe(true);
    expect(controls.nextRelease()).toBeUndefined();
  });
});
