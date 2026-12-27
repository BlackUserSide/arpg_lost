import { describe, expect, it, vi } from 'vitest';
import { classes } from '../data/classes';
import { PLAYER_ID } from '../core/world/world';
import { chooseTrack, readLevels, Soundscape } from './audio';
import { combatAudio } from './combatAudio';

const pos = { x: 0, y: 0 };

describe('sound settings', () => {
  it('excludes the previous track whenever another track exists', () => {
    expect(chooseTrack(['a'], 'a')).toBe('a');
    expect(chooseTrack(['a', 'b'], 'b')).toBe('a');
    expect(chooseTrack(['a', 'b', 'c'], 'a')).not.toBe('a');
  });

  it('keeps mute, bounds corrupt levels and defaults missing channels', () => {
    expect(readLevels({ audio: { master: 0, effects: 122, ambience: -8, music: NaN } }))
      .toEqual({ master: 0, effects: 100, ambience: 0, music: 35 });
  });

  it('works before a gesture, even without browser audio support', () => {
    const audio = new Soundscape({});
    audio.scene('battle', 'crypt');
    audio.play('growl');
    audio.duck(true);
    audio.scene('menu');
  });
});

describe('combat audio', () => {
  it('covers every hero attack, including misses', () => {
    for (const hero of Object.values(classes)) {
      for (const action of [hero.basicAttack, ...hero.skills]) {
        const play = vi.fn();
        combatAudio({ play }, { type: 'action', actionId: action.id, facing: pos });
        expect(play, action.id).toHaveBeenCalled();
      }
    }
  });

  it('keeps magic casts distinct from melee and reserves ice for cold impacts', () => {
    const play = vi.fn();
    const cast = { type: 'action', actionId: 'fireball', facing: pos } as const;
    combatAudio({ play }, { ...cast, actionId: 'wand_bolt' });
    combatAudio({ play }, cast);
    combatAudio({ play }, cast, undefined, true);
    combatAudio({ play }, { ...cast, type: 'echo', pos }, undefined, true);
    for (const actionId of ['fireball', 'explosive_trap']) {
      const area = { type: 'area', actionId, origin: pos, facing: pos, radius: 1, angleDeg: 360 } as const;
      combatAudio({ play }, area);
      combatAudio({ play }, area, undefined, true);
    }
    expect(play.mock.calls.map(args => args[0])).toEqual([
      'bolt', 'fire', 'rift', 'rift', 'blast', 'ice', 'blast', 'ice',
    ]);
  });

  it('distinguishes shields, critical strikes and damage taken without per-tick audio', () => {
    const play = vi.fn();
    const hit = { type: 'hit', pos, targetId: PLAYER_ID + 1, amount: 4, isCrit: false } as const;
    combatAudio({ play }, { ...hit, source: 'zone' });
    combatAudio({ play }, { ...hit, source: 'ally' });
    combatAudio({ play }, { ...hit, amount: 0 });
    expect(play).not.toHaveBeenCalled();
    combatAudio({ play }, hit, 'shieldbearer');
    combatAudio({ play }, { ...hit, isCrit: true });
    combatAudio({ play }, { ...hit, isCrit: true, targetId: PLAYER_ID });
    expect(play.mock.calls.map(args => args[0])).toEqual(['steel', 'hit', 'crit', 'hit']);
  });

  it('warns on wind-up, then accents each ability separately', () => {
    const play = vi.fn();
    for (const kind of ['nova', 'projectileFan', 'summon', 'groundZones', 'charge'] as const) {
      const cast = { id: 1, abilityId: kind, kind, pos };
      combatAudio({ play }, { type: 'mobCast', ...cast, dir: pos, duration: 1 });
      combatAudio({ play }, { type: 'mobAbility', ...cast });
    }
    expect(play.mock.calls.map(args => args[0])).toEqual(['nova', 'blast', 'nova', 'bow', 'nova', 'growl', 'nova', 'rift', 'nova', 'growl']);
    expect(play.mock.calls.every(args => args[3] === true)).toBe(true);
  });
});
