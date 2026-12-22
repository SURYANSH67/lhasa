import { collision, finish, fits, library, studioPosition, type Design, type Item } from './interiors';
import { stylePiece } from './designOptions';
import type { Geometry } from './types';

const catalogue = Object.values(library).flat();

// Keep scan evidence separate. Only add free-standing, editable design suggestions.
export function furnish<T extends Design>(design: T, g: Geometry) {
  const items = [...design.items], finishes = {...design.finishes}, s = design.scale;
  if (!(s > 0)) return design;
  for (const room of g.rooms) {
    const f = finish(room, design);
    const label = f.name.toLowerCase();
    const here = items.filter(i => i.room === room.id);
    const wet = /bath|toilet|washroom|powder/.test(label);
    const kitchen = /kitchen/.test(label);
    if (!/bedroom|living|lounge|dining|study|office|balcony|kids room/.test(label) && !wet && !kitchen) continue;
    if (!design.finishes[room.id]) {
      finishes[room.id] = {...f, floor:'#ffffff', surface:wet || /balcony/.test(label)
        ? 'Porcelain & Ceramic Tiles' : kitchen ? 'Vitrified Tiles' : 'Laminate Wooden Flooring'};
    }

    const add = (name: string, anchor?: Item, across = 0, forward = 0, turn = 0) => {
      const preset = catalogue.find(p => p[0] === name)!;
      const [,w,d,h,asset] = preset;
      const base = stylePiece({id:crypto.randomUUID(), room:room.id, name, asset, w,d,h,
        color:'#eee8dd', material:'Matte', angle:0, x:room.centroid[0], y:room.centroid[1]}, f.theme);
      if (asset === 'rug') base.color = '#dad5cd';
      let piece: Item | undefined;
      if (anchor) {
        const a = anchor.angle*Math.PI/180;
        piece = {...base, angle:(anchor.angle+turn)%360,
          x:anchor.x+s*(across*Math.cos(a)-forward*Math.sin(a)),
          y:anchor.y+s*(across*Math.sin(a)+forward*Math.cos(a))};
      } else if (asset === 'round-dining') piece = base;
      else piece = studioPosition(base,g,s,items);
      if (!piece || !fits(piece,s,g) || collision(piece,items,s)) return;
      items.push(piece);
      here.push(piece);
      return piece;
    }
    const has = (asset:string) => here.some(i => i.asset === asset);
    if (/bedroom|kids room/.test(label)) {
      const bed = here.find(i => i.asset === 'bed' || /bed$/i.test(i.name)) || add('Queen bed') || add('Single bed');
      if (bed) {
        if (!has('side-table')) for (const side of [-1,1]) add('Side table',bed,side*(bed.w/2+.29),.27-bed.d/2);
        if (!has('rug')) add('Rug',bed,0,.46,90);
        if (!has('wardrobe') && room.area_px/s**2 > 11) add('Wardrobe');
      }
    } else if (/living|lounge/.test(label)) {
      const sofa = here.find(i => /sofa|sectional/i.test(i.name)) || add('Sofa');
      if (sofa) {
        if (!has('rug')) add('Rug',sofa,0,sofa.d/2+.65,90);
        if (!has('coffee-table')) add('Coffee table',sofa,0,sofa.d/2+.72);
        if (!has('floor-lamp')) add('Floor lamp',sofa,-sofa.w/2-.3,0);
      }
    } else if (kitchen) {
      if (!has('cooktop') && !has('cabinet')) add('Cooktop cabinet');
      if (!has('cabinet')) add('Lower cabinet');
    } else if (wet) {
      if (!has('toilet')) add('Toilet');
      if (!has('basin') && !has('cabinet')) add('Vanity');
    } else if (/study|office/.test(label)) {
      const desk = here.find(i => i.asset === 'dining-table') || add('Study desk');
      if (desk && !has('chair')) add('Chair',desk,0,desk.d/2+.4,180);
    }
    if (/dining/.test(label) && !has('round-dining') && !has('dining-table')) add('Dining set');
    if (!wet && !kitchen && !has('plant') && here.length < 7) add('Plant');
  }
  return {...design, items, finishes};
}
