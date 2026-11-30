import { loadModel, groundAndShadows, registerPropCollider } from './resources.js';
import { ASSET_KITS } from '../assetPaths.js';
import { cameraColliders } from '../worldState.js';
import * as THREE from 'three';

export async function loadExternalAssets(world, epoch) {
  const tasks = [];

  // 1. Kenney Modular Room & Corridor
  const addKenney = (file, pos, rotY = 0, addCamCol = true) =>
    loadModel(ASSET_KITS.SCIFI_ARCH, file).then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      const m = gltf.scene;
      m.position.copy(pos);
      m.rotation.y = rotY;
      m.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
          if (addCamCol) cameraColliders.push(c);
        }
      });
      world.group.add(m);
    });

  tasks.push(addKenney('room_large.glb', new THREE.Vector3(0, 0, 0)));
  tasks.push(addKenney('corridor.glb', new THREE.Vector3(0, 0, -12)));
  tasks.push(addKenney('corridor.glb', new THREE.Vector3(0, 0, -16)));
  tasks.push(addKenney('corridor.glb', new THREE.Vector3(0, 0, -20)));
  tasks.push(addKenney('corridor_end.glb', new THREE.Vector3(0, 0, -24), Math.PI));

  // Cap unused room doorways with MegaKit blocked door frames
  const addBlockedDoor = (pos, rotY) =>
    loadModel(ASSET_KITS.SCIFI_ARCH, 'door_frame_square_blocked.gltf').then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      const m = gltf.scene;
      m.position.copy(pos);
      m.rotation.y = rotY;
      groundAndShadows(m, 0.85);
      world.group.add(m);
    });

  tasks.push(addBlockedDoor(new THREE.Vector3(0, 0, 9.85), 0));
  tasks.push(addBlockedDoor(new THREE.Vector3(-9.85, 0, 0), Math.PI / 2));
  tasks.push(addBlockedDoor(new THREE.Vector3(9.85, 0, 0), -Math.PI / 2));

  // 2. Mechanical Door at (0, 0, -10.0)
  tasks.push(
    Promise.all([
      loadModel(ASSET_KITS.SCIFI_ARCH, 'door_frame_square.gltf'),
      loadModel(ASSET_KITS.SCIFI_ARCH, 'door_metal.gltf'),
      loadModel(ASSET_KITS.SCIFI_ARCH, 'door_metal.gltf'),
    ]).then(([frameGltf, leafLGltf, leafRGltf]) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      const frame = frameGltf.scene;
      frame.position.set(0, 0, -10.0);
      groundAndShadows(frame, 0.85);
      world.group.add(frame);

      world.doorLeafL = leafLGltf.scene;
      world.doorLeafL.position.set(0, 0, -10.0);
      groundAndShadows(world.doorLeafL, 0.85);
      world.group.add(world.doorLeafL);

      world.doorLeafR = leafRGltf.scene;
      world.doorLeafR.position.set(0, 0, -10.0);
      world.doorLeafR.rotation.y = Math.PI;
      groundAndShadows(world.doorLeafR, 0.85);
      world.group.add(world.doorLeafR);

      // Status indicator bar & light above door
      world.doorStatusMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 1.5,
      });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.35), world.doorStatusMat);
      bar.position.set(0, 3.65, -10.0);
      world.group.add(bar);

      world.doorLight = new THREE.PointLight(0xf59e0b, 6, 7);
      world.doorLight.position.set(0, 3.2, -9.2);
      world.group.add(world.doorLight);
    })
  );

  // 3. Interactive Computer Terminal (MegaKit prop_computer)
  tasks.push(
    loadModel(ASSET_KITS.SCIFI_PROPS, 'prop_computer.gltf').then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      const comp = gltf.scene;
      comp.position.set(-5.2, 0, -4.5);
      comp.rotation.y = Math.PI * 0.25;
      groundAndShadows(comp, 0.95);
      world.group.add(comp);
      registerPropCollider(comp, 0.05);

      const termLight = new THREE.PointLight(0x22d3ee, 4, 5);
      termLight.position.set(-4.8, 1.5, -4.1);
      world.group.add(termLight);
    })
  );

  // 4. Environmental Props (Quaternius Sci-Fi Essentials + MegaKit)
  const addQuatProp = (file, pos, rotY = 0, scale = 1.0, withCollider = true) =>
    loadModel(ASSET_KITS.SCIFI_PROPS, file).then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return gltf;
      const m = gltf.scene;
      m.position.copy(pos);
      m.rotation.y = rotY;
      groundAndShadows(m, scale);
      world.group.add(m);
      if (withCollider) registerPropCollider(m, 0.02);
      return gltf;
    });

  tasks.push(addQuatProp('prop_desk_medium.gltf', new THREE.Vector3(-6.2, 0, -2.0), Math.PI * 0.5, 0.95));
  tasks.push(addQuatProp('prop_chair.gltf', new THREE.Vector3(-5.0, 0, -2.0), -Math.PI * 0.5, 0.9));
  tasks.push(addQuatProp('prop_crate_large.gltf', new THREE.Vector3(6.8, 0, -6.5), 0.15, 0.85));
  tasks.push(addQuatProp('prop_crate.gltf', new THREE.Vector3(7.2, 0, -3.8), -0.3, 0.85));
  tasks.push(addQuatProp('prop_barrel.gltf', new THREE.Vector3(6.4, 0, 6.2), 0, 1.0));
  tasks.push(addQuatProp('prop_barrel.gltf', new THREE.Vector3(7.2, 0, 5.5), 0.7, 1.0));
  tasks.push(addQuatProp('prop_locker.gltf', new THREE.Vector3(-7.8, 0, 5.5), Math.PI * 0.5, 0.9));
  tasks.push(addQuatProp('prop_shelves_wide_short.gltf', new THREE.Vector3(-7.6, 0, 1.5), Math.PI * 0.5, 0.9));

  // Animated Chest
  tasks.push(
    addQuatProp('prop_chest.gltf', new THREE.Vector3(0, 0, -20.8), 0, 0.9, true).then((gltf) => {
      if (!world.mounted || !gltf) return;
      const mx = new THREE.AnimationMixer(gltf.scene);
      world.mixers.push(mx);
      for (const clip of gltf.animations) {
        world.chestActions[clip.name] = mx.clipAction(clip);
      }
      if (world.chestActions['Idle_Closed']) world.chestActions['Idle_Closed'].play();
    })
  );

  // MegaKit animated fan & corridor floor lights
  tasks.push(
    loadModel(ASSET_KITS.SCIFI_PROPS, 'prop_fan_small.gltf').then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      const fan = gltf.scene;
      fan.position.set(0, 3.85, -14.0);
      fan.rotation.x = Math.PI;
      fan.scale.setScalar(0.85);
      world.group.add(fan);
      const mx = new THREE.AnimationMixer(fan);
      world.mixers.push(mx);
      if (gltf.animations[0]) mx.clipAction(gltf.animations[0]).play();
    })
  );

  for (const zPos of [-12.5, -16.5, -20.5]) {
    tasks.push(
      loadModel(ASSET_KITS.SCIFI_PROPS, 'prop_light_floor.gltf').then((gltf) => {
        if (!world.mounted || epoch !== world.mountEpoch) return;
        const l = gltf.scene;
        l.position.set(-1.35, 0, zPos);
        l.rotation.y = Math.PI / 2;
        groundAndShadows(l, 0.65);
        world.group.add(l);
      })
    );
  }

  // 5. Friendly Robot NPC (Quaternius enemy_quadshell re-themed friendly cyan)
  tasks.push(
    loadModel(ASSET_KITS.ROBOTS, 'enemy_quadshell.gltf').then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      world.quadNpc = gltf.scene;
      world.quadNpc.position.set(4.2, 0, -2.5);
      world.quadNpc.rotation.y = -Math.PI * 0.25;
      groundAndShadows(world.quadNpc, 0.9);
      world.quadNpc.traverse((c) => {
        if (c.isMesh && c.material) {
          c.material = c.material.clone();
          c.material.emissive = new THREE.Color(0x0891b2);
          c.material.emissiveIntensity = 0.45;
        }
      });
      world.group.add(world.quadNpc);
      registerPropCollider(world.quadNpc, 0.05);

      const mx = new THREE.AnimationMixer(world.quadNpc);
      world.mixers.push(mx);
      world.quadActions = {};
      for (const clip of gltf.animations) {
        world.quadActions[clip.name] = mx.clipAction(clip);
      }
      if (world.quadActions['Idle']) {
        world.quadActive = world.quadActions['Idle'];
        world.quadActive.play();
      }
    })
  );

  // 6. Animated Patrolling Drone (Quaternius enemy_eyedrone)
  tasks.push(
    loadModel(ASSET_KITS.ROBOTS, 'enemy_eyedrone.gltf').then((gltf) => {
      if (!world.mounted || epoch !== world.mountEpoch) return;
      world.eyeDrone = gltf.scene;
      world.eyeDrone.position.copy(world.droneWaypoints[0]);
      world.eyeDrone.scale.setScalar(0.85);
      world.eyeDrone.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      world.group.add(world.eyeDrone);

      world.droneSpotLight = new THREE.SpotLight(0xef4444, 12, 8, Math.PI * 0.22, 0.5);
      world.droneSpotLight.position.set(0, 0, 0.2);
      const target = new THREE.Object3D();
      target.position.set(0, -2.0, 1.2);
      world.eyeDrone.add(target);
      world.droneSpotLight.target = target;
      world.eyeDrone.add(world.droneSpotLight);

      const mx = new THREE.AnimationMixer(world.eyeDrone);
      world.mixers.push(mx);
      const idleClip = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
      if (idleClip) mx.clipAction(idleClip).play();
    })
  );

  await Promise.allSettled(tasks);
}
