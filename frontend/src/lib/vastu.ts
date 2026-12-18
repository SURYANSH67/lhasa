export const VASTU_REPORTS_KEY = 'lhasa_vastu_reports';

export type VastuRoomKey = 'kitchen' | 'master' | 'pooja' | 'living' | 'bathroom' | 'toilet';
export type VastuRoomSize = { width: number; length: number };
export type VastuFurnitureItem = {
  id: string;
  asset: string;
  label: string;
  position: [number, number, number];
  rotation: number;
  scale: [number, number, number];
  color: string;
  material: string;
};
export type VastuInteriorRoomDesign = {
  roomKey: VastuRoomKey;
  width: number;
  length: number;
  wallColor: string;
  floorColor: string;
  ceiling: boolean;
  lighting: number;
  furniture: VastuFurnitureItem[];
};
export type VastuHouseRoom = {
  id: string;
  name: string;
  sourceKey: VastuRoomKey;
  direction: string;
  x: number;
  z: number;
  width: number;
  length: number;
};
export type VastuHouseOpening = {
  id: string;
  roomId: string;
  wall: 'north' | 'east' | 'south' | 'west';
  type: 'door' | 'window';
  offset: number;
  width: number;
};
export type VastuHousePlan = { rooms: VastuHouseRoom[]; openings: VastuHouseOpening[] };
export type VastuInteriorDesign = Partial<Record<VastuRoomKey, VastuInteriorRoomDesign>> & {
  housePlan?: VastuHousePlan;
};

export function createStarterFurniture(roomKey: VastuRoomKey): VastuFurnitureItem[] {
  const item = (asset: string, label: string, position: [number, number, number]): VastuFurnitureItem => ({
    id: `starter-${roomKey}-${asset}-${position[0]}-${position[2]}`,
    asset,
    label,
    position,
    rotation: 0,
    scale: [1, 1, 1],
    color: '#b68459',
    material: 'oak',
  });
  const layouts: Record<VastuRoomKey, VastuFurnitureItem[]> = {
    master: [
      item('designer-bed', 'Upholstered bed', [0, 0, 0.25]),
      item('designer-wardrobe', 'Walnut wardrobe', [0, 0, -1.35]),
      item('designer-side-table', 'Bedside table', [-1.32, 0, 0.25]),
      item('designer-side-table', 'Bedside table', [1.32, 0, 0.25]),
    ],
    living: [
      item('designer-sofa', 'Linen sofa', [0, 0, -0.72]),
      item('designer-coffee-table', 'Marble coffee table', [0, 0, 0.62]),
      item('designer-plant', 'Indoor planter', [1.5, 0, 1.2]),
    ],
    kitchen: [
      item('designer-cabinet', 'Accent cabinet', [0, 0, -1.1]),
      item('designer-dining-table', 'Stone dining table', [0, 0, 0.35]),
    ],
    toilet: [],
    bathroom: [item('designer-cabinet', 'Vanity cabinet', [0, 0, -0.75])],
    pooja: [
      item('designer-shelf', 'Oak display shelf', [0, 0, -0.78]),
      item('designer-plant', 'Indoor planter', [0.48, 0, 0.48]),
    ],
  };
  return layouts[roomKey].map((furniture) => ({
    ...furniture,
    position: [...furniture.position] as [number, number, number],
  }));
}
export type VastuReport = {
  requestDetails?: import('./consultationDetails').Details;
  consultation?: {
    paymentId: string;
    amount: number;
    test: boolean;
    details?: import('./consultationDetails').Details;
    appointment?: import('./consultationDetails').Appointment;
  };
  id: string;
  leadId: string;
  clientName: string;
  phone: string;
  city: string;
  createdAt: string;
  planName: string;
  north: string;
  entrance: string;
  rooms: Record<VastuRoomKey, string>;
  roomSizes?: Partial<Record<VastuRoomKey, VastuRoomSize>>;
  interiorDesign?: VastuInteriorDesign;
  lockedDesign?: {
    geometry: import('./floorplan/types').Geometry;
    design: import('./floorplan/interiors').Design;
  };
  score: number | null;
  scoreBasis: string;
  findings: { room: string; direction: string; aligned: boolean | null; detail: string }[];
  status: 'Awaiting architect review' | 'Reviewed by architect';
  architectNotes?: string;
  aiInterpretation?: { text: string; createdAt: string };
  aiInterpretationError?: string;
};

type RuleKey = VastuRoomKey | 'bedroom' | 'stairs' | 'balcony' | 'dining';
export const preferred: Record<RuleKey, string[]> = {
  bedroom: ['South-West'],
  stairs: ['South-West', 'South', 'West'],
  balcony: ['North', 'East'],
  dining: ['West', 'South'],
  kitchen: ['South-East'],
  master: ['South-West'],
  pooja: ['North-East', 'East'],
  living: ['North-West'],
  bathroom: ['North-West'],
  toilet: ['North-West', 'North'],
};
const labels: Record<VastuRoomKey, string> = {
  kitchen: 'Kitchen',
  master: 'Main bedroom',
  pooja: 'Prayer / quiet space',
  living: 'Living room',
  bathroom: 'Bathroom',
  toilet: 'Toilet',
};

export const roomRoles: Record<string, VastuRoomKey> = {
  'Main bedroom': 'master',
  Kitchen: 'kitchen',
  'Living room': 'living',
  'Prayer room': 'pooja',
  Bathroom: 'bathroom',
  Toilet: 'toilet',
};
export const placementRoles: Record<string, RuleKey> = {
  ...roomRoles,
  Bedroom: 'bedroom',
  Stairs: 'stairs',
  Balcony: 'balcony',
  'Dining room': 'dining',
};
export const advice: Record<RuleKey, [string, string]> = {
  bedroom: ['Check whether this is the main bedroom.', 'Leave clear walking space beside the bed.'],
  stairs: ['Keep the steps clear.', 'Check lighting at the landings with your designer.'],
  balcony: ['Keep the opening clear for daylight.', 'Choose planting that suits the available sunlight.'],
  dining: ['Keep space for chairs to slide out.', 'Check the route between the dining table and kitchen.'],
  master: [
    'Consider an east or west head direction.',
    'Use bedside lighting and keep the route to the door clear.',
  ],
  living: [
    'Consider north or east-facing seating.',
    'Keep the north and east sides open for light where possible.',
  ],
  kitchen: [
    'Consider an east-facing cooking position where practical.',
    'Check counter space and ventilation before rearranging appliances.',
  ],
  pooja: ['Consider an east-facing seat for prayer.', 'Use a quiet, uncluttered niche with gentle lighting.'],
  toilet: [
    'Check the toilet position separately from the bathroom.',
    'Discuss layout and ventilation with your architect.',
  ],
  bathroom: [
    'Keep the doorway clear and store toiletries together.',
    'Prioritise ventilation and check drainage before moving fixtures.',
  ],
};
export type ZoneInput = { id: number; use: string; direction: string };
export function createVastuFindings(rooms: Record<VastuRoomKey, string>, layout?: ZoneInput[]) {
  const entries = layout
    ? layout.flatMap((r) => {
        const key = placementRoles[r.use];
        if (!Object.hasOwn(placementRoles, r.use)) return [];
        return [{ key, room: r.use + ' · ' + (r.id + 1), direction: r.direction }];
      })
    : (Object.keys(labels) as VastuRoomKey[])
        .filter((key) => rooms[key])
        .map((key) => ({ key, room: labels[key], direction: rooms[key] }));
  const findings = entries.map(({ key, room, direction }) => {
    const aligned =
      !direction || direction === 'Not sure' || direction === 'Centre'
        ? null
        : preferred[key].includes(direction);
    const detail =
      aligned === null
        ? direction === 'Centre'
          ? 'Not assessed. Central rooms have no compass zone.'
          : 'Not assessed. Confirm the room direction.'
        : (aligned ? 'Matches' : 'Review') +
          ' · Traditional zones include ' +
          preferred[key].join(' or ') +
          '. ' +
          advice[key][0];
    return { room, direction, aligned, detail };
  });
  const known = findings.filter((f) => f.aligned !== null);
  const matches = known.filter((f) => f.aligned).length;
  return {
    findings,
    score: known.length ? Math.round((100 * matches) / known.length) : null,
    matches,
    assessed: known.length,
    scoreBasis: known.length
      ? `${matches} of ${known.length} assessed rooms match their preferred zones. Each room counts once. The entrance is checked separately.`
      : 'No rooms assessed yet. Confirm the room names and directions.',
  };
}
