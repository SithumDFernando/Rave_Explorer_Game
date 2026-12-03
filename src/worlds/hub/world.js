import { getTotalTokens } from '../../minigames/progress.js';
import { getSelectedGameIds, getAllMinigames } from '../../minigames/registry.js';
import * as THREE from 'three';
import { scene } from '../../scene.js';
import { buildAtriumGeometry } from './geometry.js';
import { buildPortal } from './portals.js';
import { interactables } from '../worldState.js';
import { loadHubProps } from './resources.js';
import { disposeObjectTree } from '../../minigames/resources.js';

function updateHud(ui) {
  if (!ui) return;
  const total = getTotalTokens(getSelectedGameIds());
  ui.setStats({
    carriedLabel: '',
    coresLabel: 'Tokens:',
    cores: `${total} / 6`,
    objective: 'Explore the portals or visit the directory.',
  });
}

export function createHubWorld(manager) {
  const world = {
    manager,
    group: null,
    mounted: false,
    mountEpoch: 0,
    uiRef: null,
    animatedNodes: [],
    disposableTextures: [],
  };

  return {
    id: 'hub',
    name: 'Central Hub',
    spawnPosition: new THREE.Vector3(0, 0, 4.5),
    spawnYaw: Math.PI,
    resetButtonLabel: 'Center Spawn',

    mount(ui) {
      // Isolate textured prop shadow uniforms so the shared depth pass cannot
      // upload a disposed Hub map again after a world switch.
      world.propDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      world.uiRef = ui;
      world.mounted = true;
      const epoch = ++world.mountEpoch;

      world.group = new THREE.Group();
      scene.add(world.group);

      buildAtriumGeometry(world);

      for (const game of getAllMinigames()) {
        buildPortal(world, game);
      }

      // Kiosk interactable at center
      interactables.push({
        id: 'hub-kiosk',
        position: new THREE.Vector3(0, 0.9, 0.6),
        radius: 2.3,
        getLabel: () => '[T] Hub Directory & Progress Kiosk',
        onInteract: () => {
          world.manager.openKioskModal();
        },
      });

      // Ambient hub lighting
      const hubLight = new THREE.PointLight(0x38bdf8, 6, 22);
      hubLight.position.set(0, 6.0, 0);
      world.group.add(hubLight);

      loadHubProps(world, epoch);
      updateHud(ui);
    },

    unmount() {
      world.mounted = false;
      world.mountEpoch++;
      world.animatedNodes.length = 0;
      for (const tex of world.disposableTextures) {
        tex.dispose();
      }
      world.disposableTextures.length = 0;

      if (world.group) {
        world.propDepth.dispose();
        world.propDepth = null;
        // The Hub owns its loaded bot, including the GPU bone textures.
        const skeletons = new Set();
        world.group.traverse(node => {
          if (node.isSkinnedMesh) skeletons.add(node.skeleton);
        });
        for (const skeleton of skeletons) skeleton.dispose();
        disposeObjectTree(world.group);
        scene.remove(world.group);
        world.group = null;
      }
    },

    reset(ui) {
      updateHud(ui || world.uiRef);
    },

    update(dt, elapsed) {
      for (const node of world.animatedNodes) {
        if (node.type === 'spin') {
          node.mesh.rotation.z += dt * node.speed;
          node.mesh.position.y = node.baseY + Math.sin(elapsed * 1.8) * 0.08;
        } else if (node.type === 'bob') {
          node.mesh.rotation.y += dt * node.speed;
          node.mesh.position.y = node.baseY + Math.sin(elapsed * 2.4) * 0.1;
        }
      }
    },
  };
}
