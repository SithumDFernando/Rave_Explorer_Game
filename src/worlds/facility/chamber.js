import * as THREE from 'three';
import { cradle } from './layout.js';

export function surfaceTexture(draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function wornSurface(color, floor = false) {
  return surfaceTexture(ctx => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 256, 256);
    let seed = 231;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 16000; i++) {
      ctx.fillStyle = i % 2 ? '#130e0b0a' : '#fff0d70a';
      ctx.fillRect(random()*256, random()*256, 1+random()*4, 1+random()*2);
    }
    for (let i = 0; i < 240; i++) {
      const x = random()*256, y = random()*256;
      ctx.fillStyle = i % 2 ? '#392c2455' : '#f2d2a266';
      ctx.fillRect(x, y, 1+random()*6, .8);
    }
    ctx.strokeStyle = '#17141390';
    ctx.lineWidth = floor ? 3 : 2;
    ctx.strokeRect(1, 1, 254, 254);
    for (const x of [8, 248]) for (const y of [8, 248]) {
      ctx.fillStyle = '#33302b';
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI*2);
      ctx.fill();
    }
  });
}

function displayTexture() {
  return surfaceTexture(ctx => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 256);
    gradient.addColorStop(0, '#06232d');
    gradient.addColorStop(1, '#11647a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#62d9ee50';
    for (let i = 16; i < 256; i += 16) {
      ctx.strokeRect(i, 0, 1, 256);
      ctx.strokeRect(0, i, 256, 1);
    }
    ctx.strokeStyle = '#92e9f5';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 10, 236, 236);
    ctx.beginPath();
    ctx.arc(163, 119, 37, 0, Math.PI*2);
    ctx.stroke();
    ctx.strokeRect(23, 70, 67, 99);
    ctx.fillStyle = '#b3f6ff';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ACCESS', 23, 41);
    for (let i=0; i<5; i++) ctx.fillRect(23, 187 + i*8, 48 + i*12, 2);
  });
}

function chamferedBox() {
  const shape = new THREE.Shape();
  shape.moveTo(-.5, -.35);
  for (const [x,y] of [[-.35,-.5],[.35,-.5],[.5,-.35],[.5,.35],[.35,.5],[-.35,.5],[-.5,.35]]) {
    shape.lineTo(x,y);
  }
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
  geometry.translate(0, 0, -.5);
  geometry.computeBoundingSphere();
  return geometry;
}

export function createChamberMaterials(steel, glow) {
  const finish = wornSurface('#b0a69a');
  const floor = wornSurface('#514b45', true);
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  floor.repeat.set(6, 6);
  const display = displayTexture();
  const materials = {
    enamel: new THREE.MeshStandardMaterial({ map: finish, roughness: .77 }),
    dark: steel(0x393633),
    graphite: steel(0x1f201f),
    hardware: steel(0x70675a),
    flooring: new THREE.MeshStandardMaterial({ map: floor, roughness: .62, metalness: .15 }),
    amber: glow(0xffb252),
    fixture: glow(0xffdfaa),
    screen: new THREE.MeshBasicMaterial({ map: display }),
  };
  return { ...materials, chamfer: chamferedBox(), dispose() {
    for (const material of Object.values(materials)) material.dispose();
    for (const texture of [finish, floor, display]) texture.dispose();
    this.chamfer.dispose();
  } };
}

export function buildChamber({ solid, mark, chamfer, accessSignal }, mat) {
  // Each wall course leaves a recessed band for the service conduits.
  for (const side of [-1, 1]) {
    const edge = side * 6;
    const face = (depth) => side < 0 ? [edge, edge+depth] : [edge-depth, edge];
    for (let z = -5.7; z < 5.8; z += 2) {
      for (const [bottom, top] of [[.28,.97],[1,1.67],[2.04,2.88],[2.91,3.77]]) {
        solid([...face(.045), z, z+1.92, bottom, top], mat.enamel);
      }
    }
    for (let z = -5.8; z < 5; z += 3.85) {
      solid([...face(.23), z, z+.18, .02, 3.99], mat.dark);
    }
    for (const y of [1.76,1.9]) {
      solid([...face(.10), -5.8, 5.8, y, y+.055], mat.hardware);
    }
    const [west, east] = side < 0 ? [-5.78,-1.71] : [1.71,5.78];
    for (const [bottom,top] of [[.23,1],[1.04,1.68],[2.06,2.95],[2.99,3.77]]) {
      solid([west,east,-5.748,-5.697,bottom,top], mat.enamel);
    }
    for (const y of [1.78,1.93]) solid([west,east,-5.748,-5.65,y,y+.06], mat.hardware);
    const [x,X] = side < 0 ? [-1.69,-1.5] : [1.5,1.69];
    solid([x,X,-5.747,-5.53,0,4], mat.dark);
    mark([x+.045,X-.045,-5.528,-5.524,1.1,2.3], accessSignal);
    solid([side*1.25-.035,side*1.25+.035,-4.95,3.9,3.935,4], mat.amber);
  }
  for (let z = -4.85; z < 3.9; z += 1.25) {
    solid([-.67,.67,z,z+1.16,3.94,4], mat.fixture);
  }
  for (let x = -5.6; x < 5; x += 2) {
    for (const [bottom,top] of [[.23,1],[1.04,1.68],[2.06,2.95],[2.99,3.77]]) {
      solid([x,x+1.85,5.955,6,bottom,top], mat.enamel);
    }
  }
  for (const y of [1.78,1.93]) solid([-5.62,5.62,5.90,6,y,y+.06], mat.hardware);

  // A lighter lining and warm soffit carry the chamber finish beyond the door.
  for (const [west,east] of [[-2,-1.96],[1.96,2]]) {
    for (const z of [-9.67,-7.85]) {
      solid([west,east,z,z+1.5,.25,1.2], mat.enamel);
      solid([west,east,z,z+1.5,1.94,3.3], mat.enamel);
    }
  }
  for (const z of [-9.65,-8.4,-7.15]) {
    solid([-.52,.52,z,z+.85,3.96,4], mat.fixture);
  }

  // West-facing upright service cradle with separate restraint arms and a foot tray.
  chamfer([...cradle.slice(0,4),0,.23], mat.dark);
  chamfer([2.9,4.8,.14,1.86,.23,2.5], mat.dark);
  chamfer([2.74,2.9,.35,1.65,.40,2.31], mat.graphite);
  chamfer([2.66,2.74,.48,1.52,.48,2.19], mat.hardware);
  for (const z of [.20,1.52]) {
    chamfer([2.10,2.90,z,z+.28,.23,2.04], mat.enamel);
    mark([2.095,2.099,z+.10,z+.18,.77,1.62], mat.amber);
    for (const y of [.62,1.66]) {
      chamfer([2.18,2.66,z+.10,z+.33,y,y+.20], mat.dark);
    }
  }
  chamfer([2.14,2.66,.46,1.54,.23,.43], mat.graphite);
  mark([2.735,2.739,.74,1.26,2.23,2.28], mat.amber);

  // A fixed equipment rack leaves the central path and camera boom clear.
  solid([-5.95,-5.32,-.25,1.55,0,3.04], mat.dark);
  for (let y=.27; y<2.8; y+=.36) {
    solid([-5.319,-5.27,-.13,1.43,y,y+.28], mat.hardware);
    for (let i=0;i<4;i++) mark([-5.269,-5.265,.02,1.02,y+.045+i*.047,y+.065+i*.047], mat.graphite);
    mark([-5.269,-5.265,1.19,1.30,y+.105,y+.16], mat.amber);
  }
}
