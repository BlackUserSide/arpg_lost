import type { PassiveNodeDef } from '../core/passives/types';

// Engravings in a 20 × 20 local square. Keep silhouettes readable at low zoom.
const marks = {
  sword: [-8,6,-4,2,-7,-1,-5,-3,-2,0,5,-8,9,-9,8,-5,0,2,3,5,1,7,-2,4,-6,8],
  arrow: [-9,9,-7,3,1,-5,-3,-6,9,-9,6,3,5,-1,-3,7],
  star: [0,-10,3,-3,9,0,3,3,0,10,-3,3,-9,0,-3,-3],
  shield: [0,-9,8,-6,7,3,0,10,-7,3,-8,-6],
  heart: [0,-4,5,-8,9,-5,9,0,0,9,-9,0,-9,-5,-5,-8],
  bolt: [1,-10,8,-10,1,-1,7,-1,-5,10,-1,2,-8,2],
  wing: [-9,-5,10,-8,6,-3,-3,-2,6,0,2,3,-5,3,1,6,-5,9],
  drop: [0,-10,7,1,6,6,0,10,-6,6,-7,1],
  crystal: [0,-10,7,-3,5,5,0,10,-5,5,-7,-3],
  fang: [-9,-8,-3,-5,-1,5,1,5,3,-5,9,-8,5,5,0,10,-5,5],
  shards: [-9,-6,0,-9,-3,0,4,-6,9,-4,0,10,0,2,-5,5],
  trap: [-9,-6,-3,1,0,-5,3,1,9,-6,7,5,0,9,-7,5],
  flame: [-2,-10,5,-4,8,3,4,9,0,4,-3,9,-8,4,-7,-4,-4,0,0,-4],
  cross: [-3,-9,3,-9,3,-3,9,-3,9,3,3,3,3,9,-3,9,-3,3,-9,3,-9,-3,-3,-3],
};
type Mark = keyof typeof marks;
const symbols: Partial<Record<string, Mark>> = {
  warrior: 'sword', ranger: 'arrow', mage: 'star',
  berserker: 'fang', guardian: 'shield', sniper: 'arrow', trapper: 'trap', pyromancer: 'flame', cryomancer: 'shards',
  k_blood: 'drop', k_precise: 'star', k_crystal: 'crystal', k_swift: 'wing', k_leech: 'fang', k_glass: 'shards',
  life: 'heart', lifeRegen: 'cross', armour: 'shield', energyShield: 'crystal', energyShieldRegen: 'crystal',
  critChance: 'star', critMultiplier: 'star', movementSpeed: 'wing', attackSpeed: 'bolt', castSpeed: 'bolt',
  cooldownRecovery: 'bolt', resource: 'drop', resourceRegen: 'drop', fireResistance: 'shield',
  spell: 'star', projectile: 'arrow', fire: 'flame', cold: 'shards', lightning: 'bolt', trap: 'trap',
};

export function engrave(g: Phaser.GameObjects.Graphics, node: PassiveNodeDef, x: number, y: number,
  radius: number, color: number, alpha: number): void {
  const mod = node.modifiers?.[0];
  const mark = symbols[node.id] ?? symbols[node.classId ?? ''] ?? symbols[mod?.stat ?? '']
    ?? symbols[mod?.tags?.[0] ?? ''] ?? symbols[node.specId ?? ''] ?? 'sword';
  const points = marks[mark];
  const scale = radius / 10;
  g.fillStyle(color, alpha).beginPath();
  g.moveTo(x + points[0]! * scale, y + points[1]! * scale);
  for (let i = 2; i < points.length; i += 2) g.lineTo(x + points[i]! * scale, y + points[i + 1]! * scale);
  g.closePath().fillPath();
}
