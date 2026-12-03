import * as THREE from 'three';
import { boxColliders } from '../worldState.js';
import { surfaceTexture, wornSurface } from './chamber.js';
import {
  collider, court, courtY, decks, freightEntry, landing, overlook, roofY, stairs, stairCount,
} from './layout.js';
import { createSectorGeometry } from './sectorGeometry.js';
import { buildFreightApproach } from './freight.js';

export function buildAtriumSector() {
  const sector = createSectorGeometry('S02 Central Atrium');
  const { solid, opaque, mark, register, mesh, group, steel, glow, own } = sector;
  const graphite = steel(0x465057);
  const skirt = steel(0x687174);
  const wall = steel(0x818b8e);
  const pale = steel(0xd3d7d2);
  const recess = steel(0x253031);
  const glazing = steel(0x3f504e, { roughness: .31, emissive: 0x6a5037, emissiveIntensity: .28 });
  const warm = glow(0xffc381);
  const diffuser = glow(0xe3f3ff);
  const paint = glow(0xbfcbd0);
  const tile = wornSurface('#646b6e', true);
  const floor = steel(0xffffff, { map: tile, roughness: .56, metalness: .13 });
  const glass = own(new THREE.MeshBasicMaterial({
    color: 0xb6d5e0, transparent: true, opacity: .055, depthWrite: false,
  }));
  const signs = [];
  function signMaterial(text) {
    const texture = surfaceTexture(ctx => {
      ctx.fillStyle = '#232b30';
      ctx.fillRect(0,0,256,256);
      ctx.strokeStyle = '#d9ae6d';
      ctx.lineWidth = 3;
      ctx.strokeRect(6,12,244,232);
      ctx.fillStyle = '#f0d5ac';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text,128,128,230);
    });
    signs.push(texture);
    return own(new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  }

  function guard(rect, bottom, top) {
    register(boxColliders, collider([...rect, bottom, top]));
    const pane = mesh([...rect, bottom, top], glass);
    pane.renderOrder = 1;
    group.add(pane);
    opaque([...rect, bottom, bottom+.3], skirt);
    opaque([...rect, bottom+1.01, bottom+1.1], graphite);
    opaque([...rect, top-.09, top], graphite);
    const [x, X, z, Z] = rect;
    const alongX = X-x > Z-z;
    const length = alongX ? X-x : Z-z;
    const divisions = Math.ceil(length/3);
    for (let index = 0; index <= divisions; index++) {
      const offset = (length-.08)*index/divisions;
      const post = alongX ? [x+offset,x+offset+.08,z,Z] : [x,X,z+offset,z+offset+.08];
      opaque([...post,bottom+.3,bottom+1.01], graphite);
      opaque([...post,bottom+1.1,top-.09], graphite);
    }
  }

  const [west,east,north,south] = court;
  solid([...court,courtY-.6,courtY], graphite);
  for (let x = west; x < east; x += 4) for (let z = north; z < south; z += 4) {
    mark([x+.012,x+3.988,z+.012,z+3.988,courtY+.003,courtY+.012], floor);
  }
  solid([...court,roofY,roofY+.5], graphite);
  solid([west-.35,west,north,south,courtY,roofY], wall);
  solid([east,east+.35,north,south,courtY,roofY], wall);
  solid([west,east,north-.35,north,courtY,roofY], wall);
  const [gateWest,gateEast] = freightEntry;
  for (const [x,X] of [[west,8],[12,gateWest],[gateEast,east]]) {
    solid([x,X,south,south+.25,courtY,roofY], wall);
  }
  solid([8,12,south,south+.25,courtY,-.25], wall);
  solid([8,12,south,south+.25,4.25,roofY], wall);
  solid([gateWest,gateEast,south,south+.25,courtY+4,roofY], wall);

  const balcony = decks.at(-1);
  solid([...balcony,-.52,0], graphite);
  solid([...landing,-.52,0], graphite);
  for (const [x,X,z,Z] of [balcony,landing]) {
    for (let start = x; start < X; start += 2) for (let row = z; row < Z; row += 2) {
      mark([start+.012,Math.min(start+2,X)-.012,row+.012,row+1.988,.003,.012], floor);
    }
  }
  guard([3.8,16.2,-28.2,-28],0,6);
  guard([3.8,4,-28,-20],0,6);
  guard([16,16.2,-28,-26],0,6);
  guard([16,16.2,-22,-20],0,6);
  guard([16.2,26,-26.2,-26],0,5);
  guard([16.2,30,-22,-21.8],0,5);
  guard([30,30.2,-26,-22],0,5);
  solid([16.9,17.1,-25.5,-22.5,3.45,4.0], graphite);
  mark([16.89,16.895,-25.46,-22.54,3.49,3.96], signMaterial('LOWER COURT ↓'));

  const [x0,x1,z0,z1] = stairs;
  const going = (z1-z0)/stairCount;
  const rise = -courtY/stairCount;
  for (let step = 1; step <= stairCount; step++) {
    const back = z1 - (step-1)*going;
    const y = -step*rise;
    if (step !== stairCount) {
      solid([x0,x1,back-going,back,courtY,y], graphite);
      mark([x0+.04,x1-.04,back-going+.018,back-.018,y+.003,y+.013], floor);
    }
    mark([x0+.18,x1-.18,back-going+.025,back-going+.075,y+.014,y+.017], step%4 === 0 ? warm : paint);
    // The full screen prevents airborne shortcuts between floors.
    // Narrow segments step down with the stair and leave a clear bottom landing.
    if ((step-1)%4 === 0) {
      for (const edge of [[x0-.18,x0],[x1,x1+.18]]) {
        guard([...edge,back-4*going,back],Math.max(courtY,y-3*rise),y+5);
      }
    }
  }
  const [a,b,c,d] = overlook;
  for (const x of [a,b-.06]) mark([x,x+.06,c,d,.018,.022], paint);
  for (const z of [c,d-.06]) mark([a+.06,b-.06,z,z+.06,.018,.022], paint);
  for (let x=13; x<28; x+=1.35) mark([x,x+.6,-24.12,-23.88,.018,.022], warm);
  for (let z=-53; z< -21; z+=1.6) mark([20.88,21.12,z,z+.7,courtY+.02,courtY+.024], warm);
  for (let x=21.12; x<29; x+=1.45) mark([x,x+.65,-53.1,-52.9,courtY+.02,courtY+.024], warm);

  // Structural spine and spanning bridge are the landmarks in the S02 anchor.
  solid([11.5,16.5,-47,-42,courtY,roofY], graphite);
  solid([10.9,17.1,-47.6,-41.4,courtY,courtY+1.2], skirt);
  mark([12.1,15.9,-41.397,-41.39,courtY+.27,courtY+.46], warm);
  for (const x of [12.16,15.67]) mark([x,x+.13,-41.996,-41.99,courtY+1.3,roofY-1.8], skirt);
  for (const [x,X] of [[west,11.5],[16.5,east]]) {
    solid([x,X,-46.7,-42.3,3.3,4.25], graphite);
    solid([x,X,-42.3,-42.08,4.25,4.48], pale);
    solid([x,X,-42.29,-42.16,5.27,5.38], skirt);
    for (let post=x+.2;post<X-.12;post+=2.75) solid([post,post+.09,-42.28,-42.17,4.48,5.27], graphite);
    for (let fixture=x+2;fixture<X-1;fixture+=5) {
      mark([fixture,fixture+1.35,-43.2,-42.65,3.289,3.296], warm);
    }
  }

  // Backed gallery bays read as connected floors without exposing future sectors.
  for (const y of [-7,0,7]) {
    solid([west,east,-68,-64.8,y-.72,y-.2], graphite);
    mark([west+.15,east-.15,-64.795,-64.79,y-.65,y-.26], pale);
    for (let x=west; x<east; x+=8) {
      mark([x+1,x+7,-67.995,-67.99,y+.12,y+3.7], glazing);
      mark([x+1.3,x+6.7,-67.986,-67.982,y+3.28,y+3.48], warm);
      for (const edge of [x+1,x+3.95,x+6.9]) solid([edge,edge+.10,-67.98,-67.72,y,y+3.72], graphite);
      solid([x+1,x+7,-67.7,-67.58,y+3.68,y+4.12], graphite);
    }
    for (const side of [west,east]) {
      const inner = side === west ? side+2.8 : side-2.8;
      const face = side === west ? side+.015 : side-.015;
      solid([Math.min(side,inner),Math.max(side,inner),north,south-7,y-.7,y-.25], graphite);
      for (let z=north+1;z<south-7;z+=8) {
        mark([face-.008,face+.008,z,z+5.5,y+.08,y+3.5], glazing);
        mark([face-.012,face+.012,z+.3,z+5.2,y+3.15,y+3.35], warm);
      }
    }
  }
  for (let z=-65;z<-21;z+=8) {
    solid([west,east,z,z+.45,roofY-1.4,roofY], graphite);
    solid([west,west+.7,z,z+.65,courtY,roofY-1.4], graphite);
    solid([east-.7,east,z,z+.65,courtY,roofY-1.4], graphite);
    for (const [x,X] of [[-12,9],[18,32]]) {
      mark([x,X,z+.7,Math.min(z+7.45,south-.22),roofY-.023,roofY-.019], diffuser);
      for (let rib=x+2;rib<X;rib+=3) solid([rib,rib+.1,z+.46,Math.min(z+8,south),roofY-.14,roofY-.025], skirt);
    }
  }

  for (const x of [gateWest-.32,gateEast]) solid([x,x+.32,-20.48,-20,courtY,courtY+4.55], graphite);
  solid([gateWest-.32,gateEast+.32,-20.5,-20,courtY+4,courtY+4.55], graphite);
  mark([gateWest+.6,gateEast-.6,-20.505,-20.502,courtY+4.05,courtY+4.5], signMaterial('S03   FREIGHT'));
  for (const point of [
    [10, 10, -27, 380, 33], [5, 12, -50, 730, 48], [24, 13, -48, 780, 42],
    [21, -3.7, -21.5, 45, 13, 0xffab65],
  ]) sector.light(...point);

  buildFreightApproach(sector);
  sector.finish();
  return {
    group,
    dispose() {
      sector.dispose();
      tile.dispose();
      for (const sign of signs) sign.dispose();
    },
  };
}
