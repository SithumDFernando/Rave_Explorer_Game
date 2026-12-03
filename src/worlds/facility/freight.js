import { courtY, freightEntry, freightTurn } from './layout.js';
import { createSectorGeometry } from './sectorGeometry.js';

export function buildFreightApproach(sector) {
  const { solid, mark, steel, glow } = sector;
  const steelwork = steel(0x41464a);
  const paving = steel(0x5f5c55, { roughness: .61 });
  const ochre = steel(0xa36a2a);
  const amber = glow(0xffbb6e);
  const head = courtY+4;
  solid([...freightEntry,courtY-.5,courtY],paving);
  solid([...freightEntry,head,head+.35],steelwork);
  for (const rect of [
    [17.75,18,-20,-11], [24,24.25,-20,-15],
    [18,24,-11,-10.75],
  ]) solid([...rect,courtY,head],steelwork);
  for (const x of [18,23.82]) {
    for (let z=-18.8; z< -14.5; z+=1.5) {
      solid([x,x+.18,z,z+.18,courtY,head],ochre);
    }
  }
  for (const z of [-18.7,-16,-13.4]) {
    solid([18,24,z,z+.16,head-.17,head],steelwork);
    mark([19.5,22.5,z+.012,z+.14,head-.177,head-.173],amber);
    mark([20.89,21.11,z,z+.82,courtY+.006,courtY+.012],amber);
  }
  sector.light(21,head-.53,-15,40,12,0xffad60);
}

export function buildFreightThreshold() {
  const sector = createSectorGeometry('S03 Freight threshold');
  const { solid, mark, steel, glow } = sector;
  const steelwork = steel(0x41464a);
  const paving = steel(0x5f5c55, { roughness: .61 });
  const ochre = steel(0xa36a2a);
  const amber = glow(0xffbb6e);
  const cool = glow(0xacdaec);
  const head = courtY+4;
  solid([...freightTurn,courtY-.5,courtY],paving);
  solid([...freightTurn,head,head+.35],steelwork);
  for (const rect of [
    [24,32,-15.25,-15], [24,32,-11,-10.75], [32,32.25,-15.25,-11],
  ]) solid([...rect,courtY,head],steelwork);
  for (let x=22; x<31; x+=1.32) mark([x,x+.58,-13.1,-12.9,courtY+.006,courtY+.012],amber);
  // The far freight shutter is scenery and defines the S03 construction boundary.
  solid([31.74,32,-14.86,-11.14,courtY,head-.16],ochre);
  const shutter = steel(0x383c3c);
  solid([31.61,31.74,-14.52,-11.48,courtY,head-.48],shutter);
  for (let y=courtY+.32; y<head-.53; y+=.34) {
    mark([31.602,31.605,-14.46,-11.54,y,y+.037],steelwork);
  }
  mark([31.596,31.599,-14.28,-11.72,head-.87,head-.74],cool);
  sector.light(28.5,head-.58,-13,38,10,0xffb778);
  sector.finish();
  return sector;
}
