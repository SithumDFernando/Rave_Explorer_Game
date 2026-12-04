import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../worldState.js';
import { createSectorGeometry } from '../facility/sectorGeometry.js';
import { createChamberMaterials, surfaceTexture, wornSurface } from '../facility/chamber.js';

export const replacedParts = new Set([
  'Cradle plinth', 'Cradle back', 'Boot console', 'Console display',
].map(THREE.PropertyBinding.sanitizeNodeName));

export function buildOpeningDetail(overlookGuards) {
  const sector = createSectorGeometry('S01–S02 architectural detail');
  const { solid, mark, steel, glow, own, light } = sector;
  const chamber = createChamberMaterials(
    color => new THREE.MeshStandardMaterial({ color, roughness: .78 }),
    color => new THREE.MeshBasicMaterial({ color }),
  );
  const graphite = steel(0x34414b, { metalness: .28 });
  const alloy = steel(0x77868c, { metalness: .44, roughness: .44 });
  const window = steel(0x233643, { roughness: .34, emissive: 0x142330, emissiveIntensity: .4 });
  const amber = glow(0xffac54);
  const cyan = glow(0x92edf9);
  const daylight = glow(0xd0e5fa);
  const panelMap = wornSurface('#aeb5b8');
  const panel = own(new THREE.MeshStandardMaterial({ map: panelMap, roughness: .65, metalness: .15 }));
  const signs = [];

  function sign(text, bounds) {
    const texture = surfaceTexture(ctx => {
      ctx.fillStyle = '#1a2730';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#eac491';
      ctx.fillRect(14, 22, 7, 212);
      ctx.font = 'bold 36px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 34, 128, 204);
    });
    signs.push(texture);
    mark(bounds, own(new THREE.MeshBasicMaterial({ map: texture })));
  }

  function chamfer(bounds, material) {
    const shape = sector.mesh(bounds, material);
    const [minX,maxX,minZ,maxZ,minY,maxY] = bounds;
    sector.register(boxColliders, { minX,maxX,minZ,maxZ,minY,maxY,surface:'metal' });
    sector.register(cameraColliders, shape);
    shape.geometry = chamber.chamfer;
    shape.receiveShadow = true;
    sector.group.add(shape);
  }

  // The master GLB's solid guard bounds also cover these closely spaced rails.
  for (const { minX:x,maxX:X,minZ:z,maxZ:Z,minY:y,maxY:Y } of overlookGuards) {
    const horizontal = X-x > Z-z;
    mark([x,X,z,Z,y,y+.36], panel);
    mark([x,X,z,Z,Y-.07,Y], alloy);
    const run = horizontal ? X-x : Z-z;
    for (let offset=.055; offset<run-.06; offset+=.21) {
      const post = horizontal ? [x+offset,x+offset+.035,z,Z] : [x,X,z+offset,z+offset+.035];
      mark([...post,y+.36,Y-.07], graphite);
    }
  }

  // S01. Keep the existing door and pocket assembly and extend its panel rhythm.
  for (const [edge, inside, outer] of [[-6,-5.94,-5.78],[6,5.94,5.78]]) {
    const face = depth => edge < 0 ? [edge,depth] : [depth,edge];
    for (let z = -5.6; z < 5; z += 2) {
      for (const [y,Y] of [[.33,1.45],[1.91,2.83],[2.88,3.68]]) {
        solid([...face(inside),z,z+1.92,y,Y], chamber.enamel);
      }
    }
    for (const z of [-5.7,-2,2.3,5.55]) {
      solid([...face(outer),z,z+.18,0,3.99], chamber.dark);
    }
    for (const y of [1.52,1.70]) {
      solid([...face(edge*.978),-5.64,5.52,y,y+.07], chamber.hardware);
    }
    for (const z of [-4.7,-.9,3]) {
      solid([...face(edge*.979),z,z+1.45,.20,.48], chamber.dark);
      const front = edge*.977;
      for (let i=0;i<11;i++) {
        mark([front-.002,front+.002,z+.12+i*.11,z+.17+i*.11,.25,.42], chamber.graphite);
      }
    }
  }
  for (const x of [-5.7,-3.8,-1.9,0,1.9,3.8]) {
    for (const y of [.36,1.55,2.74]) {
      solid([x,x+1.84,5.944,6,y,y+.98], chamber.enamel);
    }
  }
  for (const z of [-4.7,-3.38,-2.06,-.74,.58,1.90,3.22]) {
    solid([-1.5,1.5,z,z+1.29,3.85,3.99], chamber.graphite);
    mark([-1.13,1.13,z+.08,z+1.19,3.842,3.845], chamber.fixture);
    for (const edge of [-1.34,1.29]) mark([edge,edge+.04,z+.04,z+1.23,3.841,3.844], amber);
  }

  // Upright service cradle, viewed from the west with an open foot tray.
  chamfer([2,5,.02,1.98,0,.28], chamber.dark);
  chamfer([4.21,4.78,.18,1.82,.28,3.21], chamber.dark);
  chamfer([4.02,4.21,.38,1.62,.48,2.89], chamber.graphite);
  chamfer([3.03,4.26,.17,1.83,2.84,3.21], chamber.dark);
  chamfer([3.04,4.18,.42,1.58,.28,.51], chamber.hardware);
  for (const z of [.18,1.54]) {
    chamfer([3.03,4.26,z,z+.28,.28,2.85], chamber.enamel);
    for (const y of [.72,1.91]) {
      chamfer([2.86,3.33,z+.07,z+.30,y,y+.18], chamber.dark);
    }
    mark([3.022,3.027,z+.095,z+.177,1.02,1.75], amber);
  }
  mark([3.37,3.89,.77,1.23,2.834,2.839], amber);
  chamfer([-3.49,-2.51,-4.72,-4.05,0,.86], chamber.dark);
  chamfer([-3.61,-2.39,-4.83,-3.99,.83,1.04], chamber.hardware);
  mark([-3.42,-2.58,-4.71,-4.11,1.048,1.054], chamber.screen);
  for (const [x,z,y,power,range,color] of [
    [0,-2.7,3.38,55,10,0xffb574], [3,1,2.65,24,7,0xffa653],
    [-3,-4,1.33,4,3,0x60ddff],
  ]) light(x,y,z,power,range,color);

  // Repeated lintels and inlays follow the dogleg. The last bay cues the atrium.
  for (const [x,X,z,Z] of [
    [-1.75,1.75,-8.8,-8.15], [-1.75,1.75,-11.7,-11.05],
    [3.2,3.9,-13.75,-10.25], [6.35,7.05,-13.75,-10.25],
    [8.25,11.75,-15.9,-15.25],[8.25,11.75,-18.9,-18.25],
  ]) {
    solid([x,X,z,Z,3.82,3.99], graphite);
    mark([x+.09,X-.09,z+.08,Z-.08,3.811,3.816], Z < -14 ? daylight : amber);
  }
  for (const x of [8.48,11.52]) mark([x-.036,x+.036,-19.4,-14.55,.009,.015], cyan);
  solid([8.86,11.14,-19.08,-18.995,3.12,3.82], graphite);
  sign('S02 ATRIUM', [8.95,11.05,-18.989,-18.984,3.18,3.68]);

  // S02. Backed galleries suggest depth while retaining the enclosure.
  for (const [inner,edge,trim] of [[-13.22,-14,-13.11],[33.22,34,33.11]]) {
    const span = (a,b) => [Math.min(a,b),Math.max(a,b)];
    const face = [trim-.006,trim+.006];
    for (const y of [-7.6,0,7,13.5]) {
      solid([...span(inner,edge),-67.65,-29,y-.36,y-.05], graphite);
      for (let z = -67; z < -34; z += 6) {
        solid([...span(trim,edge),z,z+5.62,y,y+3.3], panel);
        mark([...face,z+.26,z+5.36,y+.43,y+2.97], window);
        for (const rib of [z+.29,z+2.81,z+5.22]) {
          solid([...span(trim,trim+(trim<0?.115:-.115)),rib,rib+.14,y+.35,y+3.04], alloy);
        }
        mark([...span(trim+(trim<0?.012:-.012),trim+(trim<0?.023:-.023)),
          z+.55,z+5.06,y+2.71,y+2.81], y === -7.6 ? amber : daylight);
      }
    }
  }
  for (const y of [-7.6,0,7,13.5]) {
    for (let x = -13.5; x < 32; x += 6) {
      solid([x,x+5.65,-68,-67.5,y,y+3.35], panel);
      mark([x+.22,x+5.43,-67.49,-67.48,y+.4,y+2.92], window);
      solid([x+2.72,x+2.84,-67.5,-67.37,y+.38,y+3.01], alloy);
      mark([x+.35,x+5.30,-67.471,-67.465,y+2.74,y+2.86], amber);
    }
  }
  for (const z of [-66.4,-58.4,-50.4,-42.4,-34.4,-26.4]) {
    solid([-13.7,33.7,z,z+.34,18.24,18.98], graphite);
    for (const [x,X] of [[-12.7,10.5],[17.5,32.7]]) {
      solid([x,X,z+.57,z+5.48,18.72,18.98], alloy);
      mark([x+.14,X-.14,z+.71,z+5.34,18.705,18.712], daylight);
      for (let edge=x+3.6;edge<X-.2;edge+=3.6) {
        solid([edge,edge+.1,z+.62,z+5.43,18.66,18.72], graphite);
      }
    }
  }

  // The tower collar and bridge fascias read from both the balcony and court.
  solid([10.92,17.08,-47.56,-41.44,-8,-6.86], alloy);
  for (const [y,Y] of [[2.81,4.22],[5.37,6.14],[16.6,17.48]]) {
    solid([11.14,16.86,-47.36,-41.64,y,Y], graphite);
  }
  for (const x of [12.08,15.78]) {
    solid([x,x+.13,-42,-41.82,-6.85,16.56], alloy);
  }
  mark([12.28,15.72,-41.432,-41.425,-7.68,-7.38], amber);
  for (const [west,east] of [[-13.7,11.14],[16.86,33.7]]) {
    solid([west,east,-42.47,-42.23,3.53,4.23], graphite);
    solid([west,east,-42.24,-42.15,3.72,4.16], panel);
    for (let x=west+.52;x<east-.65;x+=3) {
      mark([x,x+.07,-42.147,-42.142,3.75,4.13], graphite);
    }
    for (let x=west+2;x<east-1.3;x+=5) {
      mark([x,x+1.1,-43.05,-42.54,3.521,3.526], amber);
    }
  }
  for (let x=4.4;x<15.7;x+=2.3) {
    mark([x,x+.58,-27.879,-27.874,.15,.27], amber);
  }
  // Stair nosings follow the existing 32-step geometry.
  for (let step=1;step<=32;step++) {
    const z = -26-step*.875, y = -step*.25;
    mark([26.22,29.78,z+.028,z+.094,y+.008,y+.013], step%4 ? alloy : amber);
  }
  sign('LOWER COURT', [25.21,27.65,-22.132,-22.126,.42,.88]);
  sign('S03 FREIGHT', [18.7,23.3,-20.013,-20.006,-3.75,-3.1]);
  light(10,8,-26,280,31,0xc6e3ff);
  light(9,-5.6,-36.5,58,18,0xffae63);
  sector.finish();

  return {
    group: sector.group,
    dispose() {
      sector.dispose();
      chamber.dispose();
      panelMap.dispose();
      for (const texture of signs) texture.dispose();
    },
  };
}
