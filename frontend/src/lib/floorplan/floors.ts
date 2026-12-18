export const floors = [
  {
    name: 'Vitrified Tiles',
    fit: 'Living, dining and circulation areas',
    note: 'Large GVT or PGVT formats reduce visible joints. Choose a slip-resistant finish in wet areas.',
    care: 'Use a neutral cleaner and a soft mop.',
    rough: 0.23,
  },
  {
    name: 'Natural Marble',
    fit: 'Foyers, living and dining rooms',
    note: 'Natural veining varies by slab. Polished stone can stain or etch.',
    care: 'Blot spills, avoid acids and check sealing needs.',
    rough: 0.19,
  },
  {
    name: 'Hardwood / Solid Wood',
    fit: 'Dry bedrooms, studies and living rooms',
    note: 'Natural timber grain. Allow for acclimatisation and humidity changes.',
    care: 'Use felt pads and a barely damp mop.',
    rough: 0.52,
  },
  {
    name: 'Laminate Wooden Flooring',
    fit: 'Dry bedrooms, studies and living rooms',
    note: 'Choose a wear class for your traffic. Avoid standing water.',
    care: 'Use a laminate-safe cleaner. Avoid steam unless approved.',
    rough: 0.59,
  },
  {
    name: 'SPC / Luxury Vinyl Planks (LVP)',
    fit: 'Bedrooms and living rooms',
    note: 'For kitchens and utilities, check the product’s wet-area rating and expansion requirements.',
    care: 'Damp-mop with a vinyl-safe cleaner. Avoid abrasives.',
    rough: 0.55,
  },
  {
    name: 'Porcelain & Ceramic Tiles',
    fit: 'Kitchens, bathrooms, entries and balconies',
    note: 'Specify floor-rated tiles with suitable wet traction, especially in showers.',
    care: 'Clean joints with a compatible grout cleaner.',
    rough: 0.58,
  },
  {
    name: 'Terrazzo',
    fit: 'Living rooms, lobbies and kitchens',
    note: 'Check the binder, aggregate and finish against room conditions.',
    care: 'Use a soft broom and check sealing requirements.',
    rough: 0.35,
  },
  {
    name: 'Granite',
    fit: 'Entries, kitchens and living rooms',
    note: 'Choose slab thickness and surface traction for the location.',
    care: 'Wipe oils promptly. Use neutral stone cleaner.',
    rough: 0.27,
  },
  {
    name: 'Kota & Indian Natural Stones',
    fit: 'Living rooms, verandas and corridors',
    note: 'Natural colour varies. Verify the finish for outdoor exposure.',
    care: 'Avoid acids on limestone. Check sealing needs.',
    rough: 0.74,
  },
].map((f, index) => ({
  ...f,
  photo: '/floors/material-00' + index + '.jpg',
  texture: '/floors/texture-' + index + '.webp',
}));
export const floorFor = (surface: string) => floors.find((f) => f.name === surface);
export const repeatMetres = 2.4;
