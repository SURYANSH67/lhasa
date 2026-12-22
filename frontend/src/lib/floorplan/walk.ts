import { inside, type Item } from './interiors';
import { pointSegDist } from './vectorize';
import type { Geometry, Pt } from './types';

export function walkSpace(g: Geometry, scale: number, items: Item[]) {
  const roomAt = (p: Pt) => g.rooms.find(r => inside(p,r.polygon) && !r.holes.some(h => inside(p,h)));
  const clearance = .11 * scale;
  const doors = g.openings.flatMap(o => {
    const wall = g.walls.find(w => w.id === o.wall_id);
    if (!wall || wall.exterior || o.kind !== 'door') return [];
    const dx = wall.p2[0]-wall.p1[0], dy = wall.p2[1]-wall.p1[1];
    const len = Math.hypot(dx,dy);
    if (!len) return [];
    const u = dx/len, v = dy/len;
    const t = (o.center[0]-wall.p1[0])*u + (o.center[1]-wall.p1[1])*v;
    const x = wall.p1[0]+u*t, y = wall.p1[1]+v*t;
    const half = Math.min(o.width/2,t,len-t) - clearance - scale*.03;
    const depth = wall.thickness/2 + scale*.23;
    // Only bridge a door if the drawing includes usable floor on both sides.
    if (half <= 0 || ![-1,1].every(k => roomAt([x-k*v*depth,y+k*u*depth]))) return [];
    return [{wall, contains: ([px,py]: Pt) =>
      Math.abs((px-x)*u+(py-y)*v) < half && Math.abs((py-y)*u-(px-x)*v) <= depth}];
  });
  const obstacles = items.filter(i => i.asset !== 'rug').map(i => {
    const a = i.angle*Math.PI/180;
    return {i, c: Math.cos(a), s: Math.sin(a)};
  });
  return (p: Pt) => {
    const passage = doors.find(d => d.contains(p));
    if (!passage && !roomAt(p)) return false;
    if (g.walls.some(w => w !== passage?.wall && pointSegDist(p,w.p1,w.p2) < w.thickness/2+clearance)) return false;
    return !obstacles.some(({i,c,s}) => {
      const x = (p[0]-i.x)/scale, z = (p[1]-i.y)/scale;
      return Math.abs(x*c+z*s) < i.w/2+.11 && Math.abs(z*c-x*s) < i.d/2+.11;
    });
  };
}
