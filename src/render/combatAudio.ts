import { PLAYER_ID, type WorldEvent } from '../core/world/world';
import type { Soundscape } from './audio';

export function combatAudio(sound: Pick<Soundscape, 'play'>, event: WorldEvent, sprite?: string, cold = false): void {
  switch (event.type) {
    case 'action':
    case 'counter':
    case 'echo':
      switch (event.actionId) {
        case 'warrior_strike': return sound.play('swing', 0.78, 1.45);
        case 'cleave': return sound.play('swing', 1, 0.98);
        case 'shield_charge':
          sound.play('steel', 0.8, 0.73);
          return sound.play('roll', 0.9, 0.78);
        case 'battle_cry': return sound.play('horn', 0.87, 0.68);
        case 'volley':
          sound.play('swing', 0.54, 1.55);
          return sound.play('bow', 1.15, 0.79);
        case 'ranger_bolt':
          sound.play('swing', 0.32, 1.9);
          return sound.play('bow');
        case 'explosive_trap': return sound.play('craft', 0.78, 0.73);
        case 'roll': return sound.play('roll');
        case 'wand_bolt': return sound.play('bolt', 0.55, 1.08);
        case 'fireball':
          // Keep the ice cue available for an immediate close-range impact.
          if (cold) return sound.play('rift', 0.85, 1.65);
          return sound.play('fire');
        case 'frost_nova': return sound.play('ice', 1.2, 0.82);
        case 'teleport': return sound.play('rift', 0.78, 0.86);
      }
      break;
    case 'area':
      if (event.source === 'deathExplosion' || event.actionId === 'fireball' || event.actionId === 'explosive_trap') {
        sound.play(cold || event.damageType === 'cold' ? 'ice' : 'blast');
      }
      break;
    case 'hit':
      if (event.amount <= 0 || event.source) return;
      if (event.targetId === PLAYER_ID) return sound.play('hit', 0.73, 0.73, true);
      if (event.isCrit) return sound.play('crit', 1.25, 1, true);
      if (sprite === 'shieldbearer') sound.play('steel', 0.78);
      sound.play('hit', 0.94);
      break;
    case 'mobAttack':
      if (sprite === 'skeleton_archer') return sound.play('bow', 0.5, 0.78);
      return sound.play('growl', 0.52, 0.81);
    case 'death':
      sound.play('bone', 1.25, 0.84);
      return sound.play('ice', 0.35, 0.72);
    case 'mobCast': {
      const rate = { nova: 0.79, summon: 0.62, projectileFan: 1.38, groundZones: 1.08, charge: 1, heal: 1 }[event.kind];
      return sound.play('nova', 1, rate, true);
    }
    case 'mobAbility':
      switch (event.kind) {
        case 'nova': return sound.play('blast', 1.3, 0.74, true);
        case 'summon': return sound.play('growl', 1.9, 0.62, true);
        case 'projectileFan': return sound.play('bow', 1.45, 0.59, true);
        case 'charge': return sound.play('growl', 1, 0.81, true);
        case 'groundZones': return sound.play('rift', 0.7, 0.72, true);
      }
      break;
    case 'mobPhase': if (event.transition !== undefined) sound.play('roar', 1, 0.89, true); break;
    case 'mobCastInterrupted': return sound.play('steel', 0.7, 1.28);
    case 'hostileZoneErupt':
      if (event.abilityId === 'venomSpit') return sound.play('rift', 0.38, 1.25);
      return sound.play('blast', 0.82, 0.82);
    case 'potionDrink': return sound.play('potion', 1, 1, true);
    case 'levelUp': return sound.play('reward', 1, 0.94, true);
    case 'supportDrop': return sound.play('coin');
    case 'playerDeath': return sound.play('nova', 0.85, 0.52, true);
  }
}
