export type Palette = {
  wall: string;
  floor: string;
  accent: string;
  timber: 'Oak' | 'Walnut';
  woodColor: string;
  surface: string;
  wallFinish: string;
  ceiling: string;
  light: number;
  description: string;
  image: string;
};

const palette = (
  slug: string,
  wall: string,
  floor: string,
  accent: string,
  timber: 'Oak' | 'Walnut',
  woodColor: string,
  surface: string,
  wallFinish: string,
  ceiling: string,
  light: number,
  description: string,
): Palette => ({ wall, floor, accent, timber, woodColor, surface, wallFinish, ceiling, light, description, image: `/themes/${slug}.webp` });

/** The picker order and previews follow the supplied twelve-style reference sheet. */
export const residential: Record<string, Palette> = {
  'Modern Contemporary': palette('modern-contemporary', '#eee3d8', '#d7c3ad', '#a98a73', 'Walnut', '#79583f', 'Oak', 'Plaster', '#fff8ef', 1.14, 'Clean lines, warm neutrals, timeless appeal.'),
  'Modern Luxury': palette('modern-luxury', '#d8c9b8', '#7e6b5a', '#55433b', 'Walnut', '#533b2b', 'Marble', 'Panelled', '#fff7ed', 1.22, 'Rich textures and elegant finishes.'),
  Minimalist: palette('minimalist', '#f4f0e9', '#e2ddd4', '#c6b9aa', 'Oak', '#b89c7c', 'Concrete', 'Plaster', '#fffdf8', 1.2, 'Less clutter, more calm.'),
  Scandinavian: palette('scandinavian', '#f5f2e9', '#e7d5b9', '#7c8974', 'Oak', '#d2b18a', 'Oak', 'Paint', '#fffdf6', 1.28, 'Fresh, airy, and functional.'),
  Japandi: palette('japandi', '#e9dfd2', '#cbb99e', '#77745d', 'Oak', '#b28c62', 'Oak', 'Limewash', '#f9f3e8', 1.02, 'A blend of Japanese and Scandinavian.'),
  'Bohemian (Boho)': palette('bohemian', '#ead8c3', '#b9855f', '#ad6448', 'Oak', '#976343', 'Oak', 'Limewash', '#fff1df', 1.05, 'Relaxed, artistic, and vibrant.'),
  'Mid-Century Modern': palette('mid-century-modern', '#e8dfd1', '#b77d50', '#b75c35', 'Walnut', '#70452f', 'Walnut', 'Panelled', '#fff6e9', 1.08, 'Classic design, modern comfort.'),
  'Traditional Indian': palette('traditional-indian', '#f1e3cf', '#bd9667', '#8d3941', 'Walnut', '#583525', 'Tiles', 'Panelled', '#fff4e4', 1.16, 'Timeless elegance, cultural roots.'),
  'Neo-Classical': palette('neo-classical', '#f5eee2', '#e5d9c8', '#9a9288', 'Walnut', '#795d43', 'Marble', 'Panelled', '#fffaf1', 1.24, 'Graceful, refined, sophisticated.'),
  Transitional: palette('transitional', '#eee9e1', '#c9b9a7', '#8c8580', 'Oak', '#aa8d6d', 'Oak', 'Paint', '#fffaf4', 1.1, 'Classic meets modern.'),
  Industrial: palette('industrial', '#aaa7a1', '#777774', '#705345', 'Walnut', '#543d31', 'Concrete', 'Concrete', '#e6e2dc', 0.96, 'Bold, raw, and stylish.'),
  'Art Deco': palette('art-deco', '#e6e0d3', '#a88a67', '#14564c', 'Walnut', '#4d3428', 'Marble', 'Panelled', '#fff7eb', 1.2, 'Luxurious, bold, and iconic.'),
};

/** Keep older saved projects readable while new selections use the exact names above. */
export const legacyResidentialTheme: Record<string, string> = {
  Modern: 'Modern Contemporary',
  Contemporary: 'Modern Luxury',
  'Warm Neutral': 'Modern Contemporary',
  'Modern Minimalist': 'Minimalist',
  'Luxury Contemporary': 'Modern Luxury',
  'Modern Indian': 'Traditional Indian',
  'Classic Luxury': 'Neo-Classical',
  'Industrial Modern': 'Industrial',
  'Lhasa Signature': 'Modern Luxury',
};

export function resolveResidentialTheme(theme: string): string {
  const resolved = legacyResidentialTheme[theme] || theme;
  return residential[resolved] ? resolved : 'Modern Contemporary';
}
