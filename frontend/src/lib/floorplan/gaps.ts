import { merge } from './corrections';
import { pointSegDist } from './vectorize';
import { inside } from './interiors';
import type { Geometry, Pt, Room } from './types';

const between = (n:number,a:number,b:number) => n>=Math.min(a,b) && n<=Math.max(a,b);
function rectangle(id:number,label:string,l:number,t:number,r:number,b:number): Room {
  return {id,label,polygon:[[l,t],[r,t],[r,b],[l,b]],holes:[],area_px:(r-l)*(b-t),
    area_m2:null,centroid:[(l+r)/2,(t+b)/2]};
}

// Look for an unassigned passage between two aligned doorways.
export function passages(g:Geometry) {
  const doors=g.openings.filter(o=>o.kind==='door' && o.width>0);
  const found:Room[]=[];
  let id=Math.max(-1,...g.rooms.map(r=>r.id))+1;
  for(const a of doors) for(const b of doors){
    const [x,y]=a.center, end=b.center[1], span=end-y;
    if(span<a.width*1.2 || span>a.width*6 || Math.abs(x-b.center[0])>a.width*.25 ||
      Math.abs(a.width-b.width)>a.width*.35) continue;
    const mid=(y+end)/2;
    const sides=g.walls.filter(w=>Math.abs(w.p1[0]-w.p2[0])<w.thickness &&
      between(mid,w.p1[1],w.p2[1]) && Math.abs(w.p1[1]-w.p2[1])>span*.55);
    const l=Math.max(...sides.filter(w=>w.p1[0]<x).map(w=>w.p1[0]+w.thickness/2));
    const r=Math.min(...sides.filter(w=>w.p1[0]>x).map(w=>w.p1[0]-w.thickness/2));
    if(r-l<a.width*.65 || r-l>a.width*1.5 || Math.abs((l+r)/2-x)>a.width*.2) continue;
    const gap=rectangle(id,'Passage',l,y+a.depth/2,r,end-b.depth/2);
    if(gap.area_px<=0 || [...found,...g.rooms].some(room=>inside(gap.centroid,room.polygon) ||
      room.polygon.some(p=>inside(p,gap.polygon)) || gap.polygon.some(p=>inside(p,room.polygon)))) continue;
    if(g.walls.some(w=>between(w.p1[1],y+span*.12,end-span*.12) && between(x,w.p1[0],w.p2[0]))) continue;
    // Include the landing beyond the second doorway when both sides
    // continue to a common end wall and the landing is unassigned.
    const endWall=g.walls.find(w=>Math.abs(w.p1[1]-w.p2[1])<w.thickness &&
      between(w.p1[1],end+a.width*.4,end+a.width*1.2) &&
      between(l,w.p1[0],w.p2[0]) && between(r,w.p1[0],w.p2[0]));
    if(endWall){
      const bottom=endWall.p1[1]-endWall.thickness/2;
      const bounded=[l,r].every(edge=>g.walls.some(w=>Math.abs(w.p1[0]-edge)<w.thickness &&
        Math.abs(w.p2[0]-edge)<w.thickness && between(bottom,w.p1[1],w.p2[1])));
      const landing=rectangle(id,'Passage',l,end,r,bottom);
      if(bounded && !g.rooms.some(room=>inside(landing.centroid,room.polygon) ||
        room.polygon.some(p=>inside(p,landing.polygon)) || landing.polygon.some(p=>inside(p,room.polygon)))) {
        gap.polygon[2][1]=gap.polygon[3][1]=bottom;
        gap.area_px=(bottom-gap.polygon[0][1])*(r-l);
      }
    }
    found.push(gap);
    id++;
  }
  return found;
}

// Complete a recessed balcony only when the long outer opening, return
// wall and parallel back wall agree. Preserve its inset at the entrance.
export function completeBalcony(g:Geometry,room:Room):Room {
  if(room.label!=='Balcony'||room.holes.length) return room;
  const xs=room.polygon.map(p=>p[0]), ys=room.polygon.map(p=>p[1]);
  const l=Math.min(...xs), bottom=Math.max(...ys);
  const front=g.openings.find(o=>o.kind==='window' && Math.abs(o.center[1]-bottom)<o.depth*1.5 &&
    Math.abs(o.center[0]-o.width/2-l)<o.width*.1 && o.width>bottom-Math.min(...ys));
  if(!front) return room;
  const right=g.walls.find(w=>Math.abs(w.p1[0]-w.p2[0])<w.thickness &&
    Math.abs(w.p1[0]-front.center[0]-front.width/2)<front.width*.12 && between(bottom,w.p1[1],w.p2[1]));
  if(!right) return room;
  const r=right.p1[0]-right.thickness/2;
  const horizontal=g.walls.filter(w=>Math.abs(w.p1[1]-w.p2[1])<w.thickness && w.p1[1]<bottom);
  const back=horizontal.filter(w=>between(r,w.p1[0],w.p2[0]) && between(l,w.p1[0],w.p2[0]))
    .sort((a,b)=>b.p1[1]-a.p1[1])[0];
  if(!back) return room;
  const t=back.p1[1]+back.thickness/2;
  const notch=g.walls.find(w=>Math.abs(w.p1[0]-w.p2[0])<w.thickness &&
    between(w.p1[0],l+(r-l)*.05,l+(r-l)*.4) && Math.min(w.p1[1],w.p2[1])<t+(bottom-t)*.25 &&
    between(Math.max(w.p1[1],w.p2[1]),t+(bottom-t)*.2,bottom-(bottom-t)*.2) &&
    horizontal.some(h=>between(l,h.p1[0],h.p2[0]) && Math.abs(h.p1[1]-Math.max(w.p1[1],w.p2[1]))<h.thickness));
  if(!notch || t>=bottom || r<=l || Math.max(...xs)>r+right.thickness) return room;
  const x=notch.p1[0]+notch.thickness/2,y=Math.max(notch.p1[1],notch.p2[1])+notch.thickness/2;
  const polygon:Pt[]=[[l,y],[x,y],[x,t],[r,t],[r,bottom],[l,bottom]];
  const area=(r-l)*(bottom-t)-(x-l)*(y-t);
  if(area<room.area_px || area>room.area_px*5 || g.rooms.some(other=>other.id!==room.id &&
    [other.centroid,...other.polygon].some(p=>inside(p,polygon)))) return room;
  return {...room,polygon,area_px:area,area_m2:g.px_per_meter?area/g.px_per_meter**2:null,
    centroid:[(r+l)/2,(bottom+t)/2]};
}


// A bathtub rim can split a labelled bathroom into two polygons. Only join a
// shallow, unnamed recess across a floating line with no structural connections.
export function joinBathRecesses(g: Geometry): Geometry {
  for (const wall of g.walls) {
    if (wall.exterior || g.openings.some(o => o.wall_id === wall.id)) continue;
    const {p1, p2, thickness: t} = wall;
    const length = Math.hypot(p2[0]-p1[0], p2[1]-p1[1]);
    if (length < 5*t || length > 18*t || [p1,p2].some(p =>
      g.walls.some(w => w !== wall && pointSegDist(p,w.p1,w.p2) < 1.5*t))) continue;
    const probe = (sign: number): Pt => [
      (p1[0]+p2[0])/2 + sign*2*t*(p2[1]-p1[1])/length,
      (p1[1]+p2[1])/2 - sign*2*t*(p2[0]-p1[0])/length,
    ];
    const adjacent = [-1,1].map(sign => g.rooms.find(r => inside(probe(sign),r.polygon)));
    const bath = adjacent.find(r => r && /bathroom/i.test(r.label));
    const recess = adjacent.find(r => r?.label === 'room');
    if (!bath || !recess || recess.area_px > bath.area_px*.5 || recess.holes.length) continue;
    const axis = Math.abs(p2[0]-p1[0]) > Math.abs(p2[1]-p1[1]) ? 0 : 1;
    const span = (k:number) => {
      const values = recess.polygon.map(p => p[k]);
      return Math.max(...values)-Math.min(...values);
    };
    if (span(axis) < length || span(axis) > 2*length || span(1-axis) > .55*span(axis)) continue;
    try {
      const joined = merge(g, bath, recess);
      g = {...joined, walls: joined.walls.filter(w => w !== wall)};
    } catch { /* Keep the original boundaries if joining would overlap another space. */ }
  }
  return g;
}
