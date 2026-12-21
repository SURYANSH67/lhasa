export interface Service {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  heroImage: string;
  overview: string;
  inclusions: string[];
  deliverables: string[];
  process: { step: string; detail: string }[];
  faqs: { q: string; a: string }[];
}

export const servicesData: Service[] = [
  {
    slug: 'residential',
    title: 'Residential Interiors',
    tagline: 'Complete turnkey architectural design and interior execution for apartments and independent homes.',
    description: 'Thoughtfully designed homes that reflect your lifestyle.',
    heroImage: '/hero-plum-luxury-4k.webp',
    overview:
      'Our residential interior service takes complete end-to-end accountability for your home. Across apartments, penthouses, and independent residences in Delhi NCR — or online design services worldwide — we orchestrate civil work, MEP plumbing & electricals, modular woodwork, bespoke stone masonry, and styling.',
    inclusions: [
      'Comprehensive spatial layout and architectural floor plan zoning',
      'Detailed 3D visualizations with accurate material, lighting, and tone studies',
      'Custom modular kitchen and wardrobe fabrication using BWR/BWP marine ply',
      'False ceiling lighting architecture, warm ambient cove zones & electricals',
      'Turnkey limewash, textured paint, veneer wall panelling, and stone work',
      '146 quality checks and structured warranty documentation',
    ],
    deliverables: [
      'Full 2D Architectural & Furniture Layout Drawings',
      '3D Perspectives & Material Board Swatches',
      'Transparent Itemized Bill of Quantities (BOQ)',
      'Dedicated Project Supervision & Handover Checklist',
    ],
    process: [
      { step: '01 Discovery & Consultation', detail: 'Understanding daily routines, functional goals, and site conditions.' },
      { step: '02 2D Planning & Vastu', detail: 'Optimizing circulation, natural daylight, and energy alignment.' },
      { step: '03 3D Design & Materials', detail: 'Photorealistic views paired with physical wood, stone, and fabric samples.' },
      { step: '04 Execution & Supervision', detail: 'Coordinated civil, MEP, lighting, and custom carpentry execution.' },
      { step: '05 146-Point Handover', detail: 'Quality checks, deep cleaning, and warranty documentation.' },
    ],
    faqs: [
      {
        q: 'How long does a complete home interior project take?',
        a: 'A typical 3 or 4-BHK residence takes 6 to 9 weeks from design and material sign-off to final handover, depending on civil scope.',
      },
      {
        q: 'Where do you offer on-site consultations?',
        a: 'Lhasa Interiors offers on-site consultations across Noida, Greater Noida, Delhi, Gurugram, Ghaziabad, and Faridabad, plus online design services worldwide.',
      },
      { q: 'Can I customise materials and finishes?', a: 'Yes. Review colour palettes, wood samples and stone options with the studio before finalising your selections.' },
    ],
  },
  {
    slug: 'commercial',
    title: 'Commercial Interiors',
    tagline: 'Distinctive retail boutiques, clinics, institutions, and brand-led commercial environments.',
    description: 'Professional environments designed for productivity and brand identity.',
    heroImage: '/projects/commercial/reception.webp',
    overview:
      'Commercial spaces must represent your brand clearly while sustaining high daily footfall. We design retail stores, experience showrooms, healthcare clinics, educational studios, and reception lobbies across Delhi NCR with disciplined acoustics, durable finishes, and code-ready services.',
    inclusions: [
      'Customer journey mapping and circulation planning',
      'Reception backdrops, display joinery, and architectural signage lighting',
      'Acoustic ceiling treatments and commercial-grade flooring',
      'HVAC coordination, electrical load planning, and safety compliance',
      'Fast-track commercial site execution with milestone reporting',
    ],
    deliverables: [
      'Commercial Zone Allocation & Fixture Layout',
      'Lighting & Display Elevation Drawings',
      'Itemized Commercial BOQ & Execution Schedule',
    ],
    process: [
      { step: '01 Brand & Footfall Study', detail: 'Understanding operational workflow and visitor experience.' },
      { step: '02 Spatial Concept', detail: 'Balancing open display zones with private back-of-house efficiency.' },
      { step: '03 Disciplined Execution', detail: 'Turnkey installation built for commercial timelines.' },
    ],
    faqs: [
      {
        q: 'What types of commercial properties do you handle?',
        a: 'We design corporate offices, retail outlets, salons, healthcare clinics, educational centers, and hospitality venues across Delhi NCR.',
      },
      { q: 'How do you plan customer circulation?', a: 'We map entrances, waiting areas and the routes staff use to identify where queues or bottlenecks could form.' },
      { q: 'What should I bring to the first meeting?', a: 'Bring your floor plan if available, a typical customer journey and any brand guidelines.' },
    ],
  },
  {
    slug: 'kitchen',
    title: 'Modular Kitchen Design',
    tagline: 'Ergonomic, heat-resistant culinary spaces tailored for Indian kitchens and entertaining.',
    description: 'Functional kitchens with intelligent storage and premium finishes.',
    heroImage: '/luxury-kitchen-plum.webp',
    overview:
      'Indian culinary spaces require moisture resistance, thoughtful ventilation, and effortless storage access. We engineer modular kitchens using Boiling Water Proof (BWP) substrates, stain-resistant quartz and granite counters, and soft-close German hardware in L-shaped, U-shaped, parallel, and island layouts.',
    inclusions: [
      'Ergonomic work-triangle optimization (cooking, prep, refrigeration)',
      'IS:710 Boiling Water Proof (BWP) plywood carcass construction',
      'Blum / Hettich soft-close tandem drawers and lift-up shutters',
      'Quartz or granite countertops with concealed chimney ducting',
      'Pantry tall units, appliance garages, and under-cabinet LED task lighting',
    ],
    deliverables: [
      'Kitchen Elevation & Plumbing/Electrical Point Drawings',
      '3D Culinary Perspectives & Shutter Finish Samples',
      'Appliance Cut-out & Installation Guide',
    ],
    process: [
      { step: '01 Culinary Workflow Audit', detail: 'Mapping cooking frequency, appliance list, and storage volume.' },
      { step: '02 Ergonomic Layout', detail: 'Dialing in counter heights, aisle clearance, and prep zones.' },
      { step: '03 Precision Fabrication', detail: 'Factory edge-banded shutters and accurate site fitting.' },
    ],
    faqs: [
      {
        q: 'Which materials work best for daily Indian cooking?',
        a: 'We recommend BWP plywood carcasses paired with textured matte laminates, acrylic shutters, or PU coatings alongside zero-porosity quartz countertops.',
      },
      { q: 'How do you decide where appliances go?', a: 'We plan the route between food storage, preparation, cooking and washing, then check door swings and clearances.' },
      { q: 'When should I choose my appliances?', a: 'Share model dimensions before cabinetry is finalised so we can check appliance openings and service connections.' },
    ],
  },
  {
    slug: 'bedroom',
    title: 'Bedroom Interiors',
    tagline: 'Calmer private rooms designed for restful sleep, rhythm, and clutter-free built-in storage.',
    description: 'Comfortable, personalised spaces with refined detailing.',
    heroImage: '/luxury-bedroom-plum.webp',
    overview:
      'Every bedroom should bring calm at the end of the day. We pair soft natural textures — linen, bouclé, fluted walnut veneer, and warm indirect lighting — with floor-to-ceiling wardrobes and vanity consoles that keep clutter completely out of sight.',
    inclusions: [
      'Made-to-measure hinged, sliding, or walk-in wardrobe systems',
      'Upholstered and timber acoustic headboard feature walls',
      'Warm dimmable bedside reading lamps and circadian lighting controls',
      'Internal wardrobe organizers: accessory trays, pull-out hangers, loft storage',
      'Integrated study nooks or dressing consoles aligned to daylight',
    ],
    deliverables: [
      'Internal Wardrobe Section & Elevation Plans',
      'Bedroom Lighting & Switchboard Coordination Drawings',
      'Fabric, Veneer & Hardware Swatch Kit',
    ],
    process: [
      { step: '01 Storage Inventory', detail: 'Planning hanging lengths, shelving ratios, and dressing rituals.' },
      { step: '02 Calm Palette Selection', detail: 'Curating tactile fabrics, warm woods, and soft wall tones.' },
      { step: '03 Seamless Fitment', detail: 'Quiet hardware installation and surface detailing.' },
    ],
    faqs: [
      {
        q: 'Do you design master bedrooms as well as children’s and guest rooms?',
        a: 'Yes — from master suites with walk-in closets to adaptable children’s bedrooms with ergonomic study desks and serene guest suites.',
      },
      { q: 'How do you size wardrobe storage?', a: 'We discuss what you hang, fold and store seasonally before planning shelves, drawers and hanging space.' },
      { q: 'What should I measure before we meet?', a: 'The room dimensions and sizes of any furniture you want to keep are helpful starting points.' },
    ],
  },
  {
    slug: 'living-room',
    title: 'Living Room Design',
    tagline: 'Welcoming gathering pavilions shaped around natural light, proportion, and daily conversation.',
    description: 'Inviting spaces designed for everyday living and entertaining.',
    heroImage: '/luxury-arch-plum.webp',
    overview:
      'The living room sets the emotional tone of the entire residence. Whether designing a formal drawing room for guests or an open living-dining pavilion, we balance conversational seating geometry, bespoke media & display cabinetry, and warm architectural ceilings.',
    inclusions: [
      'Seating conversation geometry and clear household circulation paths',
      'Custom media walls, recessed shelving, and fluted timber panelling',
      'Statement ceiling cove lighting paired with warm accent sconces',
      'Foyer partition screens, shoe consoles, and entryway styling',
      'Custom upholstery, coffee tables, and sheer-plus-blackout drapery coordination',
    ],
    deliverables: [
      'Furniture Scale & Circulation Plan',
      'Feature Wall & Ceiling Detail Elevations',
      'Curated Lighting & Soft-Furnishing Guide',
    ],
    process: [
      { step: '01 Light & Flow Mapping', detail: 'Studying daylight angles and how family and guests use the room.' },
      { step: '02 Architectural Focal Points', detail: 'Designing warm timber, stone, or plaster anchor elements.' },
      { step: '03 Final Layering', detail: 'Harmonizing furniture, rugs, and lighting warmth.' },
    ],
    faqs: [
      {
        q: 'Can you integrate an existing sofa or heirloom furniture?',
        a: 'Yes, we frequently incorporate cherished family pieces and artwork into updated room proportions and finishes.',
      },
      { q: 'How do you plan seating?', a: 'We consider your usual number of guests, sight lines and the walking routes between adjoining rooms.' },
      { q: 'How do you account for natural light?', a: 'We look at window positions and glare before placing seating, screens and reading lights.' },
    ],
  },
  {
    slug: 'bathroom',
    title: 'Bathroom Design',
    tagline: 'Restorative bath spaces pairing travertine stone, moisture-safe joinery, and quiet hardware.',
    description:
      'Floating walnut vanities, damp-proof waterproofing, recessed niches, and spa-grade lighting.',
    heroImage: '/luxury-bathroom-plum.webp',
    overview:
      'Modern bathrooms perform best when technical waterproofing meets tactile serenity. We design powder rooms and primary en-suites featuring non-slip large-format tiles, concealed cisterns, toughened shower enclosures, backlit arch mirrors, and marine-grade floating vanities.',
    inclusions: [
      'End-to-end waterproofing treatment and slope verification',
      'Moisture-resistant floating vanity cabinets with quartz counters',
      'Concealed diverter plumbing and premium sanitaryware coordination',
      'Recessed shower storage niches and anti-slip tile selection',
      'Warm glare-free mirror illumination and exhaust ventilation planning',
    ],
    deliverables: [
      'Plumbing Point & Drainage Slope Drawings',
      'Tile Layout & Stone Cutting Elevations',
      'Sanitaryware & Vanity Specification List',
    ],
    process: [
      { step: '01 Wet-Zone Engineering', detail: 'Inspecting plumbing lines, pressure levels, and waterproofing.' },
      { step: '02 Surface & Fixture Curation', detail: 'Pairing quiet natural stone textures with durable brass or matte fixtures.' },
      { step: '03 Pressure-Tested Finish', detail: 'Leakage checks prior to final handover.' },
    ],
    faqs: [
      {
        q: 'How do you prevent cabinet swelling inside humid bathrooms?',
        a: 'All bathroom vanities are fabricated strictly in marine-grade BWP boards or waterproof HDHMR with edge-sealed finishes.',
      },
      { q: 'What goes into the wet area layout?', a: 'We consider drainage, shower placement and the separation between wet and dry areas.' },
      { q: 'When should I select fittings?', a: 'Choose fixtures before plumbing positions are finalised so the connections match the selected products.' },
    ],
  },
  {
    slug: 'hospitality',
    title: 'Hospitality Interiors',
    tagline: 'Atmosphere-first boutique cafes, dining lounges, and guest suites crafted for memorable stays.',
    description:
      'Warm ambient environments balancing guest comfort, acoustic poise, and durable surface detailing.',
    heroImage: '/luxury-forecourt-plum.webp',
    overview:
      'In hospitality spaces, atmosphere defines guest memory. Lhasa Interiors designs intimate dining venues, boutique lounges, and guest suites anchored by natural woods, warm indirect illumination, tactile fabrics, and service-friendly back-of-house layouts.',
    inclusions: [
      'Guest seating density optimization and intimate lighting zones',
      'Service bar counters, bespoke banquette seating, and acoustic treatments',
      'Hard-wearing timber, brass, and honed stone surfaces built for longevity',
      'Dimmable evening scene lighting and ambiance detailing',
      'Coordinated MEP, extraction, and washroom finishes',
    ],
    deliverables: [
      'Seating & Service Flow Masterplan',
      'Mood Lighting & Acoustic Material Boards',
      'Turnkey Site Execution & Vendor Coordination',
    ],
    process: [
      { step: '01 Concept Narrative', detail: 'Shaping an inviting sense of place around your hospitality concept.' },
      { step: '02 Front & Back Coordination', detail: 'Harmonizing guest ambiance with smooth staff operations.' },
      { step: '03 Opening Readiness', detail: 'Detailed lighting commissioning and surface inspection.' },
    ],
    faqs: [
      {
        q: 'Can Lhasa Interiors handle turnkey cafes, lounges, and boutique guest properties?',
        a: 'Yes, we execute hospitality interiors across Delhi NCR covering seating millwork, lighting, ceiling architecture, and surface finishes.',
      },
      { q: 'How do you plan for busy periods?', a: 'We consider guest seating, staff routes and service access together to reduce conflicts during peak hours.' },
      { q: 'What should I bring to the consultation?', a: 'Share your concept, target capacity, floor plan and opening schedule if available.' },
    ],
  },
  {
    slug: 'office',
    title: 'Office Interiors',
    tagline: 'Focused, ergonomic workplaces balancing executive clarity, acoustics, and natural warmth.',
    description:
      'Executive suites, collaborative workstations, and glass meeting rooms built for productive teams.',
    heroImage: '/projects/commercial/cabin.webp',
    overview:
      'A well-composed office lifts focus and conveys confidence to every visitor. Moving beyond sterile cubicles, we bring natural timber textures, acoustic glazing, concealed wire management, and thoughtful lounge breakouts into modern corporate offices.',
    inclusions: [
      'Space efficiency planning for cabins, desks, and conference rooms',
      'Double-glazed acoustic glass partitions and executive panelling',
      'Integrated floor & desk wire management, UPS, and data points',
      'Glare-free task lighting (4000K work zones + warm 3000K lounges)',
      'Custom reception desks, storage walls, and pantry setups',
    ],
    deliverables: [
      'Workstation Capacity & Cabling Layout',
      'Acoustic Partition & Executive Cabin Elevations',
      'Timeline-Committed Execution Plan',
    ],
    process: [
      { step: '01 Team Workflow Audit', detail: 'Mapping department adjacencies, privacy needs, and growth capacity.' },
      { step: '02 Ergonomic Material Spec', detail: 'Acoustic carpets, matte desktops, and durable laminates.' },
      { step: '03 Milestone Handover', detail: 'Tested data, power, and lighting infrastructure ready on move-in day.' },
    ],
    faqs: [
      {
        q: 'Can you execute office fit-outs on tight commercial lease timelines?',
        a: 'Yes, our site schedules are structured around rapid fit-out windows with pre-fabricated modular millwork.',
      },
      { q: 'How do you balance privacy and collaboration?', a: 'We map team activities and separate focused work areas from meetings and shared spaces.' },
      { q: 'What information helps you plan the layout?', a: 'Share team sizes, expected attendance and how often you need meeting rooms or quiet work areas.' },
    ],
  },
  {
    slug: 'vastu',
    title: 'Vastu-Based Interior Design',
    tagline: 'Harmonious architectural orientation blending timeless Vastu Shastra principles with modern aesthetics.',
    description:
      'Balanced room placement, directional orientation, colour palettes, and non-structural remedies.',
    heroImage: '/hero-plum-luxury-4k.webp',
    overview:
      'Many families seek modern minimalism without compromising traditional spatial harmony. Lhasa Interiors integrates Vastu Shastra thoughtfully — aligning pooja spaces, kitchen zones, master suite placement, mirror orientation, and earthy colour harmonies cleanly within contemporary design.',
    inclusions: [
      'Directional zoning review based on your exact site compass plan',
      'Vastu-aligned kitchen hob, sink, and storage orientation',
      'Master and family bedroom sleeping axis and mirror placement',
      'Custom integrated Pooja mandir alcoves with tranquil lighting',
      'Non-invasive colour, lighting, and material remedies for ready apartments',
    ],
    deliverables: [
      'Directional Compass Overlay on Your Floor Plan',
      'Zone-Wise Vastu & Material Alignment Notes',
      'Pooja Unit & Entrance Foyer Elevation Design',
    ],
    process: [
      { step: '01 Compass & Plan Audit', detail: 'Reviewing true North orientation against existing structural walls.' },
      { step: '02 Practical Balancing', detail: 'Recommending non-demolition adjustments for ready flats or structural plans for new builds.' },
      { step: '03 Aesthetic Integration', detail: 'Delivering calm, modern spaces with zero visual compromise.' },
    ],
    faqs: [
      {
        q: 'Can Vastu principles be applied in a ready-to-move high-rise flat?',
        a: 'Yes. Where structural walls cannot move, we optimize bed directions, pooja zoning, kitchen appliance layout, mirrors, lighting warmth, and element colours.',
      },
      { q: 'What should I prepare for a consultation?', a: 'A floor plan and the direction of the main entrance are helpful. You can book without uploading a plan.' },
      { q: 'Can I meet an expert in person?', a: 'Yes. Choose a studio appointment or an on-site visit when booking. Online consultations are also available.' },
    ],
  },
  {
    slug: 'turnkey',
    title: 'Turnkey Interior Solutions',
    tagline: 'One team takes your project from the first layout to the final walkthrough.',
    description: 'Complete design, coordination and execution under one roof.',
    heroImage: '/project-minimal-residence.webp',
    overview: 'A kitchen cabinet layout affects where the sockets, water lines and lights need to go. We plan these details together before work starts, coordinate the trades on site and review the finished space with you.',
    inclusions: [
      'Site measurements and space planning',
      'Furniture layouts, 3D views and finish selection',
      'Coordination of civil, electrical and plumbing work',
      'Custom cabinetry, lighting and installation supervision',
      'Final inspection and handover',
    ],
    deliverables: [
      'Layout drawings and 3D views',
      'Material and finish selections',
      'Itemised bill of quantities',
      'Work schedule and handover checklist',
    ],
    process: [
      { step: '01 Consultation', detail: 'Discuss your priorities, budget and site conditions.' },
      { step: '02 Design', detail: 'Review layouts, storage and finishes together.' },
      { step: '03 Quotation', detail: 'Agree on the scope, costs and sequence of work.' },
      { step: '04 Installation', detail: 'Our team coordinates trades and checks the work on site.' },
      { step: '05 Handover', detail: 'Walk through each space and review the finishing details.' },
    ],
    faqs: [
      { q: 'How does turnkey work differ from a design consultation?', a: 'A consultation provides design guidance. With a turnkey project, our team also coordinates contractors, supervises installation and checks the completed work.' },
      { q: 'How do I know what the price includes?', a: 'Review the itemised bill of quantities with our team before approving the work. It lists the materials and work included in your project.' },
      { q: 'Who coordinates the work on site?', a: 'Our studio coordinates the trades and checks progress against the agreed plans through handover.' },
    ],
  },
];
