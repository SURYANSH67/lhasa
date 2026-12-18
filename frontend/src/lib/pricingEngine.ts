export interface QuoteInputs {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  pincode: string;
  propertyType: 'flat' | 'villa' | 'independent_house' | 'penthouse' | 'commercial' | 'office';
  bhk: '1BHK' | '2BHK' | '3BHK' | '4BHK' | '5BHK+' | 'Villa / Commercial';
  areaSqft: number;
  propertyStatus: 'ready_to_move' | 'under_construction' | 'renovation_resale';
  projectType: 'new' | 'renovation' | 'resale';
  selectedRooms: string[];
  selectedServices: string[];
  finishTier: 'classic' | 'premium' | 'luxury';
  materialNotes: string;
  stylePreference: string;
  budgetRange: string;
  timeline: string;
  floorPlanName?: string;
  hasFloorPlan: boolean;
}

export interface RoomBreakdownItem {
  name: string;
  sqft: number;
  ratePerSqft: number;
  materials: number;
  labour: number;
  total: number;
}

export interface QuoteResult {
  quoteId: string;
  version: string;
  approvalStatus: 'Indicative Estimate' | 'Approved Final Quotation';
  date: string;
  baseTotal: number;
  finishMultiplier: number;
  locationMultiplier: number;
  subtotal: number;
  gstTax: number;
  grandTotal: number;
  rooms: RoomBreakdownItem[];
  validDays: number;
}

export interface PricingConfiguration {
  baseRatePerSqft: number;
  gstPercent: number;
  materialRatio: number; // e.g. 0.68 means 68% materials, 32% labour
  tierMultipliers: {
    classic: number;
    premium: number;
    luxury: number;
  };
  cityMultipliers: Record<string, number>;
  roomRates: {
    livingAreaShare: number;
    livingMultiplier: number;
    kitchenAreaShare: number;
    kitchenMultiplier: number;
    masterBedAreaShare: number;
    masterBedMultiplier: number;
    otherBedAreaShare: number;
    otherBedMultiplier: number;
    bathCivilAreaShare: number;
    bathCivilMultiplier: number;
    commercialMultiplier: number;
  };
}

export const defaultPricingConfig: PricingConfiguration = {
  baseRatePerSqft: 1250,
  gstPercent: 18,
  materialRatio: 0.68,
  tierMultipliers: {
    classic: 1.0,
    premium: 1.35,
    luxury: 1.75,
  },
  cityMultipliers: {
    Noida: 1.0,
    'Greater Noida': 0.98,
    Delhi: 1.08,
    Gurugram: 1.12,
    Ghaziabad: 0.97,
    Faridabad: 0.97,
    'Online / Other City': 1.0,
  },
  roomRates: {
    livingAreaShare: 0.32,
    livingMultiplier: 1.1,
    kitchenAreaShare: 0.16,
    kitchenMultiplier: 1.4,
    masterBedAreaShare: 0.24,
    masterBedMultiplier: 1.25,
    otherBedAreaShare: 0.2,
    otherBedMultiplier: 1.05,
    bathCivilAreaShare: 0.08,
    bathCivilMultiplier: 1.2,
    commercialMultiplier: 1.3,
  },
};

export const PRICING_CONFIG_STORAGE_KEY = 'lhasa_pricing_config';

export function getActivePricingConfig(): PricingConfiguration {
  if (typeof window === 'undefined') return defaultPricingConfig;
  try {
    const raw = window.localStorage.getItem(PRICING_CONFIG_STORAGE_KEY);
    if (!raw) return defaultPricingConfig;
    const parsed = JSON.parse(raw);
    return {
      ...defaultPricingConfig,
      ...parsed,
      tierMultipliers: {
        ...defaultPricingConfig.tierMultipliers,
        ...(parsed.tierMultipliers || {}),
      },
      cityMultipliers: {
        ...defaultPricingConfig.cityMultipliers,
        ...(parsed.cityMultipliers || {}),
      },
      roomRates: {
        ...defaultPricingConfig.roomRates,
        ...(parsed.roomRates || {}),
      },
    };
  } catch {
    return defaultPricingConfig;
  }
}

export function calculateQuotation(
  inputs: QuoteInputs,
  customConfig?: PricingConfiguration
): QuoteResult {
  const cfg = customConfig || getActivePricingConfig();
  const finishFactor = cfg.tierMultipliers[inputs.finishTier] || cfg.tierMultipliers.premium;
  const locFactor = cfg.cityMultipliers[inputs.city] ?? 1.0;

  const area = Math.max(inputs.areaSqft || 1200, 250);
  const { roomRates, baseRatePerSqft, materialRatio, gstPercent } = cfg;

  const createRoom = (name: string, sqft: number, multiplier: number): RoomBreakdownItem => {
    const safeSqft = Math.max(sqft, 60);
    const rawCost = safeSqft * baseRatePerSqft * multiplier * finishFactor * locFactor;
    const materials = Math.round(rawCost * materialRatio);
    const labour = Math.round(rawCost * (1 - materialRatio));
    return {
      name,
      sqft: safeSqft,
      ratePerSqft: Math.round((materials + labour) / safeSqft),
      materials,
      labour,
      total: materials + labour,
    };
  };

  const rooms: RoomBreakdownItem[] = [];
  const hasFull =
    inputs.selectedServices.includes('Residential Interior Design') ||
    inputs.selectedRooms.includes('Full Home');

  if (
    hasFull ||
    inputs.selectedRooms.includes('Living & Dining') ||
    inputs.selectedServices.includes('Living Room Design')
  ) {
    rooms.push(
      createRoom(
        'Living Room & Dining Pavilion',
        Math.round(area * roomRates.livingAreaShare),
        roomRates.livingMultiplier
      )
    );
  }

  if (
    hasFull ||
    inputs.selectedRooms.includes('Kitchen') ||
    inputs.selectedServices.includes('Modular Kitchen Design')
  ) {
    rooms.push(
      createRoom(
        'Modular Kitchen Architecture',
        Math.round(area * roomRates.kitchenAreaShare),
        roomRates.kitchenMultiplier
      )
    );
  }

  if (
    hasFull ||
    inputs.selectedRooms.includes('Master Bedroom') ||
    inputs.selectedServices.includes('Bedroom Interiors')
  ) {
    rooms.push(
      createRoom(
        'Master Bedroom & Wardrobes',
        Math.round(area * roomRates.masterBedAreaShare),
        roomRates.masterBedMultiplier
      )
    );
  }

  if (hasFull || inputs.selectedRooms.includes('Guest / Kids Bedrooms')) {
    rooms.push(
      createRoom(
        'Guest & Secondary Bedrooms',
        Math.round(area * roomRates.otherBedAreaShare),
        roomRates.otherBedMultiplier
      )
    );
  }

  if (
    hasFull ||
    inputs.selectedRooms.includes('Bathrooms') ||
    inputs.selectedServices.includes('Bathroom Design')
  ) {
    rooms.push(
      createRoom(
        'Bathroom Design, Vanity & Civil',
        Math.round(area * roomRates.bathCivilAreaShare),
        roomRates.bathCivilMultiplier
      )
    );
  }

  if (
    inputs.propertyType === 'commercial' ||
    inputs.propertyType === 'office' ||
    inputs.selectedServices.includes('Commercial Interior Design') ||
    inputs.selectedServices.includes('Office Interiors') ||
    inputs.selectedServices.includes('Hospitality Interiors')
  ) {
    rooms.push(
      createRoom(
        'Commercial / Office Turnkey Build',
        inputs.selectedRooms.length === 0 ? area : Math.round(area * 0.6),
        roomRates.commercialMultiplier
      )
    );
  }

  if (rooms.length === 0) {
    rooms.push(createRoom('Complete Turnkey Interior Scope', area, 1.15));
  }

  const subtotal = rooms.reduce((sum, r) => sum + r.total, 0);
  const gstTax = Math.round(subtotal * (gstPercent / 100));
  const grandTotal = subtotal + gstTax;
  const quoteId = `LHASA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  return {
    quoteId,
    version: 'v1.0',
    approvalStatus: 'Indicative Estimate',
    date: new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    baseTotal: Math.round(subtotal / finishFactor / locFactor),
    finishMultiplier: finishFactor,
    locationMultiplier: locFactor,
    subtotal,
    gstTax,
    grandTotal,
    rooms,
    validDays: 30,
  };
}
