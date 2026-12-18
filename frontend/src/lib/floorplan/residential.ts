export type Palette = {
  wall: string;
  floor: string;
  accent: string;
  timber: string;
  surface: string;
  light: number;
  description: string;
};
function palette(
  wall: string,
  floor: string,
  accent: string,
  timber: string,
  surface: string,
  light: number,
  description: string,
): Palette {
  return { wall, floor, accent, timber, surface, light, description };
}
export const residential: Record<string, Palette> = {
  Modern: palette(
    '#efefec',
    '#bfc1c1',
    '#34454a',
    'Walnut',
    'Concrete',
    1.1,
    'Cool concrete, walnut and slate',
  ),
  Contemporary: palette('#eee9e3', '#d9c5ae', '#826b62', 'Oak', 'Oak', 1.15, 'Soft taupe and natural oak'),
  Minimalist: palette('#faf9f5', '#e7e2d9', '#a39f94', 'Oak', 'Concrete', 1.2, 'Chalk white, stone and sand'),
  Scandinavian: palette('#f7f7f1', '#edd8b8', '#80998a', 'Oak', 'Oak', 1.3, 'Pale oak with sage linen'),
  Japandi: palette('#e6dfd1', '#cfb997', '#6e7059', 'Oak', 'Oak', 0.92, 'Rice paper, olive and warm oak'),
  'Bohemian (Boho)': palette(
    '#f4dfc6',
    '#c59265',
    '#bd613d',
    'Oak',
    'Oak',
    1.05,
    'Terracotta, honey and clay',
  ),
  'Mid-Century Modern': palette(
    '#ece2cc',
    '#ecc8a6',
    '#be792d',
    'Walnut',
    'Walnut',
    1.04,
    'Mustard upholstery and walnut',
  ),
  'Traditional Indian': palette(
    '#f5e3c4',
    '#dfb286',
    '#842e38',
    'Walnut',
    'Tiles',
    1.12,
    'Saffron, deep red and dark timber',
  ),
  'Neo-Classical': palette(
    '#faf3e6',
    '#eee7da',
    '#788493',
    'Walnut',
    'Marble',
    1.25,
    'Ivory marble and muted blue',
  ),
  Transitional: palette('#ede5db', '#b6a18d', '#6d6970', 'Oak', 'Oak', 1, 'Grey linen and mellow oak'),
  Industrial: palette(
    '#b6b4af',
    '#858787',
    '#624438',
    'Walnut',
    'Concrete',
    0.86,
    'Charcoal concrete and tobacco brown',
  ),
  'Art Deco': palette(
    '#abc3b5',
    '#e1ded4',
    '#10544d',
    'Walnut',
    'Marble',
    1.15,
    'Deep emerald and veined stone',
  ),
  'Luxury / Modern Classic': palette(
    '#f3ebdf',
    '#e6dbcb',
    '#663552',
    'Walnut',
    'Marble',
    1.23,
    'Champagne marble and plum linen',
  ),
  'Lhasa Signature': palette(
    '#f3e8ed',
    '#d5baa0',
    '#58145e',
    'Walnut',
    'Oak',
    1.08,
    'Lhasa plum, blush and oak',
  ),
};
