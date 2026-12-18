export type Pt = [number, number];

export interface Room {
  id: number;
  label: string;
  polygon: Pt[];
  holes: Pt[][];
  area_px: number;
  area_m2: number | null;
  centroid: Pt;
}

export interface Wall {
  id: number;
  p1: Pt;
  p2: Pt;
  thickness: number;
  exterior: boolean;
}

export interface Opening {
  id: number;
  kind: "door" | "window";
  polygon: Pt[];
  center: Pt;
  width: number;
  depth: number;
  angle: number;
  wall_id: number | null;
}

export interface Geometry {
  dimensions?: {position:Pt; text:string}[];
  width: number;
  height: number;
  rooms: Room[];
  walls: Wall[];
  openings: Opening[];
  wall_polygons: Pt[][];
  px_per_meter: number | null;
  meta: Record<string, unknown>;
}

export const BACKGROUND = 0;
export const WALL = 1;
export const ROOM = 2;
export const WALL_CLASS = WALL;
export const ROOM_CLASS = ROOM;
export const DOOR = 3;
export const WINDOW = 4;
