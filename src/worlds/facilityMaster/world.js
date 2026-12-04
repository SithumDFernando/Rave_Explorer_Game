import * as THREE from 'three';
import { scene, setAtmosphere, resetAtmosphere } from '../../scene.js';
import { playUiCue } from '../../audio.js';
import { spawnBurst } from '../../effects.js';
import { loadGLTF, disposeObjectTree } from '../../minigames/resources.js';
import { boxColliders, cameraColliders, interactables } from '../worldState.js';
import { createClearance } from '../facility/camera.js';
import { createSectorGeometry } from '../facility/sectorGeometry.js';
import { route } from './route.js';
import { buildOpeningDetail, replacedParts } from './detail.js';
import { buildIndustryDetail } from './industry.js';

const assetPath = './assets/blender/facility_master_v01/';
const stops = [-8, 0, 8];
const consolePosition = new THREE.Vector3(-3, .8, -3.9);

export function createFacilityMasterWorld(recover) {
  let epoch = 0, ready = false, root, hud, geometry, detail, industry, clearance, player;
  let door = [], doorTime = 0, opening = false, lift, liftY, targetY, next;
  const spawnPosition = new THREE.Vector3(0, 0, 1);
  const objective = text => hud.setStats({ objective: text, carriedLabel: '', coresLabel: '', cores: '' });

  function move(part, axis, distance) {
    const { node, proxy, box, original } = part;
    node.position[axis] = original.position[axis] + distance;
    proxy.position[axis] = original.center[axis] + distance;
    const suffix = axis.toUpperCase();
    box['min' + suffix] = original.box['min' + suffix] + distance;
    box['max' + suffix] = original.box['max' + suffix] + distance;
  }

  function reset() {
    opening = false;
    doorTime = next = 0;
    liftY = targetY = stops[0];
    clearance = createClearance();
    for (const leaf of door) move(leaf, 'x', 0);
    if (lift) move(lift, 'y', 0);
    if (liftControl) liftControl.position.y = liftY+.7;
    industry?.setLiftMoving(false);
    if (ready) objective('S01 · Use the access console');
  }

  function action(id, position, getLabel, run) {
    const entry = {
      id, position, radius: 1.8, getLabel,
      onInteract() {
        if (!ready || hud.isMainMenuOpen() || !player ||
            player.position.distanceTo(entry.position) > entry.radius) return;
        if (run() === false) return;
        playUiCue();
        spawnBurst(entry.position, 0x75d8ff, 8, 1.4);
      },
    };
    geometry.register(interactables, entry);
    return entry;
  }

  let liftControl;
  function build(model, records) {
    const moving = [];
    const overlookGuards = records.filter(box => box.name.startsWith('Overlook guard'));
    const guardNames = new Set(overlookGuards.map(box => THREE.PropertyBinding.sanitizeNodeName(box.name)));
    model.traverse(node => {
      if (replacedParts.has(node.name) || guardNames.has(node.name)) node.visible = false;
    });
    for (const box of records) {
      if (replacedParts.has(THREE.PropertyBinding.sanitizeNodeName(box.name))) continue;
      const bounds = [box.minX,box.maxX,box.minZ,box.maxZ,box.minY,box.maxY];
      const proxy = geometry.mesh(bounds);
      geometry.register(boxColliders, box);
      geometry.register(cameraColliders, proxy);
      if (box.travelX || box.stopsY) {
        const node = model.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(box.name));
        if (!node) throw new Error('Missing animated facility part: ' + box.name);
        moving.push({ box, node, proxy, original: { box: {...box}, center: proxy.position.clone(), position: node.position.clone() } });
      }
    }
    door = moving.filter(part => part.box.travelX);
    lift = moving.find(part => part.box.stopsY);
    if (door.length !== 2 || !lift) throw new Error('Facility door or lift is incomplete');
    action('master-door', consolePosition, () => opening ? 'Access granted' : '[T] Open access door', () => {
      if (opening) return false;
      opening = true;
      objective(route[0][1]);
    });
    liftControl = action('master-lift-ride', new THREE.Vector3(57,-7.3,-82), () => {
      if (targetY !== liftY) return 'Cargo lift in motion';
      return ['[T] Ride to security checkpoint', '[T] Ride to gardens', '[T] Return to cargo'][stops.indexOf(liftY)];
    }, () => {
      if (targetY !== liftY) return false;
      targetY = stops[(stops.indexOf(liftY) + 1) % stops.length];
      industry.setLiftMoving(true);
    });
    for (const y of stops) {
      action('master-lift-call-' + y, new THREE.Vector3(52,y+.7,-82), () => '[T] Call cargo lift', () => {
        if (targetY !== liftY || y === liftY) return false;
        targetY = y;
        industry.setLiftMoving(true);
      });
    }
    const marker = geometry.glow(0xffb95c);
    for (const [[x,y,z]] of route) {
      geometry.mark([x-.35,x+.35,z-.35,z+.35,y+.008,y+.014], marker);
    }
    for (const [x,y,z,power,range,color] of [
      [0,3.6,0,65,13,0xffc78d], [4,3.5,-12,47,12,0xffc78d],
      [14,10,-35,560,45,0xc3e6ff], [22,-4.4,-14,50,13,0xffbd7b],
      [53,0,-19,380,34,0xffbc87], [56,1,-60,300,37,0xa2d9ff],
      [56,10,-82,170,23,0x9cd9ff], [30,16,-86,380,35,0xc4ffad],
      [-4,13,-92,320,31,0xc0e8ff], [4,17,-129,400,32,0xffc791],
    ]) geometry.light(x,y,z,power,range,color);
    geometry.finish();
    root.add(geometry.group);
    detail = buildOpeningDetail(overlookGuards);
    root.add(detail.group);
    industry = buildIndustryDetail(lift);
    root.add(industry.group);
  }

  return {
    id: 'facility-master', name: 'Full Facility Review',
    spawnPosition, spawnYaw: Math.PI, baseFloorY: -30, floorSurface: 'metal',
    get overrideLocomotion() { return !ready; },
    mount(ui) {
      const mountEpoch = ++epoch;
      hud = ui;
      root = new THREE.Group();
      root.name = 'Full Facility Review';
      scene.add(root);
      geometry = createSectorGeometry('Facility lighting and route markers');
      reset();
      objective('Loading full facility');
      setAtmosphere({
        background: 0x8ca6bd, fogColor: 0x8ca6bd, fogNear: 50, fogFar: 220,
        lightPos: [32,42,-162], lightTarget: [26,0,-170], shadowExtent: 38, shadowFar: 100,
        hemiSky: 0xdceafb, hemiGround: 0x73716b, hemiIntensity: 1.4,
      });
      void (async () => {
        try {
          const response = await fetch(assetPath + 'collision_boxes.json?v=1');
          if (!response.ok) throw new Error('Facility collisions could not be loaded');
          const records = await response.json();
          if (mountEpoch !== epoch) return;
          const { scene: model } = await loadGLTF(assetPath, 'facility_master.glb?v=1');
          if (mountEpoch !== epoch) {
            disposeObjectTree(model);
            return;
          }
          root.add(model);
          build(model, records);
          ready = true;
          reset();
        } catch (error) {
          if (mountEpoch !== epoch) return;
          geometry.dispose();
          detail?.dispose();
          industry?.dispose();
          disposeObjectTree(root);
          root.clear();
          objective('Facility failed to load. Leave and reopen the review.');
          console.error(error);
        }
      })();
    },
    reset,
    updateCamera(camera, controls, rave, dt) {
      return clearance.follow(camera, controls, rave, dt);
    },
    clearShowcaseCamera(camera, controls, rave) { clearance.menu(camera, controls, rave); },
    update(dt, elapsed, rave, ui) {
      player = rave;
      if (!ready || !rave || ui.isMainMenuOpen()) return;
      const feet = rave.position;
      if (feet.y < -19) {
        reset();
        recover();
        return;
      }
      if (opening && doorTime < 1) {
        doorTime = Math.min(1, doorTime + dt/.9);
        const t = doorTime * doorTime * (3 - 2*doorTime);
        for (const leaf of door) move(leaf, 'x', leaf.box.travelX*t);
      }
      if (liftY !== targetY) {
        const delta = Math.sign(targetY-liftY) * Math.min(Math.abs(targetY-liftY), dt*2.4);
        const { minX,maxX,minZ,maxZ } = lift.box;
        if (feet.x > minX && feet.x < maxX && feet.z > minZ && feet.z < maxZ && Math.abs(feet.y-liftY) < .12) {
          feet.y += delta;
        }
        liftY += delta;
        if (Math.abs(liftY-targetY) < .0001) {
          liftY = targetY;
          industry.setLiftMoving(false);
          playUiCue();
        }
        move(lift, 'y', liftY-stops[0]);
        liftControl.position.y = liftY+.7;
      }
      if (!opening || next >= route.length) return;
      const [[x,y,z]] = route[next];
      if (Math.hypot(feet.x-x,feet.z-z) < 2.3 && Math.abs(feet.y-y) < .65) {
        if (next === route.length-1) {
          objective(route[next][1]);
          playUiCue();
        } else objective(route[next+1][1]);
        next++;
      }
    },
    unmount() {
      epoch++;
      ready = false;
      geometry.dispose();
      detail?.dispose();
      industry?.dispose();
      disposeObjectTree(root);
      root.removeFromParent();
      resetAtmosphere();
      hud.setInteractPrompt(null);
      objective('');
      door = [];
      lift = liftControl = clearance = player = hud = geometry = detail = industry = root = null;
    },
  };
}
