import * as THREE from 'three';
import { boxColliders, cameraColliders } from '../worldState.js';
import { createSectorGeometry } from '../facility/sectorGeometry.js';
import { surfaceTexture, wornSurface } from '../facility/chamber.js';

export function buildIndustryDetail(lift) {
  const sector = createSectorGeometry('S03–S04 industry and transit detail');
  const { solid, mark, steel, glow, own, light } = sector;
  const paint = wornSurface('#a5a3a0');
  const infill = own(new THREE.MeshStandardMaterial({ map: paint, roughness: .72, metalness: .18 }));
  const graphite = steel(0x303940, { metalness: .34 });
  const dark = steel(0x252c30);
  const alloy = steel(0x687883, { metalness: .53, roughness: .45 });
  const ochre = steel(0xb87834, { metalness: .25 });
  const amber = glow(0xffbd72);
  const cool = glow(0xbbdfff);
  const stopLight = sector.glow(0x8699a4);
  const signs = [];

  function placard(title, bounds) {
    const texture = surfaceTexture(ctx => {
      ctx.fillStyle = '#1c272f';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#e7b375';
      ctx.fillRect(12, 23, 6, 210);
      ctx.font = 'bold 37px monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 28, 128, 214);
    });
    signs.push(texture);
    mark(bounds, own(new THREE.MeshBasicMaterial({ map: texture })));
  }

  // Shared roof bays and warm work lights carry the S03 concept through the hall.
  for (const z of [-36,-28,-20,-12,-4]) {
    solid([36.3,75.7,z,z+.4,3.17,3.98], graphite);
    for (const [x,X] of [[37,50.5],[52,65.6],[67,75]]) {
      solid([x,X,z+.6,z+4.4,3.74,3.99], dark);
      mark([x+.13,X-.13,z+.74,z+4.26,3.729,3.736], amber);
      for (let trim=x+2.9;trim<X-.1;trim+=2.9) {
        solid([trim,trim+.075,z+.68,z+4.32,3.69,3.76], alloy);
      }
    }
  }
  for (const z of [-38,-30,-22,-14,-6,2]) {
    // The freight opening occupies the west wall from Z -15 to -11.
    if (z !== -14) solid([36,36.49,z,z+.43,-8,3.17], graphite);
    solid([75.51,76,z,z+.43,-8,3.17], graphite);
  }
  for (const z of [-36,-28,-20,-12,-4]) {
    for (const y of [-7.15,-4.6,-1.1]) {
      solid([75.91,76,z,z+6.6,y,y+1.6], infill);
    }
  }
  for (const x of [45.3,69.7]) {
    solid([x,x+.34,-34,-24,-.46,-.12], graphite);
  }
  solid([44.8,70.6,-29.75,-28.84,-.18,.55], ochre);
  solid([57,58.9,-30.02,-28.52,-.77,-.16], graphite);
  solid([57.42,58.49,-29.81,-28.78,-1.71,-.77], dark);
  mark([57.54,58.38,-29.815,-29.809,-1.45,-1.18], amber);

  // The conveyor, hoist and fixed manipulator arms occupy the machine enclosure.
  for (let x=46.15;x<68.9;x+=.35) {
    solid([x,x+.15,-30.83,-28.14,-6.7,-6.62], alloy);
  }
  for (const z of [-31,-28.12]) solid([46,69,z,z+.12,-6.78,-6.52], ochre);
  solid([46,69,-27.88,-27.78,-8,-7.05], dark);
  for (let x=46;x<69;x+=2.25) solid([x,x+.16,-27.94,-27.72,-8,-6.69], ochre);
  solid([46,69,-27.92,-27.74,-6.77,-6.66], ochre);

  const jointGeometry = new THREE.CylinderGeometry(.5,.5,1,16);
  jointGeometry.rotateZ(Math.PI/2);
  const linkBounds = new THREE.Box3();
  const up = new THREE.Vector3(0,1,0);
  function fixedMachinePart(mesh) {
    sector.group.add(mesh);
    mesh.updateMatrixWorld();
    linkBounds.setFromObject(mesh);
    const { min, max } = linkBounds;
    const proxy = sector.mesh([min.x,max.x,min.z,max.z,min.y,max.y]);
    sector.register(cameraColliders, proxy);
    sector.register(boxColliders, {
      minX:min.x,maxX:max.x,minY:min.y,maxY:max.y,minZ:min.z,maxZ:max.z,surface:'metal',
    });
    mesh.receiveShadow = true;
  }
  for (const x of [48.5,56.5,64.5]) {
    const pivots = [[x,-4.97,-32.48],[x,-3.15,-31.88],[x,-4.06,-29.74]];
    for (const [a,b] of [[pivots[0],pivots[1]],[pivots[1],pivots[2]]]) {
      const delta = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const arm = new THREE.Mesh(sector.cube, ochre);
      arm.position.set(...a).addScaledVector(delta,.5);
      arm.scale.set(.36,delta.length(),.35);
      arm.quaternion.setFromUnitVectors(up,delta.normalize());
      fixedMachinePart(arm);
    }
    for (const point of pivots) {
      const pivot = new THREE.Mesh(jointGeometry, graphite);
      pivot.position.set(...point);
      pivot.scale.set(.51,.59,.59);
      fixedMachinePart(pivot);
    }
    solid([x-.27,x+.27,-30.01,-29.35,-4.61,-4.2], alloy);
  }
  for (let x=38.45;x<59.7;x+=1.6) {
    mark([x,x+.85,-21.98,-21.93,-3.81,-3.69], ochre);
  }
  for (let z=-23.75;z>=-33;z-=1.05) {
    mark([40.15,43.85,z,z+.39,-7.988,-7.982], ochre);
  }
  solid([51.8,60.2,-39.97,-39.64,-3,-2.24], graphite);
  placard('S04 TRANSIT', [53.5,58.5,-39.632,-39.627,-2.87,-2.34]);
  light(47,-.75,-27,185,25,0xffb77a);
  light(64,-.5,-29,170,24,0xffc18b);

  // S04 retains a pedestrian lane east of the working rail bed.
  for (let z=-76.5;z<-41;z+=.88) {
    solid([51.55,55.42,z,z+.17,-8,-7.967], dark);
  }
  solid([51.04,51.17,-76.62,-42.5,-7.18,-7.06], alloy);
  for (let z=-76.6;z<-43;z+=1.8) {
    solid([51,51.21,z,z+.13,-8,-7.16], graphite);
    mark([55.55,55.68,z,z+.57,-7.991,-7.985], ochre);
  }
  for (const z of [-74,-68,-62,-56,-50,-44]) {
    solid([44.25,67.75,z,z+.57,.3,1.06], graphite);
    for (const [x,X] of [[44,44.82],[67.18,68]]) {
      solid([x,X,z,z+.6,-8,.3], graphite);
      solid([x,X,z+.04,z+.53,-7.99,-7.34], alloy);
    }
    for (const [x,X] of [[44.86,45.07],[66.93,67.14]]) {
      solid([x,X,z+.6,z+5.55,-6.8,-.42], infill);
      mark([x+.03,X-.03,z+.67,z+5.45,-2.14,-2.06], graphite);
    }
    solid([53.75,58.25,z-.1,z+.68,.14,.34], alloy);
    mark([54,58,z,z+.57,.132,.137], cool);
    mark([55.29,55.54,z-.22,z-.065,-7.992,-7.986], amber);
    solid([66.91,67.21,z+.12,z+.55,-7.88,-7.49], graphite);
    mark([66.899,66.904,z+.18,z+.49,-7.79,-7.57], amber);
  }
  // A lined shaft wall makes the change of level readable from the deck.
  for (const y of [-7.74,-5.15,-2.56,.03,2.62,5.21,7.8]) {
    solid([53.15,62.55,-87.98,-87.79,y,y+2.46], infill);
    solid([53.12,62.58,-87.80,-87.73,y+2.33,y+2.45], graphite);
  }
  for (const x of [54,59.92]) {
    solid([x,x+.10,-87.73,-87.52,-7.8,10.27], alloy);
  }
  for (const [y,label] of [[-8,'B1  CARGO'],[0,'L0  SECURITY'],[8,'L1  GARDENS']]) {
    solid([44.22,44.53,-84.4,-79.8,y+1.8,y+2.58], graphite);
    placard(label,[44.536,44.541,-84.22,-79.98,y+1.95,y+2.45]);
    solid([60.3,60.65,-86.42,-77.62,y+.02,y+.24], graphite);
    mark([60.29,60.296,-83.4,-80.6,y+.075,y+.18], y === 8 ? cool : amber);
  }
  for (const z of [-69,-58,-46]) light(55,-.2,z,100,19,0xb9d9ff);
  light(57,10.2,-82,120,21,0x9dd5ff);
  light(58,-4.4,-85,75,14,0xc6e5ff);
  sector.finish();

  // Low-profile markings are attached to the moving deck and share its collider.
  const deck = createSectorGeometry('Cargo lift surface details');
  const edge = deck.glow(0xffbd5e);
  const inset = deck.steel(0x4d5a64, { metalness: .32 });
  const { minX,maxX,minZ,maxZ,maxY } = lift.box;
  const [x,y,z] = lift.node.position.toArray();
  deck.mark([minX-x+.32,maxX-x-.32,minZ-z+.16,maxZ-z-.16,maxY-y+.002,maxY-y+.006], dark);
  for (const rail of [minX+.18,maxX-.25]) {
    deck.mark([rail-x,rail-x+.075,minZ-z+.17,maxZ-z-.17,maxY-y+.006,maxY-y+.01], edge);
  }
  for (let p=minZ+.4;p<maxZ-.35;p+=.58) {
    deck.mark([minX-x+.46,maxX-x-.46,p-z,p-z+.055,maxY-y+.009,maxY-y+.012], inset);
  }
  deck.mark([minX-x+.85,maxX-x-.85,minZ-z+.22,minZ-z+.29,maxY-y+.008,maxY-y+.014], stopLight);
  deck.finish();
  lift.node.add(deck.group);

  return {
    group: sector.group,
    setLiftMoving(moving) { stopLight.color.setHex(moving ? 0xffad58 : 0x85e8fa); },
    dispose() {
      deck.dispose();
      sector.dispose();
      jointGeometry.dispose();
      paint.dispose();
      for (const texture of signs) texture.dispose();
    },
  };
}
