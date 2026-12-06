// =========================================================
// DATA: TOWERS & 3D CONNECTED APARTMENT FLOORPLAN
// =========================================================
const TOWERS = {
  vista: {
    badge: "VISTA TOWER",
    focusX: 16,
    focusY: 4,
    zoom: 1.18,
    levels: {
      12: { unit: "Residence 12B · 2 Bed · 1,840 sq ft", desc: "West-facing riverfront residence with sunset loggia and bespoke oak millwork." },
      18: { unit: "Residence 18B · 2 Bed · 1,920 sq ft", desc: "Elevated corner layout featuring floor-to-ceiling low-iron glass and private terrace." },
      26: { unit: "Penthouse 26B · 3 Bed · 3,100 sq ft", desc: "Full-floor sky sanctuary with wrap-around skyline vistas and private elevator foyer." }
    }
  },
  signature: {
    badge: "SIGNATURE TOWER",
    focusX: 0,
    focusY: 0,
    zoom: 1.12,
    levels: {
      12: { unit: "Residence 12A · 3 Bed · 2,380 sq ft", desc: "Expansive salon residence overlooking the illuminated waterfront promenade." },
      18: { unit: "Residence 18A · 3 Bed · 2,450 sq ft", desc: "Corner sky residence featuring wrap-around river views, private foyer, and double-height living gallery." },
      26: { unit: "Sky Villa 26A · 4 Bed · 4,200 sq ft", desc: "Crowning architectural residence with private dining gallery and panoramic 270° views." }
    }
  },
  horizon: {
    badge: "HORIZON TOWER",
    focusX: -16,
    focusY: 3,
    zoom: 1.18,
    levels: {
      12: { unit: "Residence 12C · 2 Bed · 1,790 sq ft", desc: "East-facing morning light residence with sculptural stone kitchen and study alcove." },
      18: { unit: "Residence 18C · 3 Bed · 2,290 sq ft", desc: "Refined waterfront layout balancing warm travertine interiors with panoramic harbor views." },
      26: { unit: "Penthouse 26C · 3 Bed · 3,450 sq ft", desc: "Private sky terrace residence with bespoke spa bath and architectural lighting." }
    }
  }
};

// 3D Room Bounding Boxes (1 unit = 1 meter)
const ROOMS = {
  living: {
    name: "Living & Dining",
    bounds: { minX: -4, maxX: 4, minZ: -3.5, maxZ: 3.5 },
    center: { x: 0, z: 0.4 },
    image: "images/room-living.jpg",
    mapX: 60,
    mapY: 45
  },
  kitchen: {
    name: "Kitchen & Dining Nook",
    bounds: { minX: -10, maxX: -4, minZ: -3, maxZ: 3 },
    center: { x: -7, z: 0 },
    image: "images/room-kitchen.jpg",
    mapX: 120,
    mapY: 45
  },
  hallway: {
    name: "Entrance Hallway",
    bounds: { minX: 4, maxX: 10, minZ: -1.2, maxZ: 2.2 },
    center: { x: 7, z: 0.5 },
    image: "https://images.unsplash.com/photo-1776993800059-3c9adeb67c19?fm=jpg&q=85&w=1800&auto=format&fit=crop",
    mapX: 120,
    mapY: 95
  },
  bathroom: {
    name: "Master Bathroom",
    bounds: { minX: 4.5, maxX: 9.5, minZ: -6.2, maxZ: -1.2 },
    center: { x: 7, z: -3.7 },
    image: "images/room-bathroom.jpg",
    mapX: 175,
    mapY: 45
  },
  bedroom: {
    name: "Master Bedroom",
    bounds: { minX: 10, maxX: 17, minZ: -2.7, maxZ: 3.7 },
    center: { x: 13.5, z: 0.5 },
    image: "https://images.unsplash.com/photo-1760573776062-7d2a7baeb49d?fm=jpg&q=85&w=1800&auto=format&fit=crop",
    mapX: 175,
    mapY: 95
  }
};

// Open 3D Doorways connecting rooms (used for wall collision pass-through & pathfinding)
const DOORWAYS = [
  { id: "door_living_kitchen", a: "living", b: "kitchen", x: -4, z: 0, axis: "x", width: 2.2, labelA: "To Kitchen →", labelB: "← To Living" },
  { id: "door_living_hall", a: "living", b: "hallway", x: 4, z: 0.5, axis: "x", width: 1.8, labelA: "Hallway Door →", labelB: "← Living Salon" },
  { id: "door_hall_bath", a: "hallway", b: "bathroom", x: 7, z: -1.2, axis: "z", width: 1.5, labelA: "Bathroom Door", labelB: "To Hallway" },
  { id: "door_hall_bed", a: "hallway", b: "bedroom", x: 10, z: 0.5, axis: "x", width: 1.6, labelA: "Master Bedroom →", labelB: "← Hallway" }
];

// =========================================================
// STATE
// =========================================================
const state = {
  view: "exterior",
  tower: "signature",
  level: 18,
  room: "living",
  autoRotate: false,
  flyingIn: false,
  ext: { panX: 0, panY: 0, zoom: 1.06, targetPanX: 0, targetPanY: 0, targetZoom: 1.06, dragging: false, startX: 0, startY: 0 },
  player: {
    x: 0,
    y: 1.65,
    z: 1.4,
    yaw: -Math.PI / 2, // Facing North (-Z)
    pitch: 0,
    targetYaw: -Math.PI / 2,
    targetPitch: 0,
    walkQueue: [], // Array of { x, z } waypoints to walk through step-by-step
    stepPhase: 0,
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    startYaw: 0,
    startPitch: 0
  },
  keys: {}
};

// =========================================================
// DOM ELEMENTS
// =========================================================
const exteriorView = document.getElementById("exteriorView");
const interiorView = document.getElementById("interiorView");
const exteriorStage = document.getElementById("exteriorStage");
const exteriorCanvas = document.getElementById("exteriorCanvas");
const flythroughOverlay = document.getElementById("flythroughOverlay");
const flythroughLabel = document.getElementById("flythroughLabel");

const interiorStage = document.getElementById("interiorStage");
const panoCanvas = document.getElementById("panoCanvas");
const hotspotsLayer = document.getElementById("hotspotsLayer");

const hudStatusLabel = document.getElementById("hudStatusLabel");
const hudRoomName = document.getElementById("hudRoomName");
const compassDeg = document.getElementById("compassDeg");
const compassDir = document.getElementById("compassDir");
const hudMeta = document.getElementById("hudMeta");
const hudResidenceTitle = document.getElementById("hudResidenceTitle");
const hudResidenceSpecs = document.getElementById("hudResidenceSpecs");
const mapFovCone = document.getElementById("mapFovCone");

const sideZoneLeft = document.getElementById("sideZoneLeft");
const sideZoneRight = document.getElementById("sideZoneRight");
const autoRotateBtn = document.getElementById("autoRotateBtn");
const scheduleModal = document.getElementById("scheduleModal");

// =========================================================
// EXTERIOR TOWER EXPLORER
// =========================================================
function selectTower(towerKey) {
  state.tower = towerKey;
  const t = TOWERS[towerKey];
  state.ext.targetPanX = t.focusX;
  state.ext.targetPanY = t.focusY;
  state.ext.targetZoom = t.zoom;

  document.querySelectorAll(".tower-btn").forEach((b) => b.classList.toggle("active", b.dataset.tower === towerKey));
  document.querySelectorAll(".tower-pin").forEach((p) => p.classList.toggle("active", p.dataset.tower === towerKey));
  updateResidenceCard();
}

function selectLevel(level) {
  state.level = Number(level);
  document.querySelectorAll(".level-pill").forEach((p) => p.classList.toggle("active", Number(p.dataset.level) === state.level));
  updateResidenceCard();
}

function updateResidenceCard() {
  const t = TOWERS[state.tower];
  const lvl = t.levels[state.level];
  document.getElementById("cardTowerBadge").textContent = t.badge;
  document.getElementById("cardLevel").textContent = `Level ${state.level}`;
  document.getElementById("cardUnit").textContent = lvl.unit;
  document.getElementById("cardDesc").textContent = lvl.desc;
}

document.querySelectorAll(".tower-btn, .tower-pin").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    selectTower(el.dataset.tower);
  });
});

document.querySelectorAll(".level-pill").forEach((el) => {
  el.addEventListener("click", () => selectLevel(el.dataset.level));
});

exteriorStage.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button")) return;
  state.ext.dragging = true;
  state.ext.startX = e.clientX;
  state.ext.startY = e.clientY;
});

exteriorStage.addEventListener("wheel", (e) => {
  e.preventDefault();
  state.ext.targetZoom = clamp(state.ext.targetZoom - e.deltaY * 0.0008, 1.0, 1.85);
}, { passive: false });

// =========================================================
// THREE.JS 3D APARTMENT BUILDER + SPLINE FLY-IN
// =========================================================
let scene, camera, renderer, floorMesh, walkRingMesh;
let splineCurve = null;
let splineProgress = 0;
const doorwayMarkers = [];
const texLoader = new THREE.TextureLoader();
texLoader.setCrossOrigin("anonymous");

function init3DApartment() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060911);
  scene.fog = new THREE.FogExp2(0x060911, 0.018);

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 150);

  renderer = new THREE.WebGLRenderer({ canvas: panoCanvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Warm Architectural Lighting
  scene.add(new THREE.AmbientLight(0xfff1dc, 1.05));
  const roomLights = [
    [0, 2.9, 0, 1.6],
    [-7, 2.9, 0, 1.5],
    [7, 2.9, 0.5, 1.3],
    [7, 2.9, -3.7, 1.4],
    [13.5, 2.9, 0.5, 1.5]
  ];
  roomLights.forEach(([x, y, z, intensity]) => {
    const pt = new THREE.PointLight(0xffdfb8, intensity, 16, 1.4);
    pt.position.set(x, y, z);
    scene.add(pt);
  });

  // Exterior Night Skyline Backdrop outside North Windows (-Z)
  const skyTex = texLoader.load("https://images.unsplash.com/photo-1762429648253-b8bc921c8b30?fm=jpg&q=80&w=2000&auto=format&fit=crop");
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const skyBackdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 26),
    new THREE.MeshBasicMaterial({ map: skyTex })
  );
  skyBackdrop.position.set(5, 4, -22);
  scene.add(skyBackdrop);

  // Continuous Apartment Floor (for raycast click-to-walk)
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xcbbba4, roughness: 0.72, metalness: 0.05 });
  floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(3.5, 0, -1.5);
  scene.add(floorMesh);

  // Target Floor Ring Indicator (shows where you clicked to walk)
  walkRingMesh = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.25, 32),
    new THREE.MeshBasicMaterial({ color: 0xebd0a3, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  walkRingMesh.rotation.x = -Math.PI / 2;
  walkRingMesh.position.y = 0.02;
  walkRingMesh.visible = false;
  scene.add(walkRingMesh);

  // Build each room's ceiling, real-photo walls, and open doorways
  buildAllRooms3D();
  buildDoorwayHotspots();

  window.addEventListener("resize", () => {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function buildAllRooms3D() {
  const H = 3.2;
  const ceilMat = new THREE.MeshStandardMaterial({ color: 0xeae3d8, roughness: 0.9 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a3423, roughness: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaec8e8,
    transparent: true,
    opacity: 0.16,
    roughness: 0.1,
    metalness: 0.1
  });

  function loadWallMat(imgPath, tint = 0xffffff) {
    const tex = texLoader.load(imgPath);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, color: tint, roughness: 0.75 });
  }

  function addWall(x, y, z, w, h, rotY, mat) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    scene.add(mesh);
  }

  // Helper to build a wall with a central doorway opening + 3D wooden doorframe
  function addWallWithDoor(cx, cz, totalLen, doorCenterOffset, doorW, doorH, axis, mat) {
    const half = totalLen / 2;
    const dLeft = doorCenterOffset - doorW / 2;
    const dRight = doorCenterOffset + doorW / 2;
    const seg1Len = dLeft + half;
    const seg2Len = half - dRight;

    const rot1 = axis === "x" ? Math.PI / 2 : 0;
    const rot2 = axis === "x" ? -Math.PI / 2 : Math.PI;

    // Left/Right wall segments (double-sided via two planes or DoubleSide)
    const dblMat = mat.clone();
    dblMat.side = THREE.DoubleSide;

    if (axis === "x") {
      if (seg1Len > 0.05) addWall(cx, H / 2, cz - half + seg1Len / 2, seg1Len, H, rot1, dblMat);
      if (seg2Len > 0.05) addWall(cx, H / 2, cz + half - seg2Len / 2, seg2Len, H, rot1, dblMat);
      // Header above door
      addWall(cx, doorH + (H - doorH) / 2, cz + doorCenterOffset, doorW, H - doorH, rot1, dblMat);

      // 3D Wooden Doorframe
      const jambGeo = new THREE.BoxGeometry(0.14, doorH, 0.1);
      const j1 = new THREE.Mesh(jambGeo, frameMat);
      j1.position.set(cx, doorH / 2, cz + dLeft);
      const j2 = new THREE.Mesh(jambGeo, frameMat);
      j2.position.set(cx, doorH / 2, cz + dRight);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, doorW + 0.2), frameMat);
      lintel.position.set(cx, doorH, cz + doorCenterOffset);
      scene.add(j1, j2, lintel);
    } else {
      if (seg1Len > 0.05) addWall(cx - half + seg1Len / 2, H / 2, cz, seg1Len, H, rot2, dblMat);
      if (seg2Len > 0.05) addWall(cx + half - seg2Len / 2, H / 2, cz, seg2Len, H, rot2, dblMat);
      addWall(cx + doorCenterOffset, doorH + (H - doorH) / 2, cz, doorW, H - doorH, rot2, dblMat);

      const jambGeo = new THREE.BoxGeometry(0.1, doorH, 0.14);
      const j1 = new THREE.Mesh(jambGeo, frameMat);
      j1.position.set(cx + dLeft, doorH / 2, cz);
      const j2 = new THREE.Mesh(jambGeo, frameMat);
      j2.position.set(cx + dRight, doorH / 2, cz);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.2, 0.1, 0.16), frameMat);
      lintel.position.set(cx + doorCenterOffset, doorH, cz);
      scene.add(j1, j2, lintel);
    }
  }

  function addCeiling(cx, cz, w, d) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilMat);
    c.rotation.x = Math.PI / 2;
    c.position.set(cx, H, cz);
    scene.add(c);
  }

  // 1. LIVING & DINING (x: -4..4, z: -3.5..3.5)
  const livingMat = loadWallMat(ROOMS.living.image);
  addCeiling(0, 0, 8, 7);
  // North panoramic glass window
  addWall(0, H / 2, -3.5, 8, H, 0, glassMat);
  // South wall
  addWall(0, H / 2, 3.5, 8, H, Math.PI, livingMat);
  // West wall with Kitchen doorway (z=0, w=2.2)
  addWallWithDoor(-4, 0, 7, 0, 2.2, 2.5, "x", livingMat);
  // East wall with Hallway doorway (z=0.5, w=1.8)
  addWallWithDoor(4, 0, 7, 0.5, 1.8, 2.5, "x", livingMat);

  // 2. KITCHEN (x: -10..-4, z: -3..3)
  const kitchenMat = loadWallMat(ROOMS.kitchen.image);
  addCeiling(-7, 0, 6, 6);
  addWall(-10, H / 2, 0, 6, H, Math.PI / 2, kitchenMat);
  addWall(-7, H / 2, -3, 6, H, 0, kitchenMat);
  addWall(-7, H / 2, 3, 6, H, Math.PI, kitchenMat);
  // Kitchen marble island
  const island = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.92, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xe6dfd5, roughness: 0.35 })
  );
  island.position.set(-7.2, 0.46, 0.9);
  scene.add(island);

  // 3. ENTRANCE HALLWAY (x: 4..10, z: -1.2..2.2)
  const hallMat = loadWallMat(ROOMS.hallway.image);
  addCeiling(7, 0.5, 6, 3.4);
  addWall(7, H / 2, 2.2, 6, H, Math.PI, hallMat);
  // North wall with Bathroom doorway (x=7, w=1.5)
  addWallWithDoor(7, -1.2, 6, 0, 1.5, 2.45, "z", hallMat);
  // East wall with Bedroom doorway (z=0.5, w=1.6)
  addWallWithDoor(10, 0.5, 3.4, 0, 1.6, 2.45, "x", hallMat);

  // 4. MASTER BATHROOM (x: 4.5..9.5, z: -6.2..-1.2)
  const bathMat = loadWallMat(ROOMS.bathroom.image);
  addCeiling(7, -3.7, 5, 5);
  addWall(7, H / 2, -6.2, 5, H, 0, bathMat);
  addWall(4.5, H / 2, -3.7, 5, H, Math.PI / 2, bathMat);
  addWall(9.5, H / 2, -3.7, 5, H, -Math.PI / 2, bathMat);

  // 5. MASTER BEDROOM (x: 10..17, z: -2.7..3.7)
  const bedMat = loadWallMat(ROOMS.bedroom.image);
  addCeiling(13.5, 0.5, 7, 6.4);
  addWall(17, H / 2, 0.5, 6.4, H, -Math.PI / 2, bedMat);
  addWall(13.5, H / 2, 3.7, 7, H, Math.PI, bedMat);
  // North bedroom glass window
  addWall(13.5, H / 2, -2.7, 7, H, 0, glassMat);
}

function buildDoorwayHotspots() {
  hotspotsLayer.innerHTML = "";
  doorwayMarkers.length = 0;

  DOORWAYS.forEach((d) => {
    const btn = document.createElement("button");
    btn.className = "hotspot";
    btn.innerHTML = `
      <span class="hotspot-ring"></span>
      <span class="hotspot-tag">${d.labelA}</span>
    `;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      // Walk to the room on the OTHER side of this doorway!
      const current = state.room;
      const targetRoom = current === d.a ? d.b : d.a;
      walkToRoom(targetRoom);
    });
    hotspotsLayer.appendChild(btn);

    doorwayMarkers.push({
      door: d,
      el: btn,
      pos3D: new THREE.Vector3(d.x, 1.15, d.z)
    });
  });
}

// =========================================================
// SPLINE FLY-IN & WALKING PATHFINDER
// =========================================================
document.getElementById("takeTourBtn").addEventListener("click", enterInteriorTour);

function enterInteriorTour() {
  if (!renderer) init3DApartment();
  const t = TOWERS[state.tower];
  flythroughLabel.textContent = `Flying into ${t.badge} · Level ${state.level}`;

  state.ext.targetZoom = 2.9;
  state.ext.targetPanY = -6;
  flythroughOverlay.classList.add("active");

  setTimeout(() => {
    state.view = "interior";
    document.body.classList.add("in-interior");
    exteriorView.classList.remove("active");
    interiorView.classList.add("active");

    hudMeta.textContent = `${state.tower.toUpperCase()} · LEVEL ${state.level} · SHOW RESIDENCE`;
    const unitLetter = state.tower === "vista" ? "B" : state.tower === "horizon" ? "C" : "A";
    hudResidenceTitle.textContent = `Residence ${state.level}${unitLetter}`;
    hudResidenceSpecs.textContent = t.levels[state.level].unit.replace(/^Residence \w+ · /, "");

    // CatmullRomCurve3 Spline Fly-In through the 18th-floor glass window!
    splineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.3, -15),
      new THREE.Vector3(0, 1.85, -6.5),
      new THREE.Vector3(0, 1.7, -1.8),
      new THREE.Vector3(0, 1.65, 1.4)
    ]);
    splineProgress = 0;
    state.flyingIn = true;
    state.player.walkQueue = [];
    state.player.yaw = Math.PI / 2; // Looking into apartment (+Z) initially
    state.player.targetYaw = Math.PI / 2;
  }, 450);

  setTimeout(() => {
    flythroughOverlay.classList.remove("active");
  }, 950);
}

function returnToExterior() {
  state.view = "exterior";
  document.body.classList.remove("in-interior");
  state.autoRotate = false;
  autoRotateBtn.classList.remove("active");
  interiorView.classList.remove("active");
  exteriorView.classList.add("active");
  selectTower(state.tower);
}

document.getElementById("backToTowersBtn").addEventListener("click", returnToExterior);
document.getElementById("brandHome").addEventListener("click", returnToExterior);

// BFS shortest path across connected doorways so you ALWAYS walk through doors!
function walkToRoom(targetRoomKey) {
  if (!ROOMS[targetRoomKey] || state.flyingIn) return;
  const startRoom = state.room;
  if (startRoom === targetRoomKey) {
    const c = ROOMS[targetRoomKey].center;
    state.player.walkQueue = [{ x: c.x, z: c.z }];
    return;
  }

  // BFS over DOORWAYS graph
  const queue = [[startRoom, []]];
  const visited = new Set([startRoom]);
  let doorSequence = null;

  while (queue.length > 0) {
    const [curr, path] = queue.shift();
    if (curr === targetRoomKey) {
      doorSequence = path;
      break;
    }
    for (const d of DOORWAYS) {
      const next = d.a === curr ? d.b : d.b === curr ? d.a : null;
      if (next && !visited.has(next)) {
        visited.add(next);
        queue.push([next, [...path, d]]);
      }
    }
  }

  if (!doorSequence) return;

  const waypoints = [];
  let prevRoom = startRoom;
  for (const d of doorSequence) {
    // Approach point just before door, then pass through door, then inside next room
    waypoints.push({ x: d.x, z: d.z });
    const nextRoom = d.a === prevRoom ? d.b : d.a;
    prevRoom = nextRoom;
  }
  const dest = ROOMS[targetRoomKey].center;
  waypoints.push({ x: dest.x, z: dest.z });

  state.player.walkQueue = waypoints;
  hudStatusLabel.textContent = `WALKING TO ${ROOMS[targetRoomKey].name.toUpperCase()}...`;
}

// =========================================================
// WALL COLLISION & ROOM BOUNDING-BOX DETECTION
// =========================================================
function isPointInsideApartment(x, z) {
  const pad = 0.38;
  for (const key in ROOMS) {
    const b = ROOMS[key].bounds;
    if (x >= b.minX + pad && x <= b.maxX - pad && z >= b.minZ + pad && z <= b.maxZ - pad) {
      return true;
    }
  }
  // Allow passing through open doorways!
  for (const d of DOORWAYS) {
    const halfW = d.width / 2 - 0.25;
    if (d.axis === "x") {
      if (Math.abs(x - d.x) <= 0.55 && Math.abs(z - d.z) <= halfW) return true;
    } else {
      if (Math.abs(z - d.z) <= 0.55 && Math.abs(x - d.x) <= halfW) return true;
    }
  }
  return false;
}

function detectCurrentRoom(x, z) {
  for (const key in ROOMS) {
    const b = ROOMS[key].bounds;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      if (state.room !== key) {
        state.room = key;
        hudRoomName.textContent = ROOMS[key].name;
        document.querySelectorAll(".room-pill, .map-node").forEach((el) => {
          el.classList.toggle("active", el.dataset.room === key);
        });
      }
      return;
    }
  }
}

// =========================================================
// MOUSE / TOUCH CLICK-TO-WALK + 360° LOOK + OPTIONAL WASD
// =========================================================
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

interiorStage.addEventListener("pointerdown", (e) => {
  if (e.target.closest("button") || e.target.closest(".minimap-widget")) return;
  state.autoRotate = false;
  autoRotateBtn.classList.remove("active");
  state.player.dragging = true;
  state.player.moved = false;
  state.player.startX = e.clientX;
  state.player.startY = e.clientY;
  state.player.startYaw = state.player.targetYaw;
  state.player.startPitch = state.player.targetPitch;
});

window.addEventListener("pointermove", (e) => {
  if (state.view === "exterior") {
    if (state.ext.dragging) {
      const dx = (e.clientX - state.ext.startX) * 0.08;
      const dy = (e.clientY - state.ext.startY) * 0.08;
      state.ext.startX = e.clientX;
      state.ext.startY = e.clientY;
      state.ext.targetPanX = clamp(state.ext.targetPanX + dx, -28, 28);
      state.ext.targetPanY = clamp(state.ext.targetPanY + dy, -16, 16);
    } else {
      const nx = (e.clientX / window.innerWidth - 0.5) * -4;
      const ny = (e.clientY / window.innerHeight - 0.5) * -3;
      const t = TOWERS[state.tower];
      state.ext.targetPanX = t.focusX + nx;
      state.ext.targetPanY = t.focusY + ny;
    }
  }

  if (state.view === "interior" && state.player.dragging) {
    const dx = e.clientX - state.player.startX;
    const dy = e.clientY - state.player.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) state.player.moved = true;
    state.player.targetYaw = state.player.startYaw - dx * 0.0045;
    state.player.targetPitch = clamp(state.player.startPitch - dy * 0.0035, -0.65, 0.65);
  }
});

window.addEventListener("pointerup", () => {
  state.ext.dragging = false;
  state.player.dragging = false;
});

// Click anywhere on floor to walk there, OR click left/right edge to turn 360°!
interiorStage.addEventListener("click", (e) => {
  if (e.target.closest("button") || e.target.closest(".minimap-widget") || state.player.moved || state.flyingIn) return;

  // Raycast onto the 3D floor plane
  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  const hits = raycaster.intersectObject(floorMesh);
  if (hits.length > 0) {
    const pt = hits[0].point;
    // Find which room the clicked floor point belongs to
    for (const key in ROOMS) {
      const b = ROOMS[key].bounds;
      if (pt.x >= b.minX && pt.x <= b.maxX && pt.z >= b.minZ && pt.z <= b.maxZ) {
        walkRingMesh.position.set(pt.x, 0.02, pt.z);
        walkRingMesh.visible = true;

        if (key === state.room) {
          state.player.walkQueue = [{ x: pt.x, z: pt.z }];
          hudStatusLabel.textContent = "WALKING · 360° VIEW";
        } else {
          // Walk through connected doorways into that room, then to the exact clicked spot!
          walkToRoom(key);
          state.player.walkQueue[state.player.walkQueue.length - 1] = { x: pt.x, z: pt.z };
        }
        return;
      }
    }
  }

  // Fallback: clicking upper left/right sky turns camera toward that side
  const rx = e.clientX / window.innerWidth;
  if (rx < 0.4) state.player.targetYaw -= 0.7;
  else if (rx > 0.6) state.player.targetYaw += 0.7;
});

sideZoneLeft.addEventListener("click", (e) => {
  e.stopPropagation();
  state.autoRotate = false;
  autoRotateBtn.classList.remove("active");
  state.player.targetYaw -= Math.PI / 3;
});

sideZoneRight.addEventListener("click", (e) => {
  e.stopPropagation();
  state.autoRotate = false;
  autoRotateBtn.classList.remove("active");
  state.player.targetYaw += Math.PI / 3;
});

autoRotateBtn.addEventListener("click", () => {
  state.autoRotate = !state.autoRotate;
  autoRotateBtn.classList.toggle("active", state.autoRotate);
});

// Room pills & Mini-Map nodes WALK you step-by-step through doorways!
document.querySelectorAll(".room-pill, .map-node").forEach((el) => {
  el.addEventListener("click", () => {
    walkToRoom(el.dataset.room);
  });
});

// Optional WASD / Arrow support (never required!)
window.addEventListener("keydown", (e) => { state.keys[e.code] = true; });
window.addEventListener("keyup", (e) => { state.keys[e.code] = false; });

// =========================================================
// SCHEDULE MODAL & TOP NAV
// =========================================================
document.getElementById("scheduleBtn").addEventListener("click", () => scheduleModal.classList.add("open"));
document.getElementById("closeScheduleBtn").addEventListener("click", () => scheduleModal.classList.remove("open"));
scheduleModal.addEventListener("click", (e) => {
  if (e.target === scheduleModal) scheduleModal.classList.remove("open");
});

document.getElementById("scheduleForm").addEventListener("submit", (e) => {
  e.preventDefault();
  e.target.style.display = "none";
  document.getElementById("formSuccess").style.display = "block";
});

document.querySelectorAll(".nav-link").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
    if (link.dataset.section === "residences") {
      enterInteriorTour();
    } else if (state.view !== "exterior") {
      returnToExterior();
    }
  });
});

// =========================================================
// HUD PROJECTION & MAIN ANIMATION LOOP
// =========================================================
function updateDoorwayHotspots() {
  if (!camera) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const camDir = new THREE.Vector3();
  camera.getWorldDirection(camDir);

  doorwayMarkers.forEach(({ door, el, pos3D }) => {
    // Update label contextually based on which side of the door you are on
    const tag = el.querySelector(".hotspot-tag");
    if (tag) {
      tag.textContent = state.room === door.a ? door.labelA : door.labelB;
    }

    const toSpot = pos3D.clone().sub(camera.position);
    const dist = toSpot.length();
    if (dist > 14 || dist < 0.7) {
      el.classList.add("hidden-behind");
      return;
    }

    const dot = camDir.dot(toSpot.normalize());
    if (dot <= 0.2) {
      el.classList.add("hidden-behind");
      return;
    }

    const projected = pos3D.clone().project(camera);
    el.classList.remove("hidden-behind");
    el.style.left = `${(projected.x * 0.5 + 0.5) * w}px`;
    el.style.top = `${(-projected.y * 0.5 + 0.5) * h}px`;
  });
}

function updateCompassAndMinimap() {
  const deg = ((Math.round((state.player.yaw * 180) / Math.PI) + 90) % 360 + 360) % 360;
  compassDeg.textContent = `${deg}°`;

  let dir = "Facing North Skyline";
  if (deg >= 45 && deg < 135) dir = "Facing East Suite";
  else if (deg >= 135 && deg < 225) dir = "Facing South Gallery";
  else if (deg >= 225 && deg < 315) dir = "Facing West Kitchen";
  compassDir.textContent = dir;

  const r = ROOMS[state.room];
  if (r && mapFovCone) {
    mapFovCone.setAttribute("transform", `translate(${r.mapX},${r.mapY}) rotate(${deg})`);
  }
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function normalizeAngleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

let lastTime = performance.now();

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  // Exterior camera
  const e = state.ext;
  e.panX += (e.targetPanX - e.panX) * 0.08;
  e.panY += (e.targetPanY - e.panY) * 0.08;
  e.zoom += (e.targetZoom - e.zoom) * 0.08;
  exteriorCanvas.style.transform = `translate3d(${e.panX}px, ${e.panY}px, 0) scale(${e.zoom})`;

  // Interior 3D First-Person Walkthrough
  if (state.view === "interior" && renderer && camera) {
    const p = state.player;

    if (state.flyingIn && splineCurve) {
      splineProgress += dt * 0.65;
      if (splineProgress >= 1) {
        state.flyingIn = false;
        p.x = 0;
        p.z = 1.4;
        p.yaw = -Math.PI / 2;
        p.targetYaw = -Math.PI / 2;
      } else {
        const pt = splineCurve.getPoint(splineProgress);
        camera.position.copy(pt);
        camera.lookAt(0, 1.5, 4);
      }
    } else {
      // 1. Click-to-Walk Path Following with Natural Turning & Head Bobbing
      let isWalking = false;
      if (p.walkQueue.length > 0) {
        const target = p.walkQueue[0];
        const dx = target.x - p.x;
        const dz = target.z - p.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.16) {
          p.walkQueue.shift();
          if (p.walkQueue.length === 0) {
            walkRingMesh.visible = false;
            hudStatusLabel.textContent = "WALKING TOUR · 360° VIEW";
          }
        } else {
          isWalking = true;
          const speed = 2.6 * dt;
          p.x += (dx / dist) * Math.min(speed, dist);
          p.z += (dz / dist) * Math.min(speed, dist);

          // Smoothly face walking direction unless user is actively dragging
          if (!p.dragging) {
            const desiredYaw = Math.atan2(dz, dx);
            p.targetYaw = p.yaw + normalizeAngleDiff(p.yaw, desiredYaw) * 0.18;
          }
        }
      }

      // 2. Optional WASD with Wall Collision
      const moveSpeed = 3.0 * dt;
      let moveX = 0;
      let moveZ = 0;
      if (state.keys["KeyW"] || state.keys["ArrowUp"]) {
        moveX += Math.cos(p.yaw) * moveSpeed;
        moveZ += Math.sin(p.yaw) * moveSpeed;
      }
      if (state.keys["KeyS"] || state.keys["ArrowDown"]) {
        moveX -= Math.cos(p.yaw) * moveSpeed;
        moveZ -= Math.sin(p.yaw) * moveSpeed;
      }
      if (state.keys["KeyA"]) {
        moveX += Math.sin(p.yaw) * moveSpeed;
        moveZ -= Math.cos(p.yaw) * moveSpeed;
      }
      if (state.keys["KeyD"]) {
        moveX -= Math.sin(p.yaw) * moveSpeed;
        moveZ += Math.cos(p.yaw) * moveSpeed;
      }
      if (moveX !== 0 || moveZ !== 0) {
        p.walkQueue = [];
        walkRingMesh.visible = false;
        isWalking = true;
        if (isPointInsideApartment(p.x + moveX, p.z)) p.x += moveX;
        if (isPointInsideApartment(p.x, p.z + moveZ)) p.z += moveZ;
      }

      // 3. Auto-rotate or smooth look damping
      if (state.autoRotate && !p.dragging && !isWalking) {
        p.targetYaw += 0.35 * dt;
      }
      p.yaw += normalizeAngleDiff(p.yaw, p.targetYaw) * 0.12;
      p.pitch += (p.targetPitch - p.pitch) * 0.12;

      // Subtle human head-bob while walking
      if (isWalking) p.stepPhase += dt * 9.5;
      const bobY = isWalking ? Math.sin(p.stepPhase) * 0.035 : 0;

      camera.position.set(p.x, p.y + bobY, p.z);
      camera.lookAt(
        p.x + Math.cos(p.yaw) * Math.cos(p.pitch),
        p.y + bobY + Math.sin(p.pitch),
        p.z + Math.sin(p.yaw) * Math.cos(p.pitch)
      );

      detectCurrentRoom(p.x, p.z);
    }

    renderer.render(scene, camera);
    updateDoorwayHotspots();
    updateCompassAndMinimap();
  }

  requestAnimationFrame(animate);
}

// Initialize
selectTower("signature");
animate(performance.now());
