import weights from './doorWeights.json';
import { opening } from './corrections';
import type { Geometry, Pt } from './types';

// The same normalized sampling grid as backend/train_door_ranker.py.
const samples = [0.8, 1, 1.2].flatMap(radius =>
  Array.from({length:24}, (_,i) => {
    const angle = .12 + i*(Math.PI/2-.24)/23;
    return [radius*Math.cos(angle), radius*Math.sin(angle)];
  })
);

export function refineDoors(g: Geometry, gray: Uint8Array, width: number, height: number) {
  const scale = width/g.width;
  const ink = (x:number, y:number, limit:number) => {
    const col = Math.round(x), row = Math.round(y);
    return col>=0 && row>=0 && col<width && row<height && gray[row*width+col]<limit;
  };
  const verified = new Set<number>();
  for (const wall of g.walls) {
    const [x,y] = wall.p1.map(v=>v*scale);
    const dx = wall.p2[0]*scale-x, dy = wall.p2[1]*scale-y;
    const length = Math.hypot(dx,dy), depth = wall.thickness*scale;
    if (length < 16 || depth < 2) continue;
    const u = dx/length, v = dy/length;
    const at = (s:number,n:number):Pt => [x+u*s-v*n,y+v*s+u*n];
    const point = (s:number):Pt => {
      const [a,b] = at(s,0);
      return [a/scale,b/scale];
    };
    const swing = (hinge:number, span:number, side:number) => {
      const radius = Math.max(1,Math.round(Math.abs(span)/24));
      let score = weights[9];
      for (let i=0;i<samples.length;i++) {
        const [a,b] = samples[i];
        const [cx,cy] = at(hinge+a*span,side*(depth/2+b*Math.abs(span)));
        let hit = false;
        for(let j=-radius;j<=radius && !hit;j++) for(let k=-radius;k<=radius;k++) {
          if(ink(cx+j,cy+k,222)){hit=true;break;}
        }
        if(hit) score+=weights[Math.floor(i/8)]/8;
      }
      return score;
    };
    // A corner door can shorten the segmented wall. Search up to the
    // nearest crossing wall, but extend the model only for a verified swing.
    let low = 0, high = length;
    for (const other of g.walls) {
      if (other.id === wall.id) continue;
      const project = ([a,b]:Pt) => [(a*scale-x)*u+(b*scale-y)*v, (b*scale-y)*u-(a*scale-x)*v];
      const [a,b] = project(other.p1), [c,d] = project(other.p2);
      if (Math.abs(d-b) <= 2*Math.abs(c-a) || Math.min(b,d)>depth || Math.max(b,d)<-depth) continue;
      const cross = a-b*(c-a)/(d-b);
      if (cross < 0 && cross >= -6*depth && (!low || cross>low)) low=cross;
      if (cross > length && cross <= length+6*depth && (high===length || cross<high)) high=cross;
    }
    let current = wall;
    // A doorway must interrupt a solid stroke between two jambs.
    let start = NaN, solid = 0;
    for (let i=Math.ceil(low);i<high;i++) {
      const dark = [-.25,0,.25].filter(n=>ink(...at(i,n*depth),155)).length >= 2;
      if (!dark) {
        if(solid>=2) start=i;
        solid=0;
        continue;
      }
      solid++;
      if(solid!==2 || !Number.isFinite(start)) continue;
      const left=start, right=i-1, span=right-left;
      start=NaN;
      if(right<=0 || left>=length) continue;
      if(span<Math.max(9,depth*1.6) || span>Math.min(depth*12,Math.max(width,height)*.15)) continue;
      const center=point((left+right)/2);
      const nearby=g.openings.filter(o=>o.wall_id===wall.id &&
        Math.hypot(o.center[0]-center[0],o.center[1]-center[1]) < (span/scale+o.width)/2);
      if(nearby.length>1 || nearby.some(o=>o.width*scale>1.6*span)) continue;
      const score=Math.max(...[-1,1].flatMap(side=>[swing(left,span,side),swing(right,-span,side)]));
      if(score<.68) continue;
      const extended = {...current, p1:left<0 ? point(low) : current.p1, p2:right>length ? point(high) : current.p2};
      try {
        const updated=opening(g,extended,point(left),point(right),'door',nearby[0]?.id);
        g={...updated,walls:updated.walls.map(w=>w.id===wall.id ? extended : w)};
        verified.add(updated.openings[updated.openings.length-1].id);
        current=extended;
      } catch { /* Keep the existing geometry if openings would overlap. */ }
    }
  }
  // The low-resolution mask can put a second short door on the
  // perpendicular wall tip next to a confirmed jamb.
  const confirmed = g.openings.filter(o=>verified.has(o.id));
  const openings = g.openings.filter(o=>{
    if (o.kind !== 'door' || verified.has(o.id) || o.wall_id === null) return true;
    const wall = g.walls.find(w=>w.id===o.wall_id);
    if (!wall) return true;
    const distance = ([x,y]:Pt) => Math.hypot(o.center[0]-x,o.center[1]-y);
    if (g.openings.some(w=>w.kind==='window' && w.wall_id===o.wall_id &&
      o.width < w.width*.3 && distance(w.center)<w.width/2)) return false;
    const endDistance = Math.min(distance(wall.p1),distance(wall.p2));
    if (endDistance>o.width*.6) return true;
    // A small fragment extending past the end of its own wall near
    // a swing often comes from the door leaf or a nearby label.
    if (endDistance+wall.thickness*.25<o.width/2 &&
        confirmed.some(d=>o.width<.6*d.width && distance(d.center)<1.5*d.width)) return false;
    return !confirmed.some(d=>{
      if(d.wall_id===o.wall_id || o.width>.7*d.width) return false;
      const dx=(wall.p2[0]-wall.p1[0]), dy=(wall.p2[1]-wall.p1[1]);
      const [a,b]=d.polygon;
      return Math.abs(dx*(b[0]-a[0])+dy*(b[1]-a[1])) < .15*Math.hypot(dx,dy)*d.width &&
        d.polygon.some(p=>distance(p)<o.width*.65);
    });
  });
  return {...g,openings};
}
