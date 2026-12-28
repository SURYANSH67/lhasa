import boundaryWeights from './boundaryWeights.json';
import { drawRoom } from './corrections';
import { inside } from './interiors';
import type { Geometry, Pt } from './types';
import { components, orthogonalize, polyArea, rdp, traceContour } from './vectorize';

// Work on the higher resolution OCR raster. Only investigate printed room
// labels that fell outside every detected room. Never fill the page exterior.
export function recoverLabelledRooms(
  g: Geometry, gray: Uint8Array, width: number, height: number,
  hints: {name: string; position: Pt}[],
) {
  const missing = hints.filter(h => !g.rooms.some(r => inside(h.position,r.polygon)));
  if (!missing.length || !g.walls.length) return g;
  const scale = width/g.width;
  const free = new Uint8Array(width*height).fill(1);
  // Railings can be much lighter than the walls. Retain long strokes with
  // local contrast, ignoring the colour of the paper on either side.
  function strokes(rows:number, cols:number, step:number, stride:number) {
    for (let row=3;row<rows-3;row++) {
      // Keep strong strokes independently. For weaker candidates, score
      // continuity and contrast on both sides as in train_boundary.py.
      let weakStart=-1, weakLast=-1, hits=0, both=0, changes=0;
      let start=-1, last=-1;
      for (let col=0;col<=cols;col++) {
        const k=row*stride+col*step;
        const a = col<cols ? gray[k-3*stride]-gray[k] : 0;
        const b = col<cols ? gray[k+3*stride]-gray[k] : 0;
        const contrast = Math.max(a,b);
        if (contrast >= 6) {
          if (weakStart < 0) weakStart = col;
          else if (col > weakLast+1) changes += 2;
          weakLast = col;
          hits++;
          if (Math.min(a,b) >= 6) both++;
        } else if (weakStart >= 0 && (col-weakLast > 5 || col === cols)) {
          const length = weakLast-weakStart+1;
          if (length >= Math.max(12, Math.max(width,height)*.055)) {
            const [coverage, bilateral, breaks, bias] = boundaryWeights;
            const score = bias + (coverage*hits + bilateral*both)/length + breaks*changes/(length-1);
            if (score >= 2) {
              for (let j=weakStart;j<=weakLast;j++) free[row*stride+j*step]=0;
            }
          }
          weakStart=-1;
          hits=both=changes=0;
        }
        if (contrast>=14) {
          if(start<0) start=col;
          last=col;
        } else if (start>=0 && (col-last>2 || col===cols)) {
          if(last-start>=Math.max(width,height)*.055) {
            for(let j=start-2;j<=last+2;j++) if(j>=0 && j<cols) free[row*stride+j*step]=0;
          }
          start=-1;
        }
      }
    }
  }
  strokes(height,width,1,width);
  strokes(width,height,width,1);
  // Close doors along the wall axis so a room does not leak into its neighbour.
  for(const {p1,p2,thickness} of g.walls) {
    const dx=p2[0]-p1[0], dy=p2[1]-p1[1];
    const steps=Math.ceil(Math.hypot(dx,dy)*scale);
    const r=Math.max(1,Math.round(thickness*scale/2));
    for(let j=0;j<=steps && steps>0;j++) {
      const x=Math.round((p1[0]+dx*j/steps)*scale), y=Math.round((p1[1]+dy*j/steps)*scale);
      for(let row=Math.max(0,y-r);row<=Math.min(height-1,y+r);row++) {
        free.fill(0,row*width+Math.max(0,x-r),row*width+Math.min(width,x+r+1));
      }
    }
  }
  const cc=components(free,width,height);
  const exterior=new Set([0]);
  for(let x=0;x<width;x++) exterior.add(cc.labels[x]).add(cc.labels[(height-1)*width+x]);
  for(let y=0;y<height;y++) exterior.add(cc.labels[y*width]).add(cc.labels[(y+1)*width-1]);
  for(const {name,position} of missing) {
    const id=cc.labels[Math.round(position[1]*scale)*width+Math.round(position[0]*scale)];
    if(!id || exterior.has(id) || cc.areas[id]<free.length*.002 || cc.areas[id]>free.length*.4) continue;
    exterior.add(id);
    const mask=Uint8Array.from(cc.labels,v=>Number(v===id));
    const boundary=traceContour(mask,width,height,mask.indexOf(1));
    const polygon=orthogonalize(rdp(boundary,Math.max(width,height)*.005,true),12);
    const area=polyArea(polygon);
    if(polygon.length<4 || polygon.length>16 || area>cc.areas[id]*1.08 || area<cc.areas[id]*.92) continue;
    const points:Pt[]=polygon.map(([x,y])=>[x/scale,y/scale]);
    if(!inside(position,points)) continue;
    try {
      g=drawRoom(g,points,name);
    } catch { /* Reject overlaps and invalid outlines. */ }
  }
  return g;
}
