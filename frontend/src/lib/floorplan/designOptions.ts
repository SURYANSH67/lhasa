import { bedConcept } from './studio';
import { collision, finish, fits, themes, type Item, type Design } from './interiors';
import { resolveResidentialTheme, residential } from './residential';
import type { Geometry } from './types';

export function stylePiece(item: Item, theme: string): Item {
  const themeStyle = resolveResidentialTheme(theme);
  const p = residential[themeStyle];
  if (!p) return { ...item };
  const woodColor = p.woodColor;
  if (bedConcept(item.asset) || ['bed', 'sofa', 'sectional', 'chair', 'curtain', 'rug'].includes(item.asset))
    return { ...item, color: p.accent, material: 'Linen', woodColor, themeStyle };
  if (['top', 'coffee-table'].includes(item.asset) && p.surface === 'Marble')
    return { ...item, color: p.floor, material: 'Marble', woodColor, themeStyle };
  if (['tub', 'toilet', 'basin', 'tile', 'mirror', 'rail', 'plant'].includes(item.asset)) return item;
  return { ...item, color: p.woodColor, material: p.timber, woodColor, themeStyle };
}

export function applyStyle<T extends Design>(d: T, g: Geometry, theme: string, room?: number): T {
  const finishes = { ...d.finishes },
    p = residential[resolveResidentialTheme(theme)];
  const [wall, floor] = themes[theme] || (p ? [p.wall, p.floor, p.accent] : ['#efe4d4', '#c3a785', '#946949']);
  for (const r of g.rooms) {
    if (room !== undefined && room !== r.id) continue;
    finishes[r.id] = {
      ...finish(r, d),
      theme,
      wall,
      floor,
      ...(p ? { surface: p.surface, light: p.light, pattern: p.wallFinish, ceiling: p.ceiling, wallTrim: p.woodColor } : {}),
    };
  }
  return {
    ...d,
    finishes,
    items: d.items.map((i) => (room === undefined || room === i.room ? stylePiece(i, theme) : i)),
  };
}
const compass = ['north', 'east', 'south', 'west'];
export function placementTip(item: Item, north: string) {
  const turn = ['Top', 'Right', 'Bottom', 'Left'].indexOf(north);
  const rule =
    item.asset === 'bed' || bedConcept(item.asset)
      ? { label: 'Headboard', angles: [2, 1], offset: 0 }
      : item.asset === 'cooktop'
        ? { label: 'Cooking direction', angles: [1], offset: 0 }
        : item.name === 'Study desk'
          ? { label: 'Study direction', angles: [0, 1], offset: 0 }
          : ['sofa', 'sectional'].includes(item.asset)
            ? { label: 'Seating direction', angles: [0, 1], offset: 2 }
            : null;
  if (!rule || turn < 0) return null;
  const angles = rule.angles.map((a) => ((a + turn - rule.offset + 4) % 4) * 90);
  const matches = angles.includes(((item.angle % 360) + 360) % 360);
  return { angles, matches, text: rule.label + ' · ' + rule.angles.map((i) => compass[i]).join(' or ') };
}
export function suggestedDesign<T extends Design>(
  d: T,
  g: Geometry,
  north: string,
  skip: Set<string>,
  only?: string,
): T {
  const items = d.items.slice();
  for (let index = 0; index < d.items.length; index++) {
    const piece = d.items[index];
    if (skip.has(piece.id) || (only && piece.id !== only)) continue;
    const tip = placementTip(piece, north);
    if (!tip || tip.matches) continue;
    // Prefer rotating in place. Search within 60 cm and keep every other footprint clear.
    search: for (let radius = 0; radius <= 6; radius++) {
      for (const angle of tip.angles) {
        for (let k = 0; k < (radius ? 8 : 1); k++) {
          const offset = (d.scale * radius) / 10;
          const next = {
            ...piece,
            angle,
            x: piece.x + Math.cos((k * Math.PI) / 4) * offset,
            y: piece.y + Math.sin((k * Math.PI) / 4) * offset,
          };
          if (!fits(next, d.scale, g) || collision(next, items, d.scale)) continue;
          items[index] = next;
          break search;
        }
      }
    }
  }
  return { ...d, items };
}
