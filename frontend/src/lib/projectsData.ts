export type ProjectCategory =
  | 'residential'
  | 'commercial'
  | 'living-rooms'
  | 'bedrooms'
  | 'kitchens'
  | 'offices';

export interface Project {
  slug: string;
  title: string;
  category: ProjectCategory;
  categoryLabel: string;
  location: string;
  area: string;
  timeline: string;
  year: string;
  image: string;
  description: string;
  story: string;
  rooms: {
    name: string;
    description: string;
    image: string;
  }[];
  palette: string[];
}

export const projectCategoryMeta: { key: 'all' | ProjectCategory; label: string }[] = [
  { key: 'all', label: 'All Projects' },
  { key: 'residential', label: 'Residential' },
  { key: 'commercial', label: 'Commercial' },
  { key: 'living-rooms', label: 'Living Rooms' },
  { key: 'bedrooms', label: 'Bedrooms' },
  { key: 'kitchens', label: 'Kitchens' },
  { key: 'offices', label: 'Offices' },
];

export const projectsData: Project[] = [
  {
    slug: 'warm-contemporary-living',
    title: 'Warm Contemporary Residence',
    category: 'residential',
    categoryLabel: 'Residential',
    location: 'Noida, Delhi NCR',
    area: '2,850 sq.ft.',
    timeline: '8 Weeks',
    year: '2025',
    image: '/project-minimal-residence.webp',
    description:
      'An architectural residence balancing warm limewash arches, fluted walnut panelling, honed limestone, and sunlit living rituals.',
    story:
      'Designed around morning daylight and quiet tactile warmth, this residence unifies living, dining, and private suites through curved plaster transitions, bespoke walnut millwork, concealed storage walls, and warm ambient cove lighting.',
    rooms: [
      {
        name: 'Archway & Dining Pavilion',
        description:
          'Curved limewash arch framing a sculpted walnut dining table, woven pendant light, and sunlit greenery.',
        image: '/project-minimal-residence.webp',
      },
      {
        name: 'Living Lounge',
        description:
          'Low-profile organic seating paired with limestone coffee tables and concealed media cabinetry.',
        image: '/hero-plum-luxury-4k.webp',
      },
      {
        name: 'Walnut Culinary Kitchen',
        description:
          'Ergonomic cooking work zones finished in American walnut veneer and honed quartz counters.',
        image: '/luxury-kitchen-plum.webp',
      },
    ],
    palette: ['Warm Walnut', 'Travertine Limestone', 'Limewash Plaster', 'Raw Linen', 'Muted Brass'],
  },
  {
    slug: 'noida-home-renovation-living',
    title: 'Vastu-Aligned Living & Drawing Room',
    category: 'living-rooms',
    categoryLabel: 'Living Rooms',
    location: 'Greater Noida West',
    area: '1,950 sq.ft.',
    timeline: '7 Weeks',
    year: '2025',
    image: '/project-minimal-living.webp',
    description:
      'Sunlit drawing pavilion featuring fluted oak feature panelling, concealed storage seating, and layered neutral textures.',
    story:
      'Transformed from a compartmentalized layout into an airy, Vastu-aligned drawing and family lounge. Subtle ceiling coves, bespoke woodwork, and natural stone textures invite calm throughout every hour of the day.',
    rooms: [
      {
        name: 'Formal Drawing Room',
        description: 'Conversational seating layout anchored by textured limewash walls and brushed bronze lighting.',
        image: '/project-minimal-living.webp',
      },
      {
        name: 'Entry Forecourt & Foyer',
        description: 'Tactile timber screening with warm shoe cabinetry and curated soft-light welcome.',
        image: '/luxury-forecourt-plum.webp',
      },
    ],
    palette: ['Natural Oak', 'Sandstone', 'Cream Bouclé', 'Antiqued Bronze'],
  },
  {
    slug: 'walnut-marble-kitchen',
    title: 'Walnut & Quartz Modular Kitchen',
    category: 'kitchens',
    categoryLabel: 'Kitchens',
    location: 'South Delhi',
    area: '340 sq.ft.',
    timeline: '4 Weeks',
    year: '2025',
    image: '/project-minimal-kitchen.webp',
    description:
      'Modular culinary architecture combining Boiling Water Proof carcasses, quartz waterfall counters, and tall pantry organization.',
    story:
      'Built for daily heavy-duty Indian cooking while opening gracefully toward family dining. Features zero-porosity quartz surfaces, concealed extraction ducting, under-cabinet LED task bands, and German soft-close drawer channels.',
    rooms: [
      {
        name: 'Central Breakfast Island',
        description: 'Continuous quartz slab island with concealed storage and warm pendant light.',
        image: '/project-minimal-kitchen.webp',
      },
      {
        name: 'Tall Pantry & Appliance Bank',
        description: 'Integrated wall oven tower, spice pull-outs, and pocket breakfast nook.',
        image: '/luxury-arch-plum.webp',
      },
    ],
    palette: ['Dark Walnut Veneer', 'Calacatta Quartz', 'Smoked Glass', 'Matte Graphite Trim'],
  },
  {
    slug: 'serene-sanctuary-bedroom',
    title: 'Serene Sanctuary Master Suite',
    category: 'bedrooms',
    categoryLabel: 'Bedrooms',
    location: 'Gurugram',
    area: '480 sq.ft.',
    timeline: '5 Weeks',
    year: '2026',
    image: '/project-minimal-bedroom.webp',
    description:
      'Acoustic fabric bed backing, integrated floating side consoles, soft olive drapery, and walk-in wardrobe joinery.',
    story:
      'Conceived as a quiet restorative retreat from urban pace. Upholstered linen wall panelling softens acoustics while custom wardrobe dividers keep every belonging neatly arranged behind slim fluted timber doors.',
    rooms: [
      {
        name: 'Master Sleeping Pavilion',
        description: 'Floating upholstered bed frame with warm 2700K indirect bedside sconces.',
        image: '/project-minimal-bedroom.webp',
      },
      {
        name: 'En-Suite Bath & Vanity',
        description: 'Warm travertine stone bathroom with walnut floating vanity and arched backlit mirror.',
        image: '/luxury-bathroom-plum.webp',
      },
    ],
    palette: ['Belgian Linen', 'Smoked Ash', 'Muted Olive', 'Warm Champagne Brass'],
  },
  {
    slug: 'golden-i-executive-studio',
    title: 'Executive Architectural Office Suite',
    category: 'offices',
    categoryLabel: 'Offices',
    location: 'Techzone 4, Greater Noida West',
    area: '2,200 sq.ft.',
    timeline: '6 Weeks',
    year: '2026',
    image: '/project-minimal-office.webp',
    description:
      'Calm wood-lined executive office featuring acoustic wall slats, ergonomic conference table, and daylight glazing.',
    story:
      'An executive workspace engineered away from harsh fluorescent glare. Warm walnut timber slats dampen boardroom echoes, while concealed desk power trays and daylight-balanced luminaires support focused daily work.',
    rooms: [
      {
        name: 'Principal Boardroom',
        description: 'Sculpted solid timber table with acoustic wood wall baffling and framed garden light.',
        image: '/project-minimal-office.webp',
      },
      {
        name: 'Client Consultation Lounge',
        description: 'Warm material swatch library and inviting cream bouclé seating for design reviews.',
        image: '/luxury-arch-plum.webp',
      },
    ],
    palette: ['Fluted Teak', 'Sand Limewash', 'Acoustic Wool', 'Brushed Bronze'],
  },
  {
    slug: 'boutique-hospitality-pavilion',
    title: 'Courtyard Hospitality & Boutique Lounge',
    category: 'commercial',
    categoryLabel: 'Commercial',
    location: 'Delhi NCR',
    area: '3,600 sq.ft.',
    timeline: '9 Weeks',
    year: '2025',
    image: '/project-minimal-hospitality.webp',
    description:
      'Tactile limestone forecourt, warm timber canopy entrance, and serene indoor-outdoor hospitality experience.',
    story:
      'Crafted to offer guests an immediate sense of calm upon arrival. The threshold combines textured lime plaster, solid timber doors, natural landscaping, and discreet brass signage transitioning into intimate dining and consultation lounges.',
    rooms: [
      {
        name: 'Entry Courtyard & Timber Canopy',
        description: 'Monolithic stone plinth, brass water bowl, and slatted timber threshold in warm sunlight.',
        image: '/project-minimal-hospitality.webp',
      },
      {
        name: 'Private Dining Lounge',
        description: 'Arched plaster framing acoustic wood panelling and woven luminaire accents.',
        image: '/luxury-arch-plum.webp',
      },
    ],
    palette: ['Sandstone Flagstone', 'Burnt Teak', 'Raw Brass', 'Natural Limewash'],
  },
];
