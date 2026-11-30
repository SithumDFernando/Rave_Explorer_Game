# Rave Explorer — 3D Rendering, Performance & Responsiveness Guidelines

This document establishes technical standards for eliminating 3D rendering artifacts, optimizing WebGL performance, maintaining memory hygiene, and guaranteeing cross-device responsiveness in Three.js and the DOM HUD.

---

## 1. 3D Rendering Error Elimination

Visual glitches ruin immersion. All world builders, lighting designers, and model integrators must adhere to the following prevention rules:

### A. Preventing Z-Fighting (Depth Buffer Flickering)
- **Camera Clip Range**: Keep the ratio between `camera.far` and `camera.near` tight.
  - Recommended defaults: `camera.near = 0.1`, `camera.far = 250.0`.
  - Never set `camera.near` to excessively small numbers like `0.0001` (destroys 24-bit depth precision).
- **Coplanar Surfaces**: Never place two parallel geometric planes at the exact same spatial coordinate.
  - Offset overlaid decals, carpets, or markings by at least `0.005`–`0.01` units along the normal axis.
  - Use Three.js material polygon offset when coplanar placement cannot be avoided:
    ```javascript
    material.polygonOffset = true;
    material.polygonOffsetFactor = -1.0;
    material.polygonOffsetUnits = -4.0;
    ```

### B. Shadow Acne & Peter-Panning Mitigation
- Shadow acne (stripes on lit surfaces) and Peter-Panning (shadows detaching from feet) must be balanced using directional light shadow biases:
  ```javascript
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.bias = -0.0004;
  dirLight.shadow.normalBias = 0.02; // Prevents self-shadow acne on curved mecha armor
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 120;
  ```
- Adjust shadow camera bounds (`left`, `right`, `top`, `bottom`) snugly around the playable area rather than using oversized frustums that waste shadow map resolution.

### C. Transparency & Alpha Sorting Glitches
- Three.js sorts transparent objects by bounding center distance to camera. This can cause transparent objects (shields, laser grids, particles, glass) to render in front of each other erratically.
- **Rules for transparent materials**:
  - If a texture has binary alpha (cutout foliage, wire mesh), set `alphaTest: 0.5` and keep `transparent: false`, `depthWrite: true`.
  - For additive energy VFX (shield, thrusters, shockwaves), use `blending: THREE.AdditiveBlending` with `depthWrite: false`.
  - For layered alpha surfaces, assign explicit `mesh.renderOrder` integers (e.g., world glass = 1, shield = 10, screen particles = 20).

### D. Normal Orientation & Backface Culling
- Ensure all 3D mesh faces have consistent CCW winding orders and outward-facing normals.
- Avoid setting `material.side = THREE.DoubleSide` indiscriminately. Double-sided materials double rasterizer fragment evaluations and mask modeling flaws. Reserve `DoubleSide` strictly for flat foliage or open ribbons.

### E. Frustum Culling & Dynamic Meshes
- If a mesh moves or deforms via custom vertex updates, compute its bounding sphere:
  ```javascript
  geometry.computeBoundingSphere();
  ```
- If an animated character or prop mysteriously pops in/out of existence at screen edges, check that its bounding box/sphere encloses all animation extents, or set `mesh.frustumCulled = false` only where necessary.

---

## 2. Cross-Device Responsiveness & UI/UX Standards

The game must run flawlessly across ultra-wide desktop monitors, standard 16:9 displays, square viewports, and mobile/tablet touch screens.

### A. Three.js Viewport & Aspect Ratio Adaptation
- The window resize listener must update camera projection and renderer viewport dynamically:
  ```javascript
  function onWindowResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0)); // Cap DPR at 2.0 to protect mobile GPUs
  }
  window.addEventListener('resize', onWindowResize);
  ```

### B. Responsive Cyberpunk HUD (`src/style.css` & `src/ui.js`)
- **Fluid Units**: Use `clamp()`, `rem`, and viewport units (`vh`, `vw`) for UI panels, score counters, and dialogs.
- **Safe Area Insets**: Respect mobile notches and screen edges using:
  ```css
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right));
  ```
- **Touch & Keyboard Parity**:
  - All desktop key actions (`WASD`, `Space`, `Shift`, `F`, `G`, `Q`, `B`) must have corresponding touch controls or virtual joystick on mobile devices.
  - Show contextual on-screen button prompts with matching key glyphs (`[F] Attack`, `[G] Grab`, `[Space] Jump`).

### C. Pointer Lock & Camera Ergonomics
- For first-person mini-games (e.g., Deadeye) or free-aim modes:
  - Provide an obvious pause overlay or crosshair reticle.
  - Automatically release pointer lock on exit or pause.
  - Always restore OrbitControls or standard third-person follow camera smoothly on return to Hub.

---

## 3. WebGL Performance & Memory Hygiene (Zero Leaks)

Target: Stable **60 FPS** on mid-range hardware and laptops with integrated graphics.

### A. Draw Call Budgets & Mesh Instancing
- Aim for under **150 draw calls** per scene.
- For repeated props (crates, pillars, trees, collectibles, floating rings), use `THREE.InstancedMesh` rather than creating dozens of separate `THREE.Mesh` objects:
  ```javascript
  const instancedMesh = new THREE.InstancedMesh(sharedGeometry, sharedMaterial, count);
  ```
- Combine static environment meshes where practical to reduce scene graph overhead.

### B. Resource Disposal Contract
- When transitioning between worlds or exiting a mini-game, Three.js does NOT automatically garbage collect GPU buffers.
- To prevent WebGL context loss and memory buildup, all dynamic or unmounted entities must call:
  ```javascript
  if (mesh.geometry) mesh.geometry.dispose();
  if (mesh.material) {
    if (Array.isArray(mesh.material)) {
      mesh.material.forEach(m => m.dispose());
    } else {
      mesh.material.dispose();
    }
  }
  ```
- Clear all active `requestAnimationFrame` IDs, `setInterval` timers, and document event listeners upon `dispose()`.
