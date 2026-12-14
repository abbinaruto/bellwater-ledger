// Bellwater Ledger — the lake's cast of characters: fish species, fishing spots,
// gear on the dockside shop shelf, baits, and weather. Pure data, no logic, so the
// simulation (fishing.js), the painter (render.js) and the panels (ui.js) all read
// the same tables and the dossier outline names exactly what the game contains.

// Rarity tiers drive value, fight strength and how the ledger stars a catch.
export const RARITY = [
  { name: 'Common', stars: 1, color: '#b8c7c2' },
  { name: 'Uncommon', stars: 2, color: '#7fd08c' },
  { name: 'Rare', stars: 3, color: '#5fb6e8' },
  { name: 'Epic', stars: 4, color: '#c792ea' },
  { name: 'Legendary', stars: 5, color: '#ffb84d' },
];

// Sixteen species. Each names where it lives (spots), when it feeds (time),
// the weather it loves, the bait it cannot resist, how deep it cruises
// (0 surface .. 1 the bottom), and how it is painted: body/belly/fin colours,
// a pattern (plain, stripes, spots, bands, glow), and a body shape factor.
export const SPECIES = [
  { id: 'minnow', name: 'Copper Minnow', rarity: 0, size: [8, 16], value: 4, strength: 0.35,
    spots: ['shallows', 'millrace'], time: 'day', weather: 'any', bait: 'crumb', depth: 0.25,
    body: '#c98a4b', belly: '#f2d7ae', fin: '#a96a33', pattern: 'plain', shape: 0.82,
    blurb: 'First fish of every Bellwater childhood.' },
  { id: 'perch', name: 'Reed Perch', rarity: 0, size: [14, 30], value: 9, strength: 0.55,
    spots: ['shallows', 'chapel'], time: 'any', weather: 'any', bait: 'worm', depth: 0.45,
    body: '#7fa653', belly: '#e8e3b0', fin: '#d97b3f', pattern: 'stripes', shape: 1.0,
    blurb: 'Striped bully of the reed beds.' },
  { id: 'dace', name: 'Silver Dace', rarity: 0, size: [12, 24], value: 8, strength: 0.5,
    spots: ['millrace', 'shallows'], time: 'dawn', weather: 'clear', bait: 'crumb', depth: 0.3,
    body: '#aebfc6', belly: '#eef4f2', fin: '#7e97a1', pattern: 'plain', shape: 0.9,
    blurb: 'Flashes like a dropped coin at first light.' },
  { id: 'bream', name: 'Bell Bream', rarity: 1, size: [22, 44], value: 18, strength: 0.8,
    spots: ['chapel', 'shallows'], time: 'dusk', weather: 'any', bait: 'worm', depth: 0.65,
    body: '#8d9a5b', belly: '#dcd9a8', fin: '#6c7a45', pattern: 'bands', shape: 1.18,
    blurb: 'Deep-bodied; tolls against the sunken pews.' },
  { id: 'trout', name: 'Millrace Trout', rarity: 1, size: [24, 48], value: 26, strength: 1.05,
    spots: ['millrace'], time: 'dawn', weather: 'rain', bait: 'spinner', depth: 0.4,
    body: '#9a7b4f', belly: '#f0dfbc', fin: '#c2543a', pattern: 'spots', shape: 0.95,
    blurb: 'Runs the wheel-race like it owns the mill.' },
  { id: 'pike', name: 'Chapel Pike', rarity: 2, size: [45, 92], value: 55, strength: 1.55,
    spots: ['chapel', 'shallows'], time: 'dusk', weather: 'fog', bait: 'spinner', depth: 0.55,
    body: '#5d7d4a', belly: '#cfd6a4', fin: '#425c33', pattern: 'spots', shape: 1.35,
    blurb: 'A green sermon with teeth.' },
  { id: 'catfish', name: 'Mudwhisker', rarity: 2, size: [40, 85], value: 48, strength: 1.7,
    spots: ['shallows', 'deep'], time: 'night', weather: 'rain', bait: 'worm', depth: 0.9,
    body: '#5a5f6e', belly: '#b9bcc4', fin: '#434856', pattern: 'plain', shape: 1.25,
    blurb: 'Whiskers first, questions later.' },
  { id: 'koi', name: 'Gilded Koi', rarity: 2, size: [30, 58], value: 70, strength: 1.1,
    spots: ['chapel'], time: 'day', weather: 'clear', bait: 'crumb', depth: 0.35,
    body: '#e8e2d4', belly: '#faf6ea', fin: '#d96f32', pattern: 'bands', shape: 1.05,
    blurb: 'Escaped a wedding pond a century ago. Still dressed.' },
  { id: 'eel', name: 'Glass Eel', rarity: 2, size: [35, 70], value: 62, strength: 1.35,
    spots: ['deep', 'millrace'], time: 'night', weather: 'any', bait: 'worm', depth: 0.8,
    body: '#9fd8d2', belly: '#e6f7f2', fin: '#6fb5ad', pattern: 'glow', shape: 1.6,
    blurb: 'You see the lake through it, briefly.' },
  { id: 'sturgeon', name: 'Ledger Sturgeon', rarity: 3, size: [80, 150], value: 140, strength: 2.3,
    spots: ['deep', 'chapel'], time: 'dusk', weather: 'wind', bait: 'crab', depth: 0.95,
    body: '#6e7b8a', belly: '#c3ccd4', fin: '#4d5866', pattern: 'bands', shape: 1.45,
    blurb: 'Older than the chapel. Keeps the real accounts.' },
  { id: 'salmon', name: 'Ember Salmon', rarity: 3, size: [55, 95], value: 120, strength: 2.0,
    spots: ['millrace', 'deep'], time: 'dawn', weather: 'rain', bait: 'spinner', depth: 0.5,
    body: '#c65f3d', belly: '#f2c9a4', fin: '#8f3d24', pattern: 'spots', shape: 1.1,
    blurb: 'Burns upstream against the millrace current.' },
  { id: 'moonfish', name: 'Moonfin', rarity: 3, size: [28, 52], value: 110, strength: 1.5,
    spots: ['deep'], time: 'night', weather: 'clear', bait: 'glowworm', depth: 0.45,
    body: '#b9c8e8', belly: '#eef2fd', fin: '#7d94c9', pattern: 'glow', shape: 1.15,
    blurb: 'Only rises when the moon does.' },
  { id: 'wraith', name: 'Bell Wraith', rarity: 4, size: [60, 110], value: 320, strength: 2.7,
    spots: ['chapel'], time: 'dusk', weather: 'fog', bait: 'glowworm', depth: 0.7,
    body: '#d8e6e2', belly: '#ffffff', fin: '#9fc4bb', pattern: 'glow', shape: 1.3,
    blurb: 'Rings faintly when the drowned bell tolls.' },
  { id: 'king', name: 'The Drowned King', rarity: 4, size: [110, 180], value: 600, strength: 3.4,
    spots: ['deep'], time: 'night', weather: 'fog', bait: 'crab', depth: 1.0,
    body: '#3d4a6b', belly: '#8fa3c9', fin: '#e0a83c', pattern: 'bands', shape: 1.5,
    blurb: 'Wears the lake like a crown. One per ledger, if that.' },
  { id: 'gudgeon', name: 'Pebble Gudgeon', rarity: 0, size: [9, 18], value: 5, strength: 0.4,
    spots: ['millrace', 'deep'], time: 'day', weather: 'any', bait: 'crumb', depth: 0.85,
    body: '#a08b6d', belly: '#e3d5ba', fin: '#7d6a4f', pattern: 'spots', shape: 0.85,
    blurb: 'Camouflaged, unbothered, everywhere.' },
  { id: 'rudd', name: 'Sunset Rudd', rarity: 1, size: [18, 36], value: 22, strength: 0.75,
    spots: ['shallows', 'chapel'], time: 'dusk', weather: 'clear', bait: 'crumb', depth: 0.3,
    body: '#d99a4e', belly: '#f7e3b8', fin: '#c23b2e', pattern: 'plain', shape: 1.02,
    blurb: 'Catches the last light and keeps it.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Four spots around the drowned village. Each has its own scenery kind for the
// painter, a species pool, and a price (in coins) or a level gate to open.
export const SPOTS = [
  { id: 'shallows', name: 'Reed Shallows', scenery: 'reeds', unlockCost: 0, unlockLevel: 1,
    tagline: 'Warm water, willing fish, dragonflies for company.' },
  { id: 'chapel', name: 'Sunken Chapel', scenery: 'chapel', unlockCost: 120, unlockLevel: 2,
    tagline: 'The bell tower breaks the surface. Pike preach below.' },
  { id: 'millrace', name: 'The Millrace', scenery: 'mill', unlockCost: 300, unlockLevel: 3,
    tagline: 'Fast water under the old wheel. Trout and salmon run it.' },
  { id: 'deep', name: 'Moonlit Deep', scenery: 'cliffs', unlockCost: 650, unlockLevel: 5,
    tagline: 'Black water under the cliffs. Things with crowns live here.' },
];

// Rods change the cast (reach) and how forgiving the tension curve is.
export const RODS = [
  { id: 'twig', name: 'Hazel Twig Rod', cost: 0, reach: 0.62, control: 0.8,
    tagline: 'A stick, a string, a promise.' },
  { id: 'ash', name: 'Ashwood Rod', cost: 90, reach: 0.78, control: 1.0,
    tagline: 'Bends where it should, not where it must not.' },
  { id: 'carbon', name: 'Carbon Bell Rod', cost: 260, reach: 0.92, control: 1.22,
    tagline: 'Feather-light; sings when a big fish runs.' },
  { id: 'kingrod', name: 'Kingswater Rod', cost: 700, reach: 1.0, control: 1.45,
    tagline: 'Built for the fish at the bottom of the ledger.' },
];

// Line sets the tension ceiling before a snap.
export const LINES = [
  { id: 'twine', name: 'Waxed Twine', cost: 0, strength: 0.8, tagline: 'Honest, until it is not.' },
  { id: 'silk', name: 'Silk Line', cost: 70, strength: 1.05, tagline: 'Smooth through the guides.' },
  { id: 'braid', name: 'Bell-Braid Line', cost: 240, strength: 1.35, tagline: 'Woven with wire from the bell rope.' },
];

// Baits are consumable stock. Each species has a favourite; the right bait
// roughly doubles its interest and shortens the wait.
export const BAITS = [
  { id: 'crumb', name: 'Bread Crumb', cost: 2, tagline: 'For the small and the hopeful.' },
  { id: 'worm', name: 'Garden Worm', cost: 4, tagline: 'The classic. Everything respects it.' },
  { id: 'spinner', name: 'Copper Spinner', cost: 9, tagline: 'Flash and flutter for hunters.' },
  { id: 'glowworm', name: 'Glowworm', cost: 14, tagline: 'A lantern the night fish follow.' },
  { id: 'crab', name: 'River Crab', cost: 18, tagline: 'Heavy bait for heavy fish.' },
];

// Weather rolls every few in-game hours and bends the odds: rain wakes the
// surface feeders, fog emboldens the rare ones, wind pushes the cast and
// worries the line, clear skies favour the show-offs.
export const WEATHER = [
  { id: 'clear', name: 'Clear', bite: 1.0, rare: 1.0, drift: 0, tension: 1.0 },
  { id: 'rain', name: 'Rain', bite: 1.45, rare: 1.1, drift: 0, tension: 0.95 },
  { id: 'fog', name: 'Fog', bite: 0.9, rare: 1.9, drift: 0, tension: 1.0 },
  { id: 'wind', name: 'Wind', bite: 1.1, rare: 1.15, drift: 26, tension: 1.18 },
];

export const weatherById = (id) => WEATHER.find((w) => w.id === id);

// The day's phases, by clock hour. Dawn and dusk are the bell hours: the
// drowned bell tolls under the water and rare fish stir.
export function phaseOf(hour) {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

export const PHASE_LABEL = { dawn: 'Dawn bell', day: 'Daylight', dusk: 'Dusk bell', night: 'Night water' };
