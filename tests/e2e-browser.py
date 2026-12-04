"""End-to-end headless browser verification suite for Rave Explorer."""

import http.server
import base64
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
import websocket

ROOT = pathlib.Path(__file__).resolve().parent.parent


def find_browser_exe():
    candidates = [
        os.environ.get('CHROME_BIN'),
        shutil.which('chrome'),
        shutil.which('google-chrome'),
        shutil.which('chromium'),
        shutil.which('msedge'),
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
    ]
    for c in candidates:
        if c and pathlib.Path(c).exists():
            return c
    raise FileNotFoundError('Could not locate Chrome or Edge executable for headless E2E tests.')


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


class QuietServer(http.server.ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        _, exc, _ = sys.exc_info()
        if isinstance(exc, (ConnectionResetError, BrokenPipeError)):
            return
        super().handle_error(request, client_address)


def check_asset_viewer(call, ev, url):
    call('Emulation.setDeviceMetricsOverride', {
        'width': 1100, 'height': 740, 'deviceScaleFactor': 1, 'mobile': False,
    })
    call('Page.navigate', {'url': url + '/asset-viewer.html'})
    for _ in range(100):
        status = ev("document.querySelector('#status')?.textContent") or ''
        if 'collision boxes' in status or 'Could not load' in status:
            break
        time.sleep(.2)
    assert '13 collision boxes' in status, status
    assert ev("document.querySelector('#asset').value") == 'HR01'
    assert ev("!document.querySelector('#colliders').disabled && Boolean(document.querySelector('canvas'))")
    ev("document.querySelector('#view').value = 'back'; "
       "document.querySelector('#view').dispatchEvent(new Event('change')); "
       "document.querySelector('#colliders').click()")
    assert ev("document.querySelector('#colliders').checked")
    call('Emulation.setDeviceMetricsOverride', {
        'width': 390, 'height': 700, 'deviceScaleFactor': 3, 'mobile': True,
    })
    time.sleep(.4)
    assert ev("document.documentElement.scrollWidth === window.innerWidth")
    assert ev("document.querySelector('canvas').width <= document.querySelector('#viewport').clientWidth * 2")
    call('Emulation.setDeviceMetricsOverride', {
        'width': 1100, 'height': 740, 'deviceScaleFactor': 1, 'mobile': False,
    })
    ev("document.querySelector('#colliders').click(); "
       "document.querySelector('#view').value = 'angle'; "
       "document.querySelector('#reset-view').click()")
    if folder := os.environ.get('RAVE_QA_SCREENSHOTS'):
        path = pathlib.Path(folder) / 'facility-asset-viewer.png'
        path.write_bytes(base64.b64decode(call('Page.captureScreenshot')['data']))
    call('Emulation.clearDeviceMetricsOverride')
    print('Facility asset viewer passed GLB, controls and mobile viewport checks')


def check_facility_master(call, ev, url):
    call('Page.navigate', {'url': url + '/?world=facility-master'})
    for _ in range(100):
        if ev("document.querySelector('#objective')?.textContent.includes('Use the access console')"):
            break
        time.sleep(.2)
    if folder := os.environ.get('RAVE_QA_SCREENSHOTS'):
        call('Emulation.setDeviceMetricsOverride', {
            'width': 1120, 'height': 720, 'deviceScaleFactor': 1, 'mobile': False,
        })
        for name, feet, eye in [
            ('activation', [1.1, 0, .3], [-4.2, 1.48, 1.3]),
            ('atrium', [11.4, 0, -26.4], [10.3, 1.35, -20.75]),
            ('court', [12.4, -8, -37.6], [9.1, -7.55, -30.9]),
            ('industry', [47, -8, -23.6], [40.8, -6.65, -19.2]),
            ('transit', [56, -8, -52], [54.9, -6.58, -44.3]),
            ('lift', [57, -8, -81.5], [61,-6.2,-75.45]),
        ]:
            ev(f"""(async () => {{
              const {{ camera, controls }} = await import('/src/scene.js');
              const {{ resetPlayer, getRave }} = await import('/src/player.js');
              const {{ ui }} = await import('/src/ui.js');
              ui.closeMainMenu();
              const point = getRave().position.clone().set(...{feet});
              resetPlayer(point, Math.PI);
              controls.target.copy(point).y += .8;
              camera.position.set(...{eye});
              camera.lookAt(controls.target);
              await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            }})()""")
            path = pathlib.Path(folder) / f'facility-detail-{name}.png'
            path.write_bytes(base64.b64decode(call('Page.captureScreenshot')['data']))
        ev("import('/src/game/worldSwitch.js').then(({resetGame}) => resetGame())")
    call('Emulation.setDeviceMetricsOverride', {
        'width': 390, 'height': 844, 'deviceScaleFactor': 2, 'mobile': True,
    })
    ev('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    state = ev("""(async () => {
      const { camera, scene, controls } = await import('/src/scene.js');
      const { ui } = await import('/src/ui.js');
      const { getRave, updatePlayer } = await import('/src/player.js');
      const { switchWorld, resetGame } = await import('/src/game/worldSwitch.js');
      const { activeWorld, boxColliders, cameraColliders, interactables } = await import('/src/worlds/worldState.js');
      const { route } = await import('/src/worlds/facilityMaster/route.js');
      const rave = getRave();
      const world = activeWorld.instance;
      if (!rave || world?.id !== 'facility-master' || world.overrideLocomotion) return 'not loaded';
      const feet = rave.position;
      if (Math.abs(camera.aspect - innerWidth/innerHeight) > .001) throw new Error('Camera projection did not resize');
      const tick = forward => {
        updatePlayer(1/60, 0, {forward, strafe:0, sprinting:false}, camera, world);
        world.update(1/60, 0, rave, ui);
      };
      const walk = (x,z) => {
        for (let i=0; i<1800; i++) {
          const dx=x-feet.x, dz=z-feet.z;
          if (Math.hypot(dx,dz)<.09) return;
          camera.position.set(feet.x, feet.y+2, feet.z);
          camera.lookAt(feet.x+dx,feet.y+2,feet.z+dz);
          tick(1);
        }
        throw new Error('Walk stopped at '+feet.toArray()+' going to '+[x,z]);
      };
      const settle = n => { for (let i=0; i<n; i++) tick(0); };
      const use = id => interactables.find(item => item.id===id).onInteract();
      ui.closeMainMenu();
      controls.target.set(0,.8,1);
      camera.position.set(-10,1.7,1);
      world.updateCamera(camera, controls, rave, 1/60);
      if (camera.position.x <= -5.75) throw new Error('Camera crossed the chamber wall');
      walk(-3,1);
      walk(-3,-3.25);
      use('master-door');
      settle(62);
      if (boxColliders.find(box => box.travelX>0).minX<1.59) throw new Error('Door collider did not move');
      walk(0,-3.25);
      for (const [[x,y,z],label] of route) {
        if (label.startsWith('Leave the lift')) {
          walk(57,-82);
          const deck = scene.getObjectByName('Cargo_lift_platform');
          const trim = deck?.getObjectByName('Cargo lift surface details');
          if (!trim) throw new Error('Lift trim is not mounted to the platform');
          use('master-lift-ride');
          settle(60);
          if (feet.y <= -7 || feet.y >= -3 || Math.abs(feet.y-deck.position.y-.125)>.06) {
            throw new Error('Rave did not stay with the moving lift: '+feet.toArray());
          }
          settle(242);
          if (Math.abs(feet.y)>0.04) throw new Error('Checkpoint: '+feet.toArray());
          walk(51.8,-82);
          walk(57,-82);
          use('master-lift-ride');
          settle(242);
          if (Math.abs(feet.y-8)>0.04) throw new Error('Upper lift: '+feet.toArray());
          use('master-lift-ride');
          settle(420);
          if (Math.abs(feet.y+8)>0.04) throw new Error('Lift return: '+feet.toArray());
          use('master-lift-ride');
          settle(242);
          use('master-lift-ride');
          settle(242);
        }
        walk(x,z);
        settle(10);
        if (Math.abs(feet.y-y)>.35) throw new Error(label+': '+feet.toArray());
        if (label.startsWith('Follow the factory')) {
          walk(42,-5);
          walk(60,-5);
          walk(60,-20);
          walk(51,-20);
          if (Math.abs(feet.y+4)>.04) throw new Error('Catwalk: '+feet.toArray());
          walk(60,-20);
          walk(60,-5);
          walk(42,-5);
          walk(42,-13);
        }
      }
      if (document.querySelector('#objective').textContent!=='Overlook reached') throw new Error('Route objective did not finish');
      const counts = [boxColliders.length,cameraColliders.length,interactables.length];
      const detail = scene.getObjectByName('S01–S02 architectural detail');
      const industry = scene.getObjectByName('S03–S04 industry and transit detail');
      const oldGuard = scene.getObjectByName('Overlook_guard');
      if (!detail?.children.length || !industry?.children.length || oldGuard?.visible !== false ||
          counts[0] <= 441 || counts[1] !== counts[0] || counts[2] !== 5) {
        throw new Error('Unexpected detailed slice registrations: '+counts);
      }
      resetGame();
      if (feet.toArray().join()!=='0,0,1' || boxColliders.find(box=>box.travelX>0).minX!==0) throw new Error('Reset did not restore entry');
      switchWorld('hub');
      if (scene.getObjectByName('Full Facility Review') || detail.parent || industry.parent || interactables.some(item=>item.id.startsWith('master-')) ||
          boxColliders.some(box=>box.travelX || box.stopsY)) throw new Error('Facility state leaked into Hub');
      switchWorld('facility-master');
      switchWorld('hub');
      await new Promise(resolve=>setTimeout(resolve,350));
      if (scene.getObjectByName('Full Facility Review')) throw new Error('Late load remounted the facility');
      return 'Full facility traversal, door, lift, reset and exit passed';
    })()""")
    assert state and state.endswith('passed'), state
    print(state, flush=True)


def main():
    browser = find_browser_exe()
    hardware = os.environ.get('RAVE_QA_HARDWARE') == '1'
    srv = QuietServer(('127.0.0.1', 0), QuietHandler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{srv.server_port}'

    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
        proc = subprocess.Popen(
            [
                browser,
                '--headless=new',
                '--disable-extensions',
                '--window-size=640,480',
                '--no-first-run',
                *(['--enable-gpu'] if hardware else ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']),
                '--remote-debugging-port=0',
                f'--user-data-dir={tmp}',
                'about:blank',
            ],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            port_file = pathlib.Path(tmp) / 'DevToolsActivePort'
            for _ in range(120):
                if port_file.exists():
                    break
                time.sleep(0.1)
            assert port_file.exists(), 'Headless browser did not expose DevToolsActivePort'
            port = port_file.read_text().splitlines()[0]
            tab = json.load(urllib.request.urlopen(f'http://127.0.0.1:{port}/json/list'))[0]
            ws = websocket.create_connection(tab['webSocketDebuggerUrl'], suppress_origin=True, timeout=65)
            errors = []
            shader_errors = []
            msg_id = 0

            def call(method, params=None, on_event=None):
                nonlocal msg_id
                msg_id += 1
                curr_id = msg_id
                ws.send(json.dumps({'id': curr_id, 'method': method, 'params': params or {}}))
                while True:
                    r = json.loads(ws.recv())
                    if on_event and 'method' in r:
                        on_event(r)
                    if r.get('method') == 'Runtime.exceptionThrown':
                        details = r['params']['exceptionDetails']
                        errors.append(details.get('exception', {}).get('description') or details.get('text'))
                    if r.get('method') == 'Log.entryAdded':
                        entry = r['params']['entry']
                        if entry['level'] == 'error' and 'VALIDATE_STATUS' in entry['text']:
                            shader_errors.append(entry['text'])
                    if r.get('id') == curr_id:
                        return r.get('result', {})

            def ev(expr):
                r = call('Runtime.evaluate', {'expression': expr, 'returnByValue': True, 'awaitPromise': True})
                if 'exceptionDetails' in r:
                    raise AssertionError(f"Browser evaluation failed: {r['exceptionDetails']}")
                return r.get('result', {}).get('value')

            def heap_snapshot(name):
                folder = os.environ.get('RAVE_QA_HEAP_SNAPSHOTS')
                if not folder:
                    return
                with (pathlib.Path(folder) / f'{name}.heapsnapshot').open('w', encoding='utf-8') as output:
                    def save_chunk(event):
                        if event['method'] == 'HeapProfiler.addHeapSnapshotChunk':
                            output.write(event['params']['chunk'])
                    call('HeapProfiler.takeHeapSnapshot', on_event=save_chunk)

            call('Runtime.enable')
            call('Log.enable')
            if os.environ.get('RAVE_QA_ASSET_VIEWER') == '1':
                check_asset_viewer(call, ev, url)
                assert not errors and not shader_errors, (errors, shader_errors)
                return
            if os.environ.get('RAVE_QA_FACILITY_MASTER') == '1':
                check_facility_master(call, ev, url)
                assert not errors and not shader_errors, (errors, shader_errors)
                return
            call('Page.navigate', {'url': url})
            for _ in range(60):
                time.sleep(0.4)
                if ev("Boolean(document.querySelector('canvas'))"):
                    break

            if os.environ.get('RAVE_QA_SCREENSHOTS'):
                call('Emulation.setDeviceMetricsOverride', {
                    'width': 1280, 'height': 720, 'deviceScaleFactor': 1, 'mobile': False,
                })
                for _ in range(40):
                    if ev("!document.querySelector('#main-menu')?.classList.contains('hidden')"):
                        break
                    time.sleep(0.15)
                time.sleep(0.3)
                qa_dir = pathlib.Path(os.environ['RAVE_QA_SCREENSHOTS'])
                (qa_dir / 'main-menu-desktop.png').write_bytes(base64.b64decode(call('Page.captureScreenshot')['data']))
                ev("document.querySelector('#btn-menu-controls')?.click()")
                time.sleep(0.15)
                (qa_dir / 'controls-modal-desktop.png').write_bytes(base64.b64decode(call('Page.captureScreenshot')['data']))
                ev("document.querySelector('#btn-controls-close')?.click()")
                ev("document.querySelector('.world-card[data-world=\"arena\"]')?.click()")
                time.sleep(0.3)
                (qa_dir / 'practice-arena-desktop.png').write_bytes(base64.b64decode(call('Page.captureScreenshot')['data']))
                ev("import('/src/game/worldSwitch.js').then(({switchWorld}) => switchWorld('hub'))")
                ev("import('/src/ui.js').then(({ui}) => ui.openMainMenu({ canResume: false, activeWorldId: 'hub' }))")
                call('Emulation.setDeviceMetricsOverride', {
                    'width': 640, 'height': 480, 'deviceScaleFactor': 1, 'mobile': False,
                })

            report = ev("""(async () => {
              const p = await import('/src/player.js');
              const w = await import('/src/worlds/worldState.js');
              const { ui } = await import('/src/ui.js');
              const { minigameManager: m } = await import('/src/minigames/manager.js');
              const { camera, renderer, scene } = await import('/src/scene.js');

              const { switchWorld } = await import('/src/game/worldSwitch.js');

              for (let i = 0; i < 120 && !p.getRave(); i++) {
                await new Promise(r => setTimeout(r, 100));
              }
              if (!p.getRave()) throw new Error('Rave_Rebuilt_V1.glb failed to load');
              localStorage.clear();

              const exportsCount = Object.keys(p).length;
              const clipsCount = Object.keys(p.actions).length;
              const uiKeysCount = Object.keys(ui).length;
              if (exportsCount !== 109) throw new Error(`Expected 109 player exports, got ${exportsCount}`);
              if (clipsCount !== 68) throw new Error(`Expected 68 animation clips, got ${clipsCount}`);

              // 0. Main Menu boot, Wave preview, and World Card switching
              const mainMenu = document.querySelector('#main-menu');
              if (!mainMenu || mainMenu.classList.contains('hidden')) {
                throw new Error('Main Menu should be open on initial boot');
              }
              if (document.querySelector('#menu-token-count')?.textContent !== '0 / 6') {
                throw new Error('Main Menu token counter should initialize at 0 / 6');
              }
              document.querySelector('#btn-menu-wave').click();
              for (let i = 0; i < 10; i++) p.updatePlayer(1/60, i/60, {}, camera, w.activeWorld.instance);
              ui.setMenuRaveState(p.getAnimStateLabel());
              if (document.querySelector('#menu-rave-state')?.textContent !== 'Wave') {
                throw new Error('Main Menu Wave button did not trigger Rave Wave state');
              }

              const counts = () => [
                w.activeWorld.id,
                w.boxColliders.length,
                w.cylinderColliders.length,
                w.rampColliders.length,
                w.interactables.length,
                w.physicsCrates.length,
                w.throwableCubes.length,
              ];

              const selectWorld = (id) => {
                if (['hub', 'arena', 'outpost'].includes(id)) {
                  document.querySelector('#btn-menu').click();
                  document.querySelector(`#menu-world-cards .world-card[data-world="${id}"]`).click();
                } else {
                  ui.closeMainMenu();
                  m.onSandboxWorldSwitch();
                  switchWorld(id);
                }
              };

              // 1. Sandbox worlds & interactions
              const worldCounts = {};
              for (const id of ['arena', 'scifi', 'outpost', 'hub']) {
                selectWorld(id);
                worldCounts[id] = counts();
              }
              if (!document.querySelector('#tutorial-panel')?.classList.contains('hidden')) {
                throw new Error('Tutorial checklist should be hidden outside Practice Arena');
              }

              selectWorld('scifi');
              w.interactables.find(x => x.id === 'terminal').onInteract();
              document.querySelector('#btn-terminal-door').click();
              const scifiDoorOpen = w.activeWorld.instance.isDoorOpen();
              ui.closeTerminalModal();

              selectWorld('outpost');
              const camp = w.interactables.find(x => x.id === 'campfire');
              camp.onInteract();
              const campAfterOff = camp.getLabel();
              camp.onInteract();

              // 2. Locomotion, combat, carrying & slingshot throw
              selectWorld('arena');
              const reset = () => p.resetPlayer(w.activeWorld.instance.spawnPosition);
              const step = (n, input = {}) => {
                for (let i = 0; i < n; i++) p.updatePlayer(1/60, i/60, input, camera, w.activeWorld.instance);
              };

              reset(); p.triggerWave(); step(10);
              if (p.getAnimStateLabel() !== 'Wave') throw new Error('Wave animation did not activate');
              reset(); p.triggerVictory(); step(10);
              if (p.getAnimStateLabel() !== 'Victory') throw new Error('Victory animation did not activate');
              reset(); p.triggerDash(); step(6);
              w.activeWorld.instance.update(1/60, 0, p.getRave(), ui, p.triggerVictory);
              if (!p.isDashing) throw new Error('Dash did not activate');
              reset(); p.triggerDodgeRoll(); step(6);
              if (!p.isDodging) throw new Error('DodgeRoll did not activate');
              reset(); p.triggerSpinKick(); step(6);
              if (!p.isSpinKicking) throw new Error('SpinKick did not activate');
              reset(); p.triggerPunch(); step(5);
              if (!p.isPunching || p.comboStep !== 1) throw new Error('Punch combo did not start');
              reset(); p.setGuard(true); step(10);
              if (!p.isGuarding || !p.energyShield?.visible) throw new Error('Guard shield did not activate');
              p.setGuard(false);

              reset();
              step(15, { forward: 1, strafe: 0, sprinting: true });
              p.triggerJump(); step(6);
              p.triggerJump(); step(4);
              w.activeWorld.instance.update(1/60, 0, p.getRave(), ui, p.triggerVictory);
              if (p.jumpsUsed !== 2) throw new Error('Double jump did not trigger');
              p.triggerGroundSlam(); step(35);
              if (!p.isGrounded) throw new Error('Ground slam did not land');

              reset();
              const obj = w.throwableCubes[0];
              p.getRave().position.copy(obj.position);
              p.triggerInteractOrThrow();
              if (p.heldObject !== obj) throw new Error('Failed to pick up throwable cube');
              p.startSlingshotAim();
              p.updateSlingshotDrag(35, 94, camera);
              p.adjustAimPitch(0.2);
              p.updateTrajectoryArc(0);
              if (!p.isSlingshotAiming || p.throwPower <= 0.2) throw new Error('Slingshot aim failed');
              p.releaseSlingshotThrow();
              p.updateDynamicObjects(1/60, w.activeWorld.instance);
              if (p.heldObject !== null || obj.userData.vel.lengthSq() < 1) {
                throw new Error('Slingshot throw failed to impart velocity');
              }
              // Verify Practice Arena Tutorial checklist progresses as skills are performed
              w.activeWorld.instance.update(1/60, 0, p.getRave(), ui, p.triggerVictory);
              const tutDone = document.querySelectorAll('#tutorial-list .tutorial-step.done').length;
              if (document.querySelector('#tutorial-panel')?.classList.contains('hidden') || tutDone < 4) {
                throw new Error(`Practice Arena tutorial checklist did not track skills: done=${tutDone}`);
              }

              // 3. Skybound E2E completion & Controls modal pause/resume
              selectWorld('hub');
              const btnControls = document.getElementById('btn-controls');
              const controlsModal = document.getElementById('controls-modal');
              if (!btnControls || !controlsModal || !controlsModal.classList.contains('hidden')) {
                throw new Error('Controls button missing or controls modal not initially hidden');
              }
              btnControls.click();
              if (controlsModal.classList.contains('hidden') || !m.modalOpen) {
                throw new Error('Controls modal failed to open in Hub');
              }
              document.getElementById('btn-controls-close').click();
              if (!controlsModal.classList.contains('hidden') || m.modalOpen) {
                throw new Error('Controls modal failed to close in Hub');
              }

              m.enterMinigame('skybound');
              btnControls.click();
              if (controlsModal.classList.contains('hidden') || m.state !== 'PAUSED' || !m.pausedByControls) {
                throw new Error(`Opening controls in minigame should pause it: state=${m.state}, pausedByControls=${m.pausedByControls}`);
              }
              if (document.getElementById('controls-minigame-section').classList.contains('hidden')) {
                throw new Error('Minigame controls section should be visible inside minigame');
              }
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true }));
              if (!controlsModal.classList.contains('hidden') || m.state !== 'PLAYING' || m.pausedByControls) {
                throw new Error(`Closing controls via Escape should resume minigame: state=${m.state}`);
              }

              m.pauseMinigame();
              if (m.state !== 'PAUSED') throw new Error('Skybound pause failed');
              m.resumeMinigame();
              if (m.state !== 'PLAYING') throw new Error('Skybound resume failed');
              m.retryMinigame();
              const tick = (dt = 0.05) => w.activeWorld.instance.update(dt, 2, p.getRave(), ui, p.triggerVictory);
              for (const pos of [[0,0,8],[1,2.6,-3.5],[0,-9,0],[-2.8,5.2,-17.8],[5.4,8.2,-18],[-2.2,10.6,-4],[-5.2,12.8,8.6],[-5.2,15.8,16.4]]) {
                p.getRave().position.set(...pos);
                tick();
              }
              if (m.state !== 'RESULT') throw new Error('Skybound did not finish to RESULT');
              m.returnToHub();

              // 4. Catapult E2E completion
              m.enterMinigame('catapult');
              const { LAYOUTS } = await import('/src/minigames/catapult/layouts.js');
              for (const stage of LAYOUTS) {
                for (const target of stage.targets) {
                  const orb = w.throwableCubes.find(o => o.userData.kind === 'orb' && !o.userData.isActiveShot);
                  if (!orb) throw new Error('Catapult orb dispenser empty');
                  p.getRave().position.copy(orb.position);
                  p.triggerInteractOrThrow();
                  p.startSlingshotAim();
                  p.releaseSlingshotThrow();
                  orb.position.set(target.x, target.y, target.z);
                  tick();
                  for (let j = 0; j < 12; j++) tick(0.05);
                }
                for (let j = 0; j < 30; j++) tick(0.05);
              }
              const catMetric = document.querySelector('#result-metric').textContent;
              if (m.state !== 'RESULT' || !catMetric.includes('Score: 4125 pts')) {
                throw new Error(`Unexpected Catapult result: ${m.state} / ${catMetric}`);
              }
              m.returnToHub();

              // 5. The Vault E2E completion (pressure plate, cells, keypad, Esc isolation, extraction, retry)
              m.enterMinigame('vault');
              if (m.state !== 'PLAYING') throw new Error('Vault failed to enter PLAYING');
              if (document.querySelector('#stat-label-1').textContent !== 'Escape Time:') {
                throw new Error('Vault HUD stat label 1 missing');
              }

              // Place heavy crate onto pressure plate -> disables laser gate
              const crate = w.physicsCrates.find(x => x.userData.isHeavy);
              if (!crate) throw new Error('Vault heavy crate missing');
              const collidersBeforeLaser = w.boxColliders.length;
              crate.position.set(2.5, 0.36, 1.0);
              tick(0.05);
              if (w.boxColliders.length !== collidersBeforeLaser - 1) {
                throw new Error('Vault pressure plate did not disable laser collider');
              }

              // Keypad before cells docked should stay locked & Escape closes modal without pausing game
              p.getRave().position.set(-3.8, 0, -4.4);
              p.updatePlayer(1/60, 0, {}, camera, w.activeWorld.instance);
              const keypadTrigger = w.interactables.find(i => i.getLabel().includes('Keypad'));
              if (!keypadTrigger) throw new Error('Vault keypad interactable missing');
              keypadTrigger.onInteract();
              if (!m.modalOpen) throw new Error('Vault modalOpen flag should be true when keypad opens');
              for (const n of '7492') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + n }));
              if (!document.querySelector('#vault-keypad-msg').textContent.includes('OFFLINE (0/2 CELLS)')) {
                throw new Error('Vault allowed code before power cells docked');
              }
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
              if (m.state !== 'PLAYING' || m.modalOpen) {
                throw new Error(`Escape inside Vault keypad misbehaved: state=${m.state}, modalOpen=${m.modalOpen}`);
              }

              // Pick up & dock both Energy Cells via hand + [T] socket interact
              for (const [cellId, sockPos] of [['alpha', [-2.2, 0, -4.6]], ['beta', [2.2, 0, -4.6]]]) {
                const cell = w.physicsCrates.find(x => x.userData.cellId === cellId);
                if (!cell) throw new Error(`Missing energy cell ${cellId}`);
                p.getRave().position.copy(cell.position);
                p.triggerInteractOrThrow();
                if (p.heldObject !== cell) throw new Error(`Failed to pick up cell ${cellId}`);
                p.getRave().position.set(...sockPos);
                const sockTrigger = w.interactables.find(i => i.position.distanceTo(p.getRave().position) <= i.radius && i.getLabel().includes('Insert Cell'));
                if (!sockTrigger) throw new Error(`Missing socket interact prompt for ${cellId}`);
                sockTrigger.onInteract();
                if (p.heldObject !== null || cell.parent === p.handRSocket) {
                  throw new Error(`Cell ${cellId} stayed attached to hand after docking`);
                }
              }
              if (document.querySelector('#core-count').textContent !== '2 / 2 Cells') {
                throw new Error('Vault HUD failed to show 2 / 2 Cells');
              }

              // Unlock Vault with code 7492, then step onto extraction podium
              keypadTrigger.onInteract();
              for (const n of '7492') window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit' + n }));
              if (!document.querySelector('#vault-keypad-msg').textContent.includes('ACCESS GRANTED')) {
                throw new Error('Vault keypad rejected valid code 7492 after power restored');
              }
              for (let j = 0; j < 35; j++) tick(0.05);
              p.getRave().position.set(0, 0, -9.0);
              tick(0.05);
              if (m.state !== 'RESULT') throw new Error('Vault extraction did not transition to RESULT');
              const vaultMetric = document.querySelector('#result-metric').textContent;

              // Retry Vault & verify clean reset of laser, crate, and cells, then return to Hub
              m.retryMinigame();
              if (m.state !== 'PLAYING' || w.physicsCrates.length !== 3) {
                throw new Error('Vault retry did not cleanly reset state');
              }
              m.returnToHub();
              if (document.querySelector('#stat-label-2').textContent !== 'Tokens:') {
                throw new Error('Hub stat labels were not restored after Vault exit');
              }

              // 5d. Overdrive mini-game (countdown, auto-run, lane switch, jump, roll, finish, retry, hub return)
              m.enterMinigame('overdrive');
              if (m.state !== 'PLAYING' || w.activeWorld.id !== 'overdrive') {
                throw new Error('Failed to enter Overdrive');
              }
              if (document.querySelector('#countdown-overlay').classList.contains('hidden')) {
                throw new Error('Overdrive countdown overlay should be visible on start');
              }
              if (document.querySelector('#stat-label-1').textContent !== 'Shields:') {
                throw new Error('Overdrive HUD did not set Shields label');
              }
              // Wait out 2.4s countdown + 0.9s run
              for (let j = 0; j < 66; j++) tick(0.05);
              if (!document.querySelector('#countdown-overlay').classList.contains('hidden')) {
                throw new Error('Overdrive countdown overlay should be hidden after GO! flash');
              }
              if (p.getRave().position.z >= -2.0) {
                throw new Error(`Overdrive Rave did not auto-run forward: z=${p.getRave().position.z}`);
              }
              // Single discrete lane switch right (D) -> moves toward x = +2.2
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', repeat: false }));
              for (let j = 0; j < 8; j++) tick(0.05);
              if (p.getRave().position.x <= 1.2) {
                throw new Error(`Overdrive lane switch right failed: x=${p.getRave().position.x}`);
              }
              // Roll (X) sets isDodging
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyX', repeat: false }));
              tick(0.05);
              if (!p.isDodging) throw new Error('Overdrive roll did not activate isDodging');
              // Jump (Space)
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', repeat: false }));
              tick(0.05);
              if (p.getRave().position.y <= 0.05) {
                throw new Error(`Overdrive jump failed: y=${p.getRave().position.y}`);
              }
              // Retry for clean shield count, wait out countdown, then run over gap without jumping -> deducts 1 shield
              m.retryMinigame();
              for (let j = 0; j < 50; j++) tick(0.05);
              const shieldsBeforeGap = document.querySelector('#carried-count').textContent;
              p.getRave().position.set(0, 0, -179.5);
              for (let j = 0; j < 14; j++) tick(0.05);
              const shieldsAfterGap = document.querySelector('#carried-count').textContent;
              if (shieldsAfterGap === shieldsBeforeGap) {
                throw new Error(`Overdrive gap did not reduce shields: ${shieldsAfterGap}`);
              }
              // Reach finish line
              p.getRave().position.set(0, 0, -779.9);
              tick(0.05);
              tick(0.05);
              if (m.state !== 'RESULT') throw new Error('Overdrive finish line did not transition to RESULT');
              const overdriveMetric = document.querySelector('#result-metric').textContent;

              // Retry Overdrive & return to Hub
              m.retryMinigame();
              if (m.state !== 'PLAYING' || Math.abs(p.getRave().position.z) > 0.1) {
                throw new Error('Overdrive retry did not cleanly reset position');
              }
              m.returnToHub();
              if (document.querySelector('#stat-label-2').textContent !== 'Tokens:') {
                throw new Error('Hub stat labels were not restored after Overdrive exit');
              }

              // 5e. Deadeye mini-game (mount turret, FPS camera, hit target, pause/resume, ammo finish, retry, hub return)
              m.enterMinigame('deadeye');
              if (m.state !== 'PLAYING' || w.activeWorld.id !== 'deadeye') {
                throw new Error('Failed to enter Deadeye');
              }
              if (camera.position.z >= 18.0) {
                throw new Error(`Deadeye initial camera behind rear wall: z=${camera.position.z}`);
              }
              if (document.querySelector('#stat-label-1').textContent !== 'Score:') {
                throw new Error('Deadeye HUD did not set Score label');
              }
              // Verify Rave cannot walk/jump into the range pit past safety rail
              p.getRave().position.set(0, 2.0, 5.0);
              tick(0.05);
              if (p.getRave().position.z < 7.5) {
                throw new Error(`Deadeye allowed Rave past firing bay rail: z=${p.getRave().position.z}`);
              }
              p.getRave().position.set(1.55, 0, 10.8);
              const mountTrigger = w.interactables.find(i => i.getLabel()?.includes('Mount Energy Emitter'));
              if (!mountTrigger) throw new Error('Deadeye console interactable missing');
              mountTrigger.onInteract();
              if (!w.activeWorld.instance.overrideLocomotion || p.getRave().visible) {
                throw new Error('Deadeye did not enter turret mode and hide Rave');
              }
              if (document.getElementById('deadeye-reticle').classList.contains('hidden')) {
                throw new Error('Deadeye reticle did not appear on mount');
              }
              if (document.getElementById('deadeye-score-hud').classList.contains('hidden')) {
                throw new Error('Deadeye big score HUD did not appear on mount');
              }
              if (document.getElementById('countdown-overlay').classList.contains('hidden')) {
                throw new Error('Deadeye countdown overlay did not appear on mount');
              }
              // Wait out 2.4s countdown + 0.7s GO flash
              for (let j = 0; j < 65; j++) tick(0.05);
              if (!document.getElementById('countdown-overlay').classList.contains('hidden')) {
                throw new Error('Deadeye countdown overlay did not hide after countdown finished');
              }
              w.activeWorld.instance.updateCamera(camera, null, p.getRave(), 0.05);
              camera.updateMatrixWorld(true);

              for (let h = 0; h < 6; h++) {
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
                for (let j = 0; j < 48; j++) tick(0.05);
              }
              const midScore = Number(document.querySelector('#carried-count').textContent);
              const bigScoreVal = Number(document.querySelector('#deadeye-big-score').textContent);
              if (midScore < 600 || bigScoreVal !== midScore) {
                throw new Error(`Deadeye expected >= 600 score matching big score HUD, got carried=${midScore}, bigScore=${bigScoreVal}`);
              }
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
              if (m.state !== 'PAUSED') throw new Error('Deadeye pause via Escape failed');
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
              if (m.state !== 'PLAYING') throw new Error('Deadeye resume via Escape failed');

              for (let s = 0; s < 14; s++) {
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
                for (let j = 0; j < 6; j++) tick(0.05);
              }
              for (let j = 0; j < 10; j++) tick(0.05);
              if (m.state !== 'RESULT') {
                throw new Error(`Deadeye did not transition to RESULT after 20 shots: state=${m.state}`);
              }
              const deadeyeMetric = document.querySelector('#result-metric').textContent;

              m.retryMinigame();
              if (m.state !== 'PLAYING' || !p.getRave().visible) {
                throw new Error('Deadeye retry did not cleanly reset unmounted bay state');
              }
              m.returnToHub();
              if (
                document.querySelector('#stat-label-2').textContent !== 'Tokens:' ||
                !document.getElementById('deadeye-reticle').classList.contains('hidden') ||
                !document.getElementById('deadeye-score-hud').classList.contains('hidden')
              ) {
                throw new Error('Hub HUD, reticle, or score HUD not restored after Deadeye exit');
              }

              // 5f. Rampage mini-game (countdown, wall occlusion, punch, spin kick, ground slam, throw, combo, finish, retry, hub return)
              m.enterMinigame('rampage');
              if (m.state !== 'PLAYING' || w.activeWorld.id !== 'rampage') {
                throw new Error('Failed to enter Rampage');
              }
              if (document.querySelector('#countdown-overlay').classList.contains('hidden')) {
                throw new Error('Rampage countdown overlay should be visible on start');
              }
              if (document.querySelector('#stat-label-1').textContent !== 'Score:') {
                throw new Error('Rampage HUD did not set Score label');
              }
              if (w.throwableCubes.length < 4 || w.physicsCrates.length < 2) {
                throw new Error(`Rampage missing dynamic props: cubes=${w.throwableCubes.length}, crates=${w.physicsCrates.length}`);
              }
              // Wait out 2.4s countdown + 0.9s GO! flash
              for (let j = 0; j < 66; j++) tick(0.05);
              if (!document.querySelector('#countdown-overlay').classList.contains('hidden')) {
                throw new Error('Rampage countdown overlay should be hidden after GO! flash');
              }

              const { moveVec } = await import('/src/player/motionState.js');
              p.getRave().position.set(-10.4, 0, 4.25);
              moveVec.set(0, 0, 1);
              p.triggerJump();
              if (!p.isMantling) throw new Error('Rampage step block did not start a mantle');
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }));
              step(30);
              if (p.isGroundSlamming || p.isMantling || !p.isGrounded) {
                throw new Error('Airborne attack during a Rampage mantle blocked recovery');
              }
              const mantleExit = p.getRave().position.clone();
              step(15, { strafe: 1 });
              if (p.getRave().position.distanceTo(mantleExit) < 0.2) {
                throw new Error('Rave could not move after the interrupted Rampage attack');
              }
              reset();

              // Wall occlusion test: Ground slam on west side of bulkhead must NOT break frag-3 on center side
              p.getRave().position.set(-5.3, 1.8, -1.6);
              p.getRave().quaternion.setFromAxisAngle(p.upVec, Math.PI * 0.5);
              p.triggerJump();
              p.triggerGroundSlam();
              step(60);
              tick(0.05);
              if (Number(document.querySelector('#carried-count').textContent) !== 0) {
                throw new Error(`Rampage attack leaked through bulkhead wall: score=${document.querySelector('#carried-count').textContent}`);
              }

              // Punch fragile crate (frag-1 at (-1.35, 0.46, 4.8)) — scores once
              p.getRave().position.set(-1.35, 0, 5.95);
              p.getRave().quaternion.setFromAxisAngle(p.upVec, Math.PI);
              p.triggerPunch();
              tick(0.05);
              step(40);
              tick(0.05);
              const scoreAfterPunch = Number(document.querySelector('#carried-count').textContent);
              if (scoreAfterPunch !== 100) {
                throw new Error(`Rampage expected 100 after punching frag-1 once, got ${scoreAfterPunch}`);
              }

              // Spin kick west tank cluster (clus-w1/w2/w3 around (-8.2, 0.55, 2.7))
              p.getRave().position.set(-8.2, 0, 2.7);
              p.triggerSpinKick();
              tick(0.05);
              step(60);
              tick(0.05);
              const scoreAfterCluster = Number(document.querySelector('#carried-count').textContent);
              if (scoreAfterCluster < 550) {
                throw new Error(`Rampage spin kick cluster failed: score=${scoreAfterCluster}`);
              }

              // Ground slam reinforced target (reinf-c at (0, 0.62, -4.2))
              p.getRave().position.set(0, 1.8, -3.0);
              p.triggerJump();
              p.triggerGroundSlam();
              step(60);
              tick(0.05);
              const scoreAfterSlam = Number(document.querySelector('#carried-count').textContent);
              if (scoreAfterSlam < 850) {
                throw new Error(`Rampage ground slam on reinforced target failed: score=${scoreAfterSlam} (spin=${p.isSpinKicking}, slam=${p.isGroundSlamming}, impact=${p.isSlamImpacting})`);
              }

              // Throw scrap cube at distant elevated target (dist-sw at (-10.4, 2.62, 7.4))
              const scrap = w.throwableCubes[0];
              p.getRave().position.copy(scrap.position);
              p.triggerInteractOrThrow();
              if (p.heldObject !== scrap) throw new Error('Rampage failed to grab throwable scrap cube');
              p.startSlingshotAim();
              p.releaseSlingshotThrow();
              scrap.position.set(-10.4, 2.62, 7.4);
              tick(0.05);
              const scoreAfterThrow = Number(document.querySelector('#carried-count').textContent);
              if (scoreAfterThrow <= scoreAfterSlam) {
                throw new Error(`Rampage throw failed to hit distant target: score=${scoreAfterThrow}`);
              }

              // Clear remaining clusters & targets to exceed 1,800+ and let timer finish cleanly
              for (const [tx, ty, tz] of [[8.2, 0, 2.7], [0, 0, -8.5], [-8.5, 1.8, -5.0], [8.5, 1.8, -5.0]]) {
                if (ty > 0) {
                  p.getRave().position.set(tx, ty, tz);
                  p.triggerJump();
                  p.triggerGroundSlam();
                  step(60);
                } else {
                  p.getRave().position.set(tx, 0, tz);
                  p.triggerSpinKick();
                  tick(0.05);
                  step(60);
                }
                tick(0.05);
              }
              for (let j = 0; j < 1500 && m.state === 'PLAYING'; j++) tick(0.05);
              if (m.state !== 'RESULT') {
                throw new Error(`Rampage did not finish to RESULT: state=${m.state}`);
              }
              const rampageMetric = document.querySelector('#result-metric').textContent;
              if (!document.querySelector('#result-outcome').textContent.includes('CLEARED')) {
                throw new Error(`Rampage did not pass win threshold: ${rampageMetric}`);
              }

              m.retryMinigame();
              if (m.state !== 'PLAYING' || document.querySelector('#carried-count').textContent !== '0' || w.physicsCrates.length !== 3) {
                throw new Error('Rampage retry did not cleanly reset score and props');
              }
              m.returnToHub();
              if (document.querySelector('#stat-label-2').textContent !== 'Tokens:') {
                throw new Error('Hub HUD not restored after Rampage exit');
              }

              // 6. Kiosk & Progress verification
              const progress = JSON.parse(localStorage.getItem('rave_explorer_progress_v1'));
              for (const g of ['skybound', 'catapult', 'vault', 'overdrive', 'deadeye', 'rampage']) {
                if (!progress?.games?.[g]?.completed) throw new Error(`Progress token missing for ${g}`);
              }
              m.openKioskModal();
              const kioskTokens = document.querySelector('#kiosk-token-count').textContent;
              if (kioskTokens !== '6 / 6') throw new Error(`Expected 6 / 6 kiosk tokens, got ${kioskTokens}`);
              document.querySelector('#btn-close-kiosk').click();

              // 6b. Optional Bonus Arcade: Factory Frenzy E2E verification
              m.openKioskModal();
              const ffBtn = Array.from(document.querySelectorAll('#kiosk-game-list button'))
                .find((btn) => btn.closest('.kiosk-card')?.textContent.includes('Factory Frenzy'));
              if (!ffBtn) throw new Error('Factory Frenzy launch button not found in Hub Kiosk');
              ffBtn.click();
              if (w.activeWorld.id !== 'factory-frenzy' || m.state !== 'PLAYING') {
                throw new Error(`Factory Frenzy failed to launch: id=${w.activeWorld.id}, state=${m.state}`);
              }

              // Wait for first package to spawn on the conveyor belt
              for (let j = 0; j < 20 && w.throwableCubes.length === 0; j++) tick(0.1);
              if (w.throwableCubes.length === 0) throw new Error('Factory Frenzy did not spawn initial package');

              // Test conveyor pause lever toggle
              const beltLever = w.interactables.find((i) => i.id === 'factory-belt-lever');
              if (!beltLever) throw new Error('Factory Frenzy belt lever interactable missing');
              beltLever.onInteract();
              if (!beltLever.getLabel().includes('Resume')) throw new Error('Factory Frenzy lever did not pause belt');
              beltLever.onInteract();
              if (!beltLever.getLabel().includes('Pause')) throw new Error('Factory Frenzy lever did not resume belt');

              // Sort 6 packages into their matching bins to reach 600+ pts
              for (let s = 0; s < 6; s++) {
                for (let j = 0; j < 40 && w.throwableCubes.length === 0; j++) tick(0.1);
                const pkg = w.throwableCubes[0];
                if (!pkg) throw new Error(`Factory Frenzy missing package at sort step ${s}`);
                p.getRave().position.set(pkg.position.x, 0, pkg.position.z + 0.9);
                p.triggerInteractOrThrow();
                tick(0.05);
                if (p.heldObject !== pkg) throw new Error('Factory Frenzy failed to grab package');
                if (pkg.userData.onBelt) throw new Error('Grabbed package remained registered on belt');
                const targetBin = w.interactables.find((i) => i.id === `factory-bin-${pkg.userData.packageType}`);
                if (!targetBin) throw new Error(`Missing bin for package type ${pkg.userData.packageType}`);
                targetBin.onInteract();
                if (p.heldObject) throw new Error('Factory Frenzy failed to detach package on bin placement');
              }

              const ffScore = Number(document.querySelector('#core-count').textContent);
              if (ffScore < 600) throw new Error(`Factory Frenzy score too low after 6 sorts: ${ffScore}`);

              // Advance remaining 60s shift timer to RESULT
              for (let j = 0; j < 1400 && m.state === 'PLAYING'; j++) tick(0.05);
              if (m.state !== 'RESULT') throw new Error(`Factory Frenzy did not finish to RESULT: state=${m.state}`);
              if (!document.querySelector('#result-outcome').textContent.includes('CLEARED')) {
                throw new Error(`Factory Frenzy did not clear with score ${ffScore}`);
              }

              m.retryMinigame();
              if (m.state !== 'PLAYING' || document.querySelector('#core-count').textContent !== '0') {
                throw new Error('Factory Frenzy retry did not cleanly reset score');
              }
              m.returnToHub();
              if (document.querySelector('#stat-label-2').textContent !== 'Tokens:' || document.querySelector('#core-count').textContent !== '6 / 6') {
                throw new Error('Hub HUD or 6/6 token count not preserved after Factory Frenzy exit');
              }

              // 6c. Optional Bonus Arcade: The Labyrinth E2E verification
              m.openKioskModal();
              const labBtn = Array.from(document.querySelectorAll('#kiosk-game-list button'))
                .find((btn) => btn.closest('.kiosk-card')?.textContent.includes('The Labyrinth'));
              if (!labBtn) throw new Error('The Labyrinth launch button not found in Hub Kiosk');
              labBtn.click();
              if (w.activeWorld.id !== 'the-labyrinth' || m.state !== 'PLAYING') {
                throw new Error(`The Labyrinth failed to launch: id=${w.activeWorld.id}, state=${m.state}`);
              }

              // Test Hint Beacon & Switch A toggle
              const hintBeacon = w.interactables.find((i) => i.id === 'labyrinth-hint-beacon');
              const switchA = w.interactables.find((i) => i.id === 'labyrinth-switch-A');
              if (!hintBeacon || !switchA) throw new Error('Labyrinth interactables missing');
              hintBeacon.onInteract();
              switchA.onInteract();
              if (!switchA.getLabel().includes('Close')) throw new Error('Labyrinth Switch A did not open Gate A');

              // Collect both Access Tokens at (-9.6, 0, -9.6) and (9.6, 0, -9.6)
              p.getRave().position.set(-9.6, 0, -9.6);
              tick(0.05);
              if (document.querySelector('#core-count').textContent !== '1 / 2') {
                throw new Error(`Expected 1 / 2 tokens, got ${document.querySelector('#core-count').textContent}`);
              }
              p.getRave().position.set(9.6, 0, -9.6);
              tick(0.05);
              if (document.querySelector('#core-count').textContent !== '2 / 2') {
                throw new Error(`Expected 2 / 2 tokens, got ${document.querySelector('#core-count').textContent}`);
              }

              // Step into North Exit Gate at (0, 0, -9.6)
              p.getRave().position.set(0, 0, -9.6);
              tick(0.05);
              if (m.state !== 'RESULT' || !document.querySelector('#result-outcome').textContent.includes('CLEARED')) {
                throw new Error(`The Labyrinth did not clear at Exit Gate: state=${m.state}`);
              }

              m.retryMinigame();
              if (m.state !== 'PLAYING' || document.querySelector('#core-count').textContent !== '0 / 2') {
                throw new Error('The Labyrinth retry did not cleanly reset tokens');
              }
              m.returnToHub();
              if (document.querySelector('#stat-label-2').textContent !== 'Tokens:' || document.querySelector('#core-count').textContent !== '6 / 6') {
                throw new Error('Hub HUD or 6/6 token count not preserved after The Labyrinth exit');
              }

              // 6d. Optional Bonus Arcade: Bot Bash E2E verification
              m.openKioskModal();
              const bashBtn = Array.from(document.querySelectorAll('#kiosk-game-list button'))
                .find((btn) => btn.closest('.kiosk-card')?.textContent.includes('Bot Bash'));
              if (!bashBtn) throw new Error('Bot Bash launch button not found in Hub Kiosk');
              bashBtn.click();
              if (w.activeWorld.id !== 'bot-bash' || m.state !== 'PLAYING') {
                throw new Error(`Bot Bash failed to launch: id=${w.activeWorld.id}, state=${m.state}`);
              }

              // Bash active targets across the 3x3 grid using Spin Kick / Punch until score >= 700
              const socketPositions = [
                [0, 0], [0, -3.2], [0, 3.2], [-3.2, 0], [3.2, 0],
                [-3.2, -3.2], [3.2, 3.2], [3.2, -3.2], [-3.2, 3.2],
              ];
              for (let wave = 0; wave < 12 && Number(document.querySelector('#core-count').textContent) < 700; wave++) {
                tick(0.8);
                for (const [sx, sz] of socketPositions) {
                  p.getRave().position.set(sx, 0, sz + 0.6);
                  p.triggerSpinKick();
                  tick(0.05);
                  step(45);
                  if (Number(document.querySelector('#core-count').textContent) >= 700) break;
                }
              }

              const bashScore = Number(document.querySelector('#core-count').textContent);
              if (bashScore < 700) throw new Error(`Bot Bash score too low: ${bashScore}`);

              for (let j = 0; j < 1000 && m.state === 'PLAYING'; j++) tick(0.05);
              if (m.state !== 'RESULT' || !document.querySelector('#result-outcome').textContent.includes('CLEARED')) {
                throw new Error(`Bot Bash did not clear to RESULT: state=${m.state}`);
              }

              m.retryMinigame();
              if (m.state !== 'PLAYING' || document.querySelector('#core-count').textContent !== '0') {
                throw new Error('Bot Bash retry did not cleanly reset score');
              }
              m.returnToHub();
              if (document.querySelector('#stat-label-2').textContent !== 'Tokens:' || document.querySelector('#core-count').textContent !== '6 / 6') {
                throw new Error('Hub HUD or 6/6 token count not preserved after Bot Bash exit');
              }

              // Verify portal spawn restoration and recovery from losing focus or failing to load.
              const { getMinigameById } = await import('/src/minigames/registry.js');
              const returnSpawn = p.getRave().position.clone().set(0, 0.14, 1);
              m.openPortalPrompt('skybound', { position: returnSpawn, yaw: Math.PI });
              document.querySelector('#btn-portal-enter').click();
              window.dispatchEvent(new Event('blur'));
              if (!m.isPaused()) throw new Error('Focus loss did not pause Skybound');
              m.retryMinigame();
              m.returnToHub();
              if (!p.getRave().position.equals(returnSpawn)) throw new Error('Retry lost portal return spawn');
              const skybound = getMinigameById('skybound');
              const originalFactory = skybound.worldFactory;
              skybound.worldFactory = () => ({
                ...originalFactory(m.createScopedContext()),
                start() { throw new Error('Simulated load failure'); },
              });
              try {
                m.enterMinigame('skybound');
                if (m.state !== 'HUB' || w.activeWorld.id !== 'hub' ||
                    !document.querySelector('#toast').textContent.includes('Could not load Skybound')) {
                  throw new Error('Failed load did not restore the hub and show feedback');
                }
              } finally {
                skybound.worldFactory = originalFactory;
              }

              // 7. 20 rapid hub returns & async load / WebGL memory hygiene
              // Warm one rendered cycle first so shared caches settle, then verify zero leaks across cycles
              const waitForHubAssets = async () => {
                for (let i = 0; i < 50 && (w.boxColliders.length < 5 || w.cylinderColliders.length < 78); i++) {
                  await new Promise(r => setTimeout(r, 100));
                }
              };
              await waitForHubAssets();
              const hubBeforeCycles = counts();
              renderer.render(scene, camera);
              const geoBeforeCycles = renderer.info.memory.geometries;
              const texBeforeCycles = renderer.info.memory.textures;
              for (let cycle = 0; cycle < 20; cycle++) {
                const gameId = ['skybound', 'catapult', 'vault', 'overdrive', 'deadeye', 'rampage'][cycle % 6];
                m.enterMinigame(gameId);
                renderer.render(scene, camera);
                m.returnToHub();
                renderer.render(scene, camera);
              }
              const hubImmediate = counts();
              await waitForHubAssets();
              renderer.render(scene, camera);
              const hubAfterAsync = counts();
              const geoAfterCycles = renderer.info.memory.geometries;
              const texAfterCycles = renderer.info.memory.textures;
              if (JSON.stringify(hubAfterAsync) !== JSON.stringify(hubBeforeCycles)) {
                throw new Error(`Stale registrations after asynchronous loads: ${JSON.stringify(hubAfterAsync)}`);
              }
              if (JSON.stringify(hubImmediate) !== JSON.stringify(['hub', 4, 77, 0, 7, 0, 0])) {
                throw new Error(`Unexpected hub counts after 20 cycles: ${JSON.stringify(hubImmediate)}`);
              }
              if (geoAfterCycles > geoBeforeCycles + 4 || texAfterCycles > texBeforeCycles + 4) {
                throw new Error(`WebGL memory leak across 20 rendered cycles: geo ${geoBeforeCycles}->${geoAfterCycles}, tex ${texBeforeCycles}->${texAfterCycles}`);
              }

              return {
                exportsCount,
                clipsCount,
                uiKeysCount,
                worldCounts,
                scifiDoorOpen,
                campAfterOff,
                catMetric,
                vaultMetric,
                kioskTokens,
                hubImmediate,
                hubAfterAsync,
                geoBeforeCycles,
                geoAfterCycles,
                texBeforeCycles,
                texAfterCycles,
              };
            })()""")

            audit_width, audit_height = (1440, 900) if hardware else (640, 480)
            call('Emulation.setDeviceMetricsOverride', {
                'width': audit_width, 'height': audit_height, 'deviceScaleFactor': 1, 'mobile': False,
            })
            ev("""(async () => {
              const { renderer, scene, camera, controls } = await import('/src/scene.js');
              const { activeWorld } = await import('/src/worlds/worldState.js');
              const { minigameManager: m } = await import('/src/minigames/manager.js');
              const { ui } = await import('/src/ui.js');
              const gl = renderer.getContext();
              const debug = gl.getExtension('WEBGL_debug_renderer_info');
              window.auditRenderer = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
              window.measureFrameTimes = () => new Promise(resolve => {
                const samples = [];
                let start = 0;
                let previous = 0;
                const sample = (time) => {
                  if (!start) start = time;
                  if (previous) samples.push(time - previous);
                  previous = time;
                  if (time - start < 1500 || samples.length < 10) {
                    requestAnimationFrame(sample);
                    return;
                  }
                  samples.sort((a, b) => a - b);
                  return resolve({
                    medianMs: samples[Math.floor(samples.length * 0.5)],
                    p95Ms: samples[Math.floor(samples.length * 0.95)],
                  });
                };
                requestAnimationFrame(sample);
              });
              window.measureDrawCalls = async (id) => {
                if (['hub', 'arena', 'scifi', 'outpost'].includes(id)) {
                  const { switchWorld } = await import('/src/game/worldSwitch.js');
                  ui.closeMainMenu();
                  m.onSandboxWorldSwitch();
                  switchWorld(id);
                } else {
                  m.enterMinigame(id);
                }
                const world = activeWorld.instance;
                if (world.assetsReady) await world.assetsReady;
                await new Promise(resolve => setTimeout(resolve, 1200));
                const poses = world.overrideLocomotion ? [null] : [0, 1, 2, 3];
                let peak = 0;
                for (const direction of poses) {
                  if (direction !== null) {
                    const angle = direction * Math.PI / 2;
                    camera.position.copy(world.spawnPosition);
                    camera.position.x += Math.sin(angle) * 4.4;
                    camera.position.z += Math.cos(angle) * 4.4;
                    camera.position.y += 3;
                    camera.lookAt(controls.target);
                  }
                  renderer.render(scene, camera);
                  peak = Math.max(peak, renderer.info.render.calls);
                }
                return peak;
              };
            })()""")
            gpu = ev('window.auditRenderer')
            print(f'WebGL renderer: {gpu}', flush=True)
            draw_calls = {}
            frame_times = {}
            for world in ['hub', 'arena', 'scifi', 'outpost', 'skybound', 'catapult', 'vault', 'overdrive', 'deadeye', 'rampage']:
                draw_calls[world] = ev(f'window.measureDrawCalls({json.dumps(world)})')
                print(f"{world}: {draw_calls[world]} sampled draw calls", flush=True)
                if hardware:
                    ev('window.measureFrameTimes()')
                    frame_times[world] = ev('window.measureFrameTimes()')
                    print(f"{world}: {frame_times[world]}", flush=True)
            assert max(draw_calls.values()) < 150, f'Sampled scene exceeds the draw call budget: {draw_calls}'
            memory_cycle = """(async (count) => {
              const { minigameManager: m } = await import('/src/minigames/manager.js');
              m.returnToHub();
              const games = ['skybound', 'catapult', 'vault', 'overdrive', 'deadeye', 'rampage'];
              for (let i = 0; i < count; i++) {
                m.enterMinigame(games[i % games.length]);
                m.returnToHub();
              }
              await new Promise(resolve => setTimeout(resolve, 2000));
            })"""
            ev(f'{memory_cycle}(6)')
            call('HeapProfiler.collectGarbage')
            memory_before = call('Runtime.getHeapUsage')
            dom_before = call('Memory.getDOMCounters')
            heap_snapshot('before-20-world-switches')
            ev(f'{memory_cycle}(20)')
            time.sleep(1.7)
            call('HeapProfiler.collectGarbage')
            memory_after = call('Runtime.getHeapUsage')
            dom_after = call('Memory.getDOMCounters')
            heap_snapshot('after-20-world-switches')
            assert dom_before['jsEventListeners'] == dom_after['jsEventListeners'], f'Listener count changed: {dom_before} → {dom_after}'

            # 8. Desktop & Mobile viewport responsiveness check
            viewports = {}
            for w_px, h_px, mobile, dpr in [(1440, 900, False, 1), (390, 844, True, 3), (844, 390, True, 2), (320, 568, True, 1)]:
                call('Emulation.setDeviceMetricsOverride', {
                    'width': w_px,
                    'height': h_px,
                    'deviceScaleFactor': dpr,
                    'mobile': mobile,
                })
                call('Emulation.setTouchEmulationEnabled', {'enabled': mobile})
                time.sleep(0.2)
                viewports[f'{w_px}x{h_px}'] = ev("""(async () => {
                  const { camera, renderer } = await import('/src/scene.js');
                  window.dispatchEvent(new Event('resize'));
                  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                  const hud = document.querySelector('#hud').getBoundingClientRect();
                  const actions = document.querySelector('#actions').getBoundingClientRect();
                  const canvas = document.querySelector('canvas').getBoundingClientRect();
                  return {
                    canvasW: canvas.width,
                    canvasH: canvas.height,
                    hudLeft: Math.round(hud.left),
                    hudRight: Math.round(hud.right),
                    hudBottom: Math.round(hud.bottom),
                    actionsTop: Math.round(actions.top),
                    actionsLeft: Math.round(actions.left),
                    actionsRight: Math.round(actions.right),
                    hudFitsWidth: hud.left >= 0 && hud.right <= window.innerWidth,
                    actionsFitsWidth: actions.left >= 0 && actions.right <= window.innerWidth,
                    noVerticalOverlap: hud.bottom < actions.top,
                    touchVisible: !document.querySelector('#touch-controls').hidden,
                    cameraAspect: camera.aspect,
                    pixelRatio: renderer.getPixelRatio(),
                  };
                })()""")
                vp = viewports[f'{w_px}x{h_px}']
                assert vp['canvasW'] == w_px and vp['canvasH'] == h_px, f'Canvas size mismatch: {vp}'
                assert vp['hudFitsWidth'] and vp['actionsFitsWidth'] and vp['noVerticalOverlap'], f'UI layout issue on {w_px}x{h_px}: {vp}'
                assert vp['touchVisible'] == mobile, f'Wrong controls for {w_px}x{h_px}: {vp}'
                assert abs(vp['cameraAspect'] - w_px / h_px) < 0.001, f'Incorrect camera aspect: {vp}'
                assert vp['pixelRatio'] == min(dpr, 2), f'Incorrect pixel ratio: {vp}'

            ev("""(async () => {
              const { minigameManager: manager } = await import('/src/minigames/manager.js');
              const player = await import('/src/player.js');
              const world = await import('/src/worlds/worldState.js');
              const { ui } = await import('/src/ui.js');
              ui.closeMainMenu();
              window.touchAudit = { manager, player, world, ui };
              window.touchAudioVoices = 0;
              window.audioResumes = [];
              const originalCreateOscillator = AudioContext.prototype.createOscillator;
              const originalResume = AudioContext.prototype.resume;
              AudioContext.prototype.resume = function () {
                window.audioResumes.push([this.state, navigator.userActivation.isActive]);
                return originalResume.call(this).then(() => { window.audioResumes.push(this.state); });
              };
              AudioContext.prototype.createOscillator = function () {
                if (this.state === 'running') window.touchAudioVoices += 1;
                return originalCreateOscillator.call(this);
              };
            })()""")

            def point(selector, x=0.5, y=0.5):
                pos = ev(f"""(() => {{
                  const el = document.querySelector({json.dumps(selector)});
                  if (!el) return null;
                  const r = el.getBoundingClientRect();
                  if (!r.width || !r.height) return null;
                  const x = Math.round(r.left + r.width * {x});
                  const y = Math.round(r.top + r.height * {y});
                  return {{x, y, hittable: el.contains(document.elementFromPoint(x, y))}};
                }})()""")
                assert pos and pos.pop('hittable'), f'Touch target is not hittable: {selector} {pos}'
                return pos

            def touch(action, points):
                call('Input.dispatchTouchEvent', {'type': action, 'touchPoints': points})

            def tap(selector):
                touch('touchStart', [point(selector)])
                touch('touchEnd', [])
                time.sleep(0.15)

            def action(name):
                return f'#touch-actions [data-action="{name}"]'

            def screenshot(label):
                target = os.environ.get('RAVE_QA_SCREENSHOTS')
                if target:
                    output = pathlib.Path(target) / f'{label}.png'
                    output.write_bytes(base64.b64decode(call('Page.captureScreenshot')['data']))

            screenshot('hub-portrait')
            original_z = ev('touchAudit.player.getRave().position.z')
            touch('touchStart', [point('#touch-stick', y=0.1)])
            time.sleep(0.6)
            touch('touchEnd', [])
            assert ev('touchAudit.player.getRave().position.z') < original_z - 0.15, 'Touch joystick did not move Rave'
            assert ev("import('/src/ui/touchControls.js').then(({touchMovement}) => touchMovement.forward)") == 0
            ev("touchAudit.player.getRave().position.copy(touchAudit.world.interactables.find(i => i.id === 'hub-kiosk').position)")
            time.sleep(0.15)
            tap(action('interact'))
            assert ev("!document.querySelector('#kiosk-modal').classList.contains('hidden')"), 'Touch Use did not open the kiosk'
            tap('#btn-kiosk-close')

            for game, controls in {
                'skybound': ['jump', 'dash'],
                'catapult': ['grab', 'interact'],
                'vault': ['grab', 'interact'],
                'overdrive': ['left', 'right', 'jump', 'roll'],
                'deadeye': ['interact'],
                'rampage': ['attack', 'kick', 'guard'],
            }.items():
                ev(f'touchAudit.manager.enterMinigame({json.dumps(game)})')
                ev('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
                for button in [*controls, 'pause']:
                    point(action(button))
                if game == 'rampage':
                    call('Emulation.setDeviceMetricsOverride', {
                        'width': 844, 'height': 390, 'deviceScaleFactor': 1, 'mobile': True,
                    })
                    time.sleep(0.2)
                    screenshot('rampage-landscape')
                tap(action('pause'))
                assert ev('touchAudit.manager.isPaused()'), f'Touch pause failed in {game}'
                tap('#btn-pause-resume')
                assert ev('touchAudit.manager.isPlaying()'), f'Touch resume failed in {game}'
                ev('touchAudit.manager.returnToHub()')

            ev("""(() => {
              const { manager, player, world } = touchAudit;
              manager.enterMinigame('catapult');
              player.getRave().position.copy(world.throwableCubes[0].position);
            })()""")
            time.sleep(0.2)
            tap(action('grab'))
            assert ev('touchAudit.player.isHoldingObject()'), 'Touch Grab did not pick up a projectile'
            tap(action('raiseArc'))
            aim = point(action('aim'))
            touch('touchStart', [aim])
            assert ev('touchAudit.player.isAimingSlingshot()'), 'Aim drag did not start'
            touch('touchMove', [{'x': aim['x'] - 70, 'y': aim['y'] + 60}])
            touch('touchEnd', [])
            assert not ev('touchAudit.player.isHoldingObject()'), 'Aim release did not throw the projectile'
            time.sleep(0.2)

            ev("""(() => {
              const { manager, player, world } = touchAudit;
              manager.enterMinigame('deadeye');
              const console = world.interactables.find(item => item.getLabel()?.includes('Mount Energy Emitter'));
              const position = console.position.clone();
              position.y = 0;
              position.z += 1.1;
              player.getRave().position.copy(position);
              window.lastTouchClick = null;
              document.addEventListener('click', event => {
                window.lastTouchClick = event.target.dataset.action;
              }, {capture: true, once: true});
            })()""")
            time.sleep(0.2)
            assert ev("document.querySelector('#interact-prompt').textContent.includes('Mount Energy Emitter')"), 'Turret prompt is out of reach'
            tap(action('interact'))
            assert ev('touchAudit.world.activeWorld.instance.overrideLocomotion'), f'Touch mount did not enter turret mode, click: {ev("window.lastTouchClick")}'
            assert ev('document.pointerLockElement === null'), 'Touch mount attempted to lock the pointer'
            ev("""(() => {
              const { player, world, ui } = touchAudit;
              for (let i = 0; i < 65; i++) world.activeWorld.instance.update(0.05, 3, player.getRave(), ui);
            })()""")
            aim = point('canvas', x=0.5, y=0.5)
            yaw = ev('touchAudit.world.activeWorld.instance.aimYaw')
            touch('touchStart', [aim])
            touch('touchMove', [{'x': aim['x'] + 40, 'y': aim['y']}])
            touch('touchEnd', [])
            assert ev('touchAudit.world.activeWorld.instance.aimYaw') != yaw, 'Touch drag did not aim the turret'
            tap(action('fire'))
            assert ev("document.querySelector('#core-count').textContent.endsWith('19')"), 'Touch Fire did not spend one shot'
            assert ev('window.touchAudioVoices') > 0, f'Touch interaction did not unlock synthesized audio: {ev("window.audioResumes")}'
            screenshot('deadeye-landscape')
            ev('touchAudit.manager.returnToHub()')

            call('Page.reload')
            for _ in range(40):
                if ev("document.querySelector('#core-count')?.textContent === '6 / 6'"):
                    break
                time.sleep(0.15)
            assert ev("document.querySelector('#core-count')?.textContent === '6 / 6'"), 'Hub progress was lost on reload'
            assert ev("document.querySelector('#menu-token-count')?.textContent === '6 / 6'") or ev("import('/src/ui.js').then(({ui}) => { ui.openMainMenu({ canResume: false }); return document.querySelector('#menu-token-count')?.textContent === '6 / 6'; })"), 'Main Menu token count did not persist on reload'
            best_results = ev("""(async () => {
              const { minigameManager: m } = await import('/src/minigames/manager.js');
              const { ui } = await import('/src/ui.js');
              ui.closeMainMenu();
              m.openKioskModal();
              return [...document.querySelectorAll('.kiosk-card-meta')].map(el => el.textContent);
            })()""")
            assert len(best_results) == 14 and all('Best: --' not in best for best in best_results[:6]), best_results
            assert any('Conveyor Sorting' in best and 'Best: --' not in best for best in best_results[6:]), best_results
            assert any('Maze Navigation' in best and 'Best: --' not in best for best in best_results[6:]), best_results
            assert any('Whack-a-Bot Arena' in best and 'Best: --' not in best for best in best_results[6:]), best_results

            # Facility audit uses the same origin and saved results as the minigame run.
            def viewport(w, h, mobile=False):
                call('Emulation.setDeviceMetricsOverride', {
                    'width': w, 'height': h, 'deviceScaleFactor': 1, 'mobile': mobile,
                })
                call('Emulation.setTouchEmulationEnabled', {'enabled': mobile})

            def frames(n=2):
                ev(f'new Promise(done => {{let n={n}; requestAnimationFrame(function tick() {{if (--n) requestAnimationFrame(tick); else done(true)}})}})')

            def load_route(query, expected):
                call('Page.navigate', {'url': url + '/?' + query})
                for _ in range(100):
                    time.sleep(.15)
                    if ev("!!document.querySelector('canvas') && location.search === " + json.dumps('?' + query)):
                        if ev("""(async () => {
                          window.f = {
                            ...await import('/src/scene.js'), ...await import('/src/game/worldSwitch.js'),
                            ...await import('/src/worlds/worldState.js'), ...await import('/src/player.js'),
                            ...await import('/src/ui.js'),
                          };
                          f.p = f.getRave()?.position;
                          return !!f.p;
                        })()"""):
                            break
                else:
                    raise AssertionError(f'Route failed to load {query}: {errors}')
                frames()
                assert ev('f.activeWorld.id') == expected, query

            viewport(800, 500)
            load_route('world=facility', 'facility')
            assert ev('!f.ui.isMainMenuOpen() && f.p.toArray().join() === "0,0,1"')
            screenshot('facility-spawn')

            saved = ev('JSON.stringify(localStorage)')
            ev("""Object.assign(f, {
              root: f.scene.getObjectByName('Facility'),
              sectors: () => f.root.children.map(group => group.name.slice(0,3)).sort().join(','),
              leaf: () => f.scene.getObjectByName('Access right').position.x,
              blockers: () => f.boxColliders.filter(b => b.minX === -1.5 && b.maxX === 1.5).length,
              objective: () => document.querySelector('#objective').textContent,
              key: (code, down) => window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup', {code})),
              place(x,y,z) {
                f.p.set(x,y,z);
                f.controls.target.set(x,y+.8,z);
                f.camera.position.set(x,y+3,z+4.4);
              },
            }); true""")

            def press(code):
                call('Input.dispatchKeyEvent', {'type': 'keyDown', 'code': code})
                call('Input.dispatchKeyEvent', {'type': 'keyUp', 'code': code})

            def walk(code, axis, goal, tolerance=.17):
                # Stop on a rendered frame so slower software GPUs walk the same path.
                call('Input.dispatchKeyEvent', {'type': 'keyDown', 'code': 'Key' + code})
                position = ev(f"""new Promise(done => {{
                  const key = 'Key{code}', axis = '{axis}', end = {goal};
                  const sign = Math.sign(end - f.p[axis]);
                  let n = 0;
                  requestAnimationFrame(function step() {{
                    if (++n < 650 && (end - f.p[axis])*sign > .05) return requestAnimationFrame(step);
                    f.key(key, false);
                    done(f.p.toArray());
                  }});
                }})""")
                call('Input.dispatchKeyEvent', {'type': 'keyUp', 'code': 'Key' + code})
                assert abs(position['xyz'.index(axis)] - goal) < tolerance, (code, goal, position)
                return position

            def closed():
                assert ev('f.leaf() === .75 && f.blockers() === 1 && f.interactables.length === 1')
                assert ev("f.objective() === 'Use the access console'")

            def walk_atrium():
                # Start with the normal north-facing camera at the overlook.
                call('Input.dispatchKeyEvent', {'type': 'keyDown', 'code': 'ShiftLeft'})
                try:
                    for code, axis, goal, level, name in [
                        ('D','x',28,0,'east-landing'),
                        ('W','z',-39,-3.75,'descent'),
                        ('W','z',-55,-8,'lower-court'),
                        ('A','x',21,-8,None),
                        ('S','z',-21,-8,'freight-approach'),
                        ('S','z',-13,-8,None),
                        ('D','x',29,-8,'s03-threshold'),
                        ('A','x',21,-8,None),
                        ('W','z',-55,-8,None),
                        ('D','x',28,-8,None),
                        ('S','z',-25,0,None),
                        ('A','x',10,0,'overlook-return'),
                    ]:
                        position = walk(code, axis, goal, tolerance=.28)
                        assert abs(position[1]-level) < .55, (name, position)
                        if name:
                            screenshot('facility-' + name)
                        if name == 's03-threshold':
                            assert ev('f.sectors()==="S02,S03" && f.objective()==="S03 freight threshold"')
                        if name == 'overlook-return':
                            assert ev('f.sectors()==="S01,S02" && f.leaf() > 2.34 && !f.blockers()')
                finally:
                    call('Input.dispatchKeyEvent', {'type': 'keyUp', 'code': 'ShiftLeft'})

            def reset():
                ev('f.resetGame()')
                frames()
                closed()
                assert ev('f.p.toArray().join() === "0,0,1" && Math.abs(f.camera.position.z-5.4)<.001')

            closed()
            assert ev('f.sectors() === "S01"')
            press('KeyT')
            frames()
            closed()
            ev('f.place(0,0,-5.5); f.key("KeyW",true)')
            frames(3)
            for code in ['KeyQ', 'KeyX', 'Space', 'Space']:
                press(code)
                frames(7 if code == 'Space' else 14)
                assert ev('f.p.z >= -5.541 && f.p.z < -5 && f.blockers() === 1')
            ev('f.key("KeyW",false)')
            reset()

            # One uninterrupted walk from spawn via the console and back.
            walk('A', 'x', -3)
            walk('W', 'z', -3)
            assert ev("document.querySelector('#interact-prompt').textContent.includes('Open access door')")
            screenshot('facility-console')
            press('KeyT')
            press('KeyT')
            frames(3)
            assert ev('f.leaf() > .75 && f.leaf() < 2.25 && !f.interactables.length && f.blockers() === 1')
            screenshot('facility-activation')
            walk('D', 'x', 0)
            frames(4)
            assert ev('Math.abs(f.leaf()-2.35)<.001 && !f.blockers() && f.objective()==="Reach the overlook"')
            for code, axis, goal, name in [
                ('W','z',-8,'door'), ('W','z',-12,'bend'), ('D','x',10,'turn'),
                ('W','z',-19,'threshold'), ('W','z',-25,'overlook'),
                ('S','z',-12,'reverse'), ('A','x',0,'return'), ('S','z',1,'home'),
            ]:
                pos = walk(code, axis, goal)
                assert abs(pos[1]) < .01 and ev("f.root === f.scene.getObjectByName('Facility')")
                frames(3)
                screenshot('facility-' + name)
                if name == 'overlook':
                    assert ev('f.objective() === "Atrium reached"')
                    assert ev('f.sectors() === "S01,S02"')
                    walk_atrium()
                if name == 'home':
                    assert ev('f.sectors() === "S01" && f.objective() === "S03 freight threshold"')
            print('Facility walk and reverse passed', flush=True)

            for point_outside in ['0,-2,1', '0,0,-18']:
                ev(f'f.key("KeyA",true); f.p.set({point_outside}); true')
                frames(4)
                assert ev('f.p.toArray().join() === "0,0,1" && !f.blockers() && f.leaf() > 2.34')
                assert ev('Math.abs(f.camera.position.z-5.4) < .001 && f.objective()==="S03 freight threshold"')

            # Stress mount/unmount without repeating the entire input walk.
            sector_counts = {}
            for _ in range(3):
                for xyz, expected in [
                    ('0,0,1', 'S01'), ('10,0,-24', 'S01,S02'), ('21,-8,-25', 'S02,S03'),
                ]:
                    ev(f'f.place({xyz})')
                    frames(4)
                    assert ev('f.sectors()') == expected
                    sample = ev("""[f.boxColliders.length, f.cameraColliders.length,
                      f.renderer.info.memory.geometries, f.renderer.info.memory.textures]""")
                    assert sector_counts.setdefault(expected, sample) == sample, (expected, sector_counts, sample)
            assert ev('!f.scene.getObjectByName("Access right") && !f.interactables.length')
            ev('f.p.y = -10')
            frames(4)
            assert ev('f.sectors() === "S01" && f.leaf() > 2.34 && !f.blockers()')
            print('Streamed sector samples:', sector_counts, flush=True)

            reset()
            reset()
            # Sample exact simulation times in one task, without a rendering race.
            assert ev("""(() => {
              const w = f.activeWorld.instance;
              w.update(.05,0,null,f.ui);
              f.place(-3,0,-3);
              w.update(0,0,f.getRave(),f.ui);
              const use = f.interactables[0];
              f.p.z = 1;
              use.onInteract();
              if (!f.interactables.length) return false;
              f.p.z = -3;
              use.onInteract();
              use.onInteract();
              for (let i=0; i<9; i++) w.update(.05,0,f.getRave(),f.ui);
              const left = f.scene.getObjectByName('Access left');
              if (Math.abs(left.matrixWorld.elements[12]+1.55)>.001 ||
                  Math.abs(f.leaf()-1.55)>.001 || f.blockers()!==1) return false;
              for (let i=0; i<9; i++) {
                w.update(.05,0,f.getRave(),f.ui);
                if (f.blockers() !== Number(f.leaf() < 2.25)) return false;
              }
              return !f.blockers();
            })()""")
            reset()
            ev('f.place(-3,0,-3)')
            frames()
            press('KeyT')
            frames(2)
            assert ev('f.leaf() > .75 && f.blockers() === 1')
            reset()
            for zoom in (2, 15):
                ev(f'f.place(5.64,0,5.64); f.camera.position.set(5.64+{zoom},2,5.64+{zoom}); true')
                frames(3)
                assert ev('f.camera.position.x<5.94 && f.camera.position.z<5.94 && f.camera.position.y<4')
            screenshot('facility-corner')
            ev('f.getRave().rotation.y=0')
            press('Escape')
            frames()
            assert ev('f.ui.isMainMenuOpen() && f.camera.position.x<6 && f.camera.position.z<6')
            screenshot('facility-menu')
            press('Escape')
            frames()
            assert ev('!f.ui.isMainMenuOpen() && f.controls.enabled && f.camera.position.z<6')
            reset()

            for w, h in [(1920,1080), (2560,1080), (900,900), (390,844), (844,390)]:
                mobile = min(w,h) == 390
                viewport(w,h,mobile)
                frames(3)
                assert ev(f"""Math.abs(f.camera.aspect-{w}/{h})<.001 &&
                  document.querySelector('#hud').getBoundingClientRect().right <= innerWidth &&
                  document.querySelector('#actions').getBoundingClientRect().right <= innerWidth &&
                  document.querySelector('#touch-controls').hidden !== {json.dumps(mobile)}"""), (w,h)
                if mobile:
                    point('#touch-stick')
                    point(action('interact'))
                    screenshot(f'facility-{w}')
                    tap(action('interact'))
                    closed()
                    ev('f.place(-3,0,-3)')
                    frames()
                    assert ev("document.querySelector('#interact-prompt').textContent.includes('Use')")
                    tap(action('interact'))
                    assert ev('!f.interactables.length')
                    if w == 390:
                        press('Escape')
                        frames()
                        frozen = ev('f.leaf()')
                        frames(4)
                        assert ev('f.leaf()') == frozen
                        press('Escape')
                    ev('new Promise(done=>{function wait(){if(f.leaf()>2.349)done(true);else requestAnimationFrame(wait)}wait()})')
                    assert ev('!f.blockers()')
                    reset()

            viewport(640, 400)
            frames()
            # Exercise collision at the clamped 50 ms tick, including airborne mantle probes.
            assert ev("""(async () => {
              const motion = await import('/src/player/motionState.js');
              const { tryMantle } = await import('/src/player/locomotion.js');
              const w = f.activeWorld.instance;
              const tick = (forward, strafe) => {
                f.updatePlayer(.05,0,{forward,strafe,sprinting:true},f.camera,w);
                w.update(.05,0,f.getRave(),f.ui);
              };
              for (const [x,y,z,dx,dz] of [
                [-3,1.6,-4.4,0,-1], [3.5,2.5,1,1,0],
                [4.4,0,-27.6,-1,-1], [15.6,0,-27.6,1,-1],
                [4.4,0,-20.4,-1,1], [15.6,0,-20.4,1,1],
                [10,0,-27.6,0,-1], [0,0,-5.5,0,-1],
              ]) {
                f.resetGame();
                f.place(x,y,z);
                f.camera.lookAt(f.controls.target);
                tick(-dz,dx);
                f.triggerJump();
                for (let i=0;i<7;i++) tick(-dz,dx);
                f.triggerJump();
                for (let i=0;i<4;i++) tick(-dz,dx);
                if (tryMantle()) return false;
                f.triggerDash();
                for (let i=0;i<20;i++) {
                  tick(-dz,dx);
                  if (z<-20 ? (f.p.x<4.35 || f.p.x>15.65 || f.p.z<-27.65 || f.p.z>-20.35)
                            : (f.p.z<-5.55 || f.p.x>5.65 || f.p.y>2.671)) return false;
                }
              }
              return true;
            })()""")
            reset()
            ev('f.place(10,0,-27.64)')
            frames()
            screenshot('facility-rail')
            ev('f.camera.position.set(10,1.15,-23);true')
            frames()
            screenshot('facility-up')
            assert saved == ev('JSON.stringify(localStorage)')
            print('Facility recovery, camera, touch and containment passed', flush=True)

            # Compare settled mounts after warming both render paths. Leave mid-slide.
            reset()
            ev('f.place(-3,0,-3)')
            frames()
            press('KeyT')
            frames(2)
            assert ev('f.leaf()>.75 && f.blockers()===1')
            counts = {}
            for cycle in range(6):
                for world_id in ('hub', 'facility'):
                    ev(f"f.switchWorld('{world_id}')")
                    if world_id == 'hub':
                        for _ in range(50):
                            if ev('f.boxColliders.length===5 && f.cylinderColliders.length===78'):
                                break
                            time.sleep(.05)
                    frames(4)
                    if world_id == 'facility':
                        closed()
                        assert ev('f.scene.fog.far===75 && f.controls.enabled')
                    else:
                        assert ev("""!f.scene.getObjectByName('Facility') && f.scene.fog.far!==75 &&
                          !f.interactables.some(i=>i.id==='facility-access') && !f.blockers()""")
                    if cycle:
                        call('HeapProfiler.collectGarbage')
                        sample = ev("""[f.boxColliders.length, f.cameraColliders.length,
                          f.interactables.length, f.scene.children.length, f.renderer.info.memory.geometries,
                          f.renderer.info.memory.textures, f.scene.fog.far, f.controls.enabled]""")
                        sample.append(call('Memory.getDOMCounters')['jsEventListeners'])
                        expected = counts.setdefault(world_id, sample)
                        if world_id == 'hub':
                            # The renderer uploads geometry on demand. Hub's mounted
                            # count can vary with visible props. The following facility
                            # sample still checks that Hub geometry was released.
                            assert expected[:4] == sample[:4] and expected[5:] == sample[5:], (world_id, expected, sample)
                        else:
                            assert expected == sample, (world_id, expected, sample)
            assert saved == ev('JSON.stringify(localStorage)')
            print('Facility switch samples:', counts, flush=True)
            for route, expected in [('world=unknown','hub'), ('world=arena','arena'),
                                    ('world=scifi','scifi'), ('world=outpost','outpost'),
                                    ('model=rebuilt','arena'), ('model=low-poly','arena')]:
                load_route(route, expected)
            assert not errors, f'Uncaught browser runtime exceptions: {errors}'
            assert not shader_errors, f'Shader validation errors: {shader_errors}'
            print('E2E browser verification PASSED:')
            print(json.dumps({
                'report': report, 'viewports': viewports, 'drawCalls': draw_calls,
                'renderer': gpu, 'frameTimes': frame_times,
                'usedHeapBytes': [memory_before.get('usedSize'), memory_after.get('usedSize')],
                'domCounters': [dom_before, dom_after],
            }, indent=2))
        finally:
            proc.terminate()
            proc.wait(timeout=10)
            srv.shutdown()
            srv.server_close()


if __name__ == '__main__':
    main()
