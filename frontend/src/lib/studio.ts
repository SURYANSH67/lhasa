import { getActivePricingConfig } from './pricingEngine';
import type { Design } from './floorplan/interiors';
export const money = (n: number) => '₹' + n.toLocaleString('en-IN');
export function allowance(d: Design) {
  const { baseRatePerSqft, tierMultipliers } = getActivePricingConfig();
  const groups: Record<string, number> = {};
  for (const i of d.items) {
    const tier = ['Brass', 'Marble'].includes(i.material)
      ? 'luxury'
      : ['Oak', 'Walnut', 'Linen', 'Gloss'].includes(i.material)
        ? 'premium'
        : 'classic';
    const group = ['studio-arc', 'studio-latte', 'cabinet', 'wardrobe', 'shelf', 'tv-unit', 'cooktop'].includes(i.asset)
      ? 'Cabinetry'
      : i.asset === 'floor-lamp'
        ? 'Lighting'
        : ['rug', 'plant', 'curtain'].includes(i.asset)
          ? 'Decor'
          : 'Furniture & fixtures';
    const area = i.w * (group === 'Cabinetry' || ['curtain', 'tile', 'mirror'].includes(i.asset) ? i.h : i.d);
    groups[group] =
      (groups[group] || 0) + Math.round(area * 10.76391 * baseRatePerSqft * tierMultipliers[tier]);
  }
  return { groups, total: Object.values(groups).reduce((a, b) => a + b, 0) };
}
