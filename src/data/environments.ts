// Map environments (docs/design/maps.md «Зони»): the look of a zone's rooms. Visual only — render reads these, core
// never does (zones in maps.ts pick an environment id by map level). Colours are 0xRRGGBB.

/** Floor slabs drawn procedurally over a base tile (temple flagstones with grass in the joints). */
export interface SlabLook {
  /** Stone colours a slab picks from (base tint before weathering). */
  readonly stones: readonly number[];
  /** Lit upper edges / shaded lower edges and the slab's visible thickness. */
  readonly highlight: number;
  readonly shade: number;
  /** Cracks and pits. */
  readonly crack: number;
  /** Grass tufts and moss in the joints. */
  readonly grass: readonly number[];
  /** Gold inlay of the rare ornamented slab (one tile in `goldEvery`). */
  readonly gold: number;
  readonly goldEvery: number;
  readonly mortar: number;
}

export interface MasonryLook {
  readonly sheet: string;
  readonly fire: number;
  readonly ledge: number;
  readonly edge: number;
  readonly shadow: number;
  readonly broken: boolean;
}

export interface AltarLook {
  /** Top / side of the three steps, bottom to top. */
  readonly steps: readonly (readonly [string, string])[];
  readonly runes: string;
  /** Crystal tint once the altar is spent. */
  readonly spent: number;
}

export interface LightLook {
  /** Camera background and the void beyond the room's edges. */
  readonly background: number;
  /** Alpha and colour of the darkness around the hero's light (0: no overlay at all). */
  readonly darkness: number;
  readonly darknessColor: number;
  /** Glows of doors and altars: additive on dark floors; plain alpha on light ones (additive washes out to white). */
  readonly glowBlend: 'add' | 'normal';
  /** Dark under-stroke of rings on the ground (door zone, altar reach) so they read on a light floor. */
  readonly ringShadow?: { readonly color: number; readonly alpha: number };
  /** Soft shadow on the ground under the hero, mobs and allies (light floors: grounds pale skeletons on pale stone). */
  readonly actorShadow?: { readonly color: number; readonly alpha: number };
  /** CSS colour of a dark halo behind centre-screen announcements (their warm glow washes out on a light floor). */
  readonly textHalo?: string;
}

/**
 * The world beyond the room's edges instead of a flat void: a tileable ground with dunes, half-buried ruin fragments
 * and dry bushes, plus drifts of it creeping over the floor's edges. Counts are per room (around it / along its edges).
 */
export interface OutsideLook {
  readonly sand: number;
  readonly sandLight: number;
  readonly sandShadow: number;
  readonly dunes: number;
  readonly fragments: number;
  readonly bushes: number;
  /** Sand drifts over the floor per 1000 world units of room edge. */
  readonly drifts: number;
}

/** Small props inside a room with no effect on play (no collision, drawn under every body and ground ring). */
export interface DecorLook {
  /** Props per 1,000,000 square world units of floor. */
  readonly density: number;
  /** World units props keep from the entry, exit, altar, boss spawn and spawn points (and around obstacles). */
  readonly clearance: number;
  /** Slanted sun rays over the room, with dust motes drifting in them (no motes with prefers-reduced-motion). */
  readonly rays: { readonly count: number; readonly color: number; readonly alpha: number; readonly motes: number };
}

/**
 * The bedrock a dungeon room is carved into, instead of a flat void: a tileable rock sheet, rough boulders hugging the
 * walls and ledge, stalagmites and a few chasms with a faint glow from the abyss. Counts are per room.
 */
export interface BedrockLook {
  readonly rock: number;
  readonly rockLight: number;
  readonly rockDark: number;
  readonly crack: number;
  readonly boulders: number;
  readonly stalagmites: number;
  readonly chasms: number;
  /** Glow out of the chasms, drawn above the darkness so it is seen from afar (keep it faint). */
  readonly chasmGlow: number;
  readonly chasmGlowAlpha: number;
}

/** A warm light island in the dark (candles, braziers): a soft glow on the floor and a softer one above the darkness. */
export interface FlameLight {
  readonly count: number;
  readonly color: number;
  /** Glow size, multiples of a 64 px dot. */
  readonly scale: number;
  /** Alpha of the glow above the darkness (the floor glow under it is stronger). */
  readonly alpha: number;
}

/** Dungeon props with no effect on play (no collision; under every body, ground ring and floor effect). */
export interface CryptDecorLook {
  /** Small props (bones, skulls, cloth, weapons) per 1,000,000 square world units of floor. */
  readonly density: number;
  /** Flat marks (cracks, puddles) per 1,000,000 square world units. */
  readonly flats: number;
  /** World units props and lights keep from the entry, exit, altar, boss spawn and spawn points. */
  readonly clearance: number;
  readonly cloth: readonly number[];
  readonly rust: readonly number[];
  readonly web: number;
  readonly puddle: number;
  readonly candles: FlameLight;
  readonly braziers: FlameLight;
  /** Low fog banks along the walls and in corners. */
  readonly fog: { readonly count: number; readonly color: number; readonly alpha: number };
  /** Ghost wisps drifting about (none with prefers-reduced-motion), drawn above the darkness. */
  readonly wisps: { readonly count: number; readonly color: number; readonly alpha: number };
}

export interface EnvironmentLook {
  readonly id: string;
  readonly floor: SlabLook;
  readonly masonry: MasonryLook;
  readonly altar: AltarLook;
  readonly light: LightLook;
  readonly outside?: OutsideLook;
  readonly decor?: DecorLook;
  readonly bedrock?: BedrockLook;
  readonly crypt?: CryptDecorLook;
}

/** Cold slate and ghost fire in the lower halls. */
const crypt: EnvironmentLook = {
  id: 'crypt',
  floor: {
    stones: [0x535467, 0x484c5c, 0x4b505d, 0x595a67, 0x505260],
    highlight: 0x9599a7, shade: 0x26232f, crack: 0x191723, mortar: 0x191724,
    grass: [], gold: 0x8e9185, goldEvery: 73,
  },
  masonry: {
    sheet: 'crypt', fire: 0x49ffcc, ledge: 0x252437, edge: 0x646579, shadow: 0x0d0b1b, broken: false,
  },
  altar: {
    steps: [
      ['#4a4250', '#221e27'],
      ['#5a5160', '#2a252e'],
      ['#6d6372', '#332d38'],
    ],
    runes: 'rgba(200,170,255,0.55)',
    spent: 0x4a4450,
  },
  light: { background: 0x07070a, darkness: 0.78, darknessColor: 0x070719, glowBlend: 'add' },
  // Designer decision 2026-10-27 (maps.md «Зони»): the crypt comes alive too — bedrock and chasms outside, bones,
  // candles, braziers, cobwebs, fog and ghost wisps inside. Cold violet abyss glow matches the altar palette.
  bedrock: {
    rock: 0x2b2631,
    rockLight: 0x5a5262,
    rockDark: 0x121016,
    crack: 0x0a080c,
    boulders: 34,
    stalagmites: 12,
    chasms: 3,
    chasmGlow: 0x8a5cff,
    chasmGlowAlpha: 0.15,
  },
  crypt: {
    density: 12,
    flats: 7,
    clearance: 110,
    // Faded, dusty cloth (never red: on the floor it would read as blood, PEGI 12).
    cloth: [0x4f4560, 0x2e2838, 0x6e6280],
    rust: [0x7a4a2a, 0x5e5a58, 0x8c5a32],
    web: 0xd8d4e0,
    puddle: 0x1a2430,
    candles: { count: 3, color: 0xffb050, scale: 2.4, alpha: 0.16 },
    braziers: { count: 2, color: 0xff9a40, scale: 3.6, alpha: 0.22 },
    fog: { count: 7, color: 0x9aa6a8, alpha: 0.12 },
    wisps: { count: 6, color: 0x8affc4, alpha: 0.45 },
  },
};

/**
 * Sunlit temple ruins (designer decision 2026-10-27): light weathered sandstone, grass between the slabs, gold
 * accents, daylight — only a soft warm vignette instead of the darkness, so the game starts in the light.
 */
const temple: EnvironmentLook = {
  id: 'temple',
  floor: {
    stones: [0xb79b77, 0xa99072, 0xb39b80, 0xc3a681, 0xaa9177],
    highlight: 0xffe0ac, shade: 0x564437, crack: 0x493936, mortar: 0x4d4033,
    grass: [0x536632, 0x727831, 0x515c27, 0x949048], gold: 0xe9bc66, goldEvery: 67,
  },
  masonry: {
    sheet: 'temple', fire: 0xff8f26, ledge: 0x645041, edge: 0xd9b37d, shadow: 0x281c28, broken: true,
  },
  // Designer decision 2026-10-27 (maps.md «Зони»): sand and dunes beyond the ruins, small props inside the rooms.
  outside: {
    sand: 0x94724f,
    sandLight: 0xcc9f68,
    sandShadow: 0x533736,
    dunes: 24,
    fragments: 18,
    bushes: 56,
    drifts: 5,
  },
  decor: {
    density: 15,
    clearance: 120,
    rays: { count: 3, color: 0xffdc98, alpha: 0.13, motes: 10 },
  },
  altar: {
    // Darker, warmer sandstone than the floor so the altar stands out of it; gold runes.
    steps: [
      ['#b59f76', '#6f5a3c'],
      ['#c7b28a', '#7d6744'],
      ['#d9c7a0', '#8a7350'],
    ],
    runes: 'rgba(240,190,70,1)',
    spent: 0x9a8f80,
  },
  light: {
    background: 0x94724f,
    darkness: 0.47,
    darknessColor: 0x1d1525,
    glowBlend: 'normal',
    ringShadow: { color: 0x2a1c0a, alpha: 0.45 },
    actorShadow: { color: 0x3a2810, alpha: 0.49 },
    textHalo: 'rgba(26,16,6,0.85)',
  },
};

export const environments: Readonly<Record<string, EnvironmentLook>> = { crypt, temple };

/** Used when a map has no zone or names an unknown environment. */
export const DEFAULT_ENVIRONMENT = 'crypt';
