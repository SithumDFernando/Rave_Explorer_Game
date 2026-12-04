export const AURORA_GLB_URL = './assets/models/Project_Aurora_Draft.glb?v=3';
export const AURORA_SCALE = 1.5;

// Blender (bx East, by North, bz Up) -> Three.js Y-up (x: bx, y: bz, z: -by) scaled by AURORA_SCALE
export function bToThree(bx, by, bz) {
  return {
    x: bx * AURORA_SCALE,
    y: bz * AURORA_SCALE,
    z: -by * AURORA_SCALE,
  };
}

function camPt(bx, by, bz) {
  return [bx * AURORA_SCALE, bz * AURORA_SCALE, -by * AURORA_SCALE];
}

export const AURORA_LAYERS = [
  { id: '05_Roof_And_Facade', label: 'Roof & Facade' },
  { id: '04_L02_UpperFloor', label: 'L02 Upper Floor' },
  { id: '03_L01_GroundFloor', label: 'L01 Ground Floor' },
  { id: '02_B01_Basement', label: 'B01 Basement' },
  { id: '06_Interactive_Doors', label: 'Doors' },
  { id: '07_Props_And_Details', label: 'Machinery & Props' },
];

// Curated exterior + interior inspection viewpoints + safe Rave spawn points (auto-scaled)
export const AURORA_AREAS = [
  {
    id: 'exterior_front',
    name: 'Exterior Front',
    floor: 'EXT',
    camPos: camPt(48, -34, 22),
    camTarget: camPt(28, 18, 5),
    raveSpawn: { ...bToThree(27, -4.5, 0), yaw: Math.PI },
    hideLayers: [],
  },
  {
    id: 'cutaway_l02',
    name: 'Cutaway Overview (L02)',
    floor: 'L02',
    camPos: camPt(72, -24, 38),
    camTarget: camPt(30, 20, 5),
    raveSpawn: { ...bToThree(20, 20, 6), yaw: -Math.PI * 0.5 },
    hideLayers: ['05_Roof_And_Facade'],
  },
  {
    id: 'activation_chamber',
    name: 'Activation Chamber (L01)',
    floor: 'L01',
    camPos: camPt(11, 27, 13),
    camTarget: camPt(6, 33, 1.5),
    raveSpawn: { ...bToThree(6, 36.2, 0), yaw: 0 },
    hideLayers: ['05_Roof_And_Facade', '04_L02_UpperFloor'],
  },
  {
    id: 'central_atrium',
    name: 'Central Atrium (L01–L02)',
    floor: 'L01',
    camPos: camPt(34, 13, 15),
    camTarget: camPt(27, 20, 2.5),
    raveSpawn: { ...bToThree(27, 22.5, 0), yaw: 0 },
    hideLayers: ['05_Roof_And_Facade'],
  },
  {
    id: 'manufacturing_hall',
    name: 'Manufacturing Hall (L01)',
    floor: 'L01',
    camPos: camPt(56, 13, 16),
    camTarget: camPt(48, 25, 2.0),
    raveSpawn: { ...bToThree(40, 24, 0), yaw: -Math.PI * 0.5 },
    hideLayers: ['05_Roof_And_Facade'],
  },
  {
    id: 'botanical_gardens',
    name: 'Botanical Gardens (L02)',
    floor: 'L02',
    camPos: camPt(16, 14, 16),
    camTarget: camPt(8, 26, 7.5),
    raveSpawn: { ...bToThree(15.5, 21.5, 6), yaw: Math.PI * 0.5 },
    hideLayers: ['05_Roof_And_Facade'],
  },
  {
    id: 'security_control',
    name: 'Security Control (L02)',
    floor: 'L02',
    camPos: camPt(50, 3, 14),
    camTarget: camPt(43, 8, 7.0),
    raveSpawn: { ...bToThree(44, 5.5, 6), yaw: Math.PI },
    hideLayers: ['05_Roof_And_Facade'],
  },
  {
    id: 'basement_core',
    name: 'Power & AI Core (B01)',
    floor: 'B01',
    camPos: camPt(45, -1, 7),
    camTarget: camPt(35, 8, -3.5),
    raveSpawn: { ...bToThree(30, 15, -5), yaw: Math.PI },
    hideLayers: ['05_Roof_And_Facade', '04_L02_UpperFloor', '03_L01_GroundFloor'],
  },
];

// Interactive facility stations Rave can inspect/activate with [T]
export const AURORA_STATIONS = [
  {
    id: 'station_activation_pod',
    label: 'Inspect Activation Cradle',
    message: 'Activation Cradle: Primary diagnostic rig where Rave initialized.',
    color: 0x38bdf8,
    pos: bToThree(6, 32, 0.5),
    radius: 4.5,
  },
  {
    id: 'station_activation_console',
    label: 'Read Service Console',
    message: 'Service Console: Facility standby power active. Proceed east to Central Atrium.',
    color: 0x22d3ee,
    pos: bToThree(9.5, 31.5, 0.5),
    radius: 3.4,
  },
  {
    id: 'station_atrium_emblem',
    label: 'Scan Aurora Emblem',
    message: 'Project Aurora Emblem: Central research & robotics concourse.',
    color: 0xf59e0b,
    pos: bToThree(27, 19, 0.5),
    radius: 4.0,
  },
  {
    id: 'station_mfg_line',
    label: 'Inspect Assembly Line',
    message: 'Manufacturing Line: Automated chassis assembly paused in standby mode.',
    color: 0xfbbf24,
    pos: bToThree(46, 25, 0.5),
    radius: 4.5,
  },
  {
    id: 'station_l01_security',
    label: 'Check Security Terminal',
    message: 'Security Terminal: Stair A leads to Upper Observation & Control.',
    color: 0x38bdf8,
    pos: bToThree(44, 9, 0.5),
    radius: 3.6,
  },
  {
    id: 'station_garden_bench',
    label: 'Rest in Botanical Gardens',
    message: 'Forgotten Gardens: Filtered skylights keep this upper biosphere thriving.',
    color: 0x4ade80,
    pos: bToThree(12, 23, 6.5),
    radius: 3.6,
  },
  {
    id: 'station_research_archive',
    label: 'Query Research Archives',
    message: 'Restricted Archives: Project Aurora core blueprints & test logs stored.',
    color: 0x60a5fa,
    pos: bToThree(26, 31, 6.5),
    radius: 3.8,
  },
  {
    id: 'station_sec_control',
    label: 'Access Security Control',
    message: 'Security Control: All sector blast doors unlocked for exploration.',
    color: 0x38bdf8,
    pos: bToThree(44, 8.5, 6.5),
    radius: 3.8,
  },
  {
    id: 'station_power_reactor',
    label: 'Inspect Power Reactor',
    message: 'Power Systems (B01): Auxiliary thermal core running at steady output.',
    color: 0xf59e0b,
    pos: bToThree(30, 6, -4.5),
    radius: 4.4,
  },
  {
    id: 'station_ai_core',
    label: 'Interface with Intelligence Core',
    message: 'Intelligence Core (B01): Central facility AI telemetry online.',
    color: 0x22d3ee,
    pos: bToThree(42, 8, -4.5),
    radius: 4.4,
  },
];
