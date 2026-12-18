export const studio = {
  'studio-cream': {
    photo: 'cream.png',
    color: '#eddcca',
    caption: 'Cream upholstery, checked cushions and camel throw',
  },
  'studio-channel': {
    photo: 'channel.png',
    color: '#94926b',
    caption: 'Stepped ivory headboard and sage linen',
  },
  'studio-glow': {
    photo: 'glow.png',
    color: '#bc8859',
    caption: 'Illuminated oak headboard with bedside lamp',
  },
  'studio-arc': {
    photo: 'arc.png',
    color: '#c59b77',
    caption: 'Fluted TV wall, curved light and floating desk',
  },
  'studio-sage': {
    photo: 'sage.png',
    color: '#989d77',
    caption: 'Sage panels, fluted oak and a channel headboard',
  },
  'studio-latte': {
    photo: 'latte.png',
    color: '#bc9c86',
    caption: 'Two-tone wardrobe, shelves and a study nook',
  },
  'studio-dune': {
    photo: 'dune.jpeg',
    color: '#966248',
    caption: 'Sculpted waves, warm lighting and upholstered bed',
  },
};
export function concept(asset: string) {
  return Object.hasOwn(studio, asset) ? studio[asset as keyof typeof studio] : undefined;
}
export const bedConcept = (asset: string) =>
  asset === 'studio-sage' || asset === 'studio-dune' || asset === 'studio-channel' || asset === 'studio-glow';
