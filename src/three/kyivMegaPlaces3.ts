import * as THREE from 'three';
import type { ShopItem } from '../types/scene';
import type { KyivTextureLibrary } from './textures';
import type { BoxCollider } from './worldTerrain';

export interface MegaPlaces3Params {
  grp: THREE.Group;
  colliders: BoxCollider[];
  shopZones: {
    x: number;
    y: number;
    z: number;
    radius: number;
    info: { shopId: string; title: string; cashierName: string; items: ShopItem[] };
  }[];
  disposables: { dispose: () => void }[];
  textures: KyivTextureLibrary;
  registerLight: (
    x: number,
    y: number,
    z: number,
    color: number,
    intensity: number,
    distance: number,
    decay?: number,
    phase?: number,
  ) => void;
  mats: {
    snowMat: THREE.Material;
    plazaMat: THREE.Material;
    graniteMat: THREE.Material;
    darkIronMat: THREE.Material;
    brickMat: THREE.Material;
    warmWoodMat: THREE.Material;
    goldMat: THREE.Material;
    marbleFloorMat: THREE.Material;
    warmGlassMat: THREE.Material;
    lampBulbMat: THREE.Material;
  };
  addPine: (x: number, y: number, z: number, scale?: number) => void;
  addLamp: (x: number, y: number, z: number, dist?: number) => void;
  addBench: (x: number, y: number, z: number, rotY?: number) => void;
  makeSignMat: (
    title: string,
    subtitle: string,
    bg: string,
    fg: string,
    accent: string,
    scale?: number,
  ) => THREE.MeshStandardMaterial;
}

export interface MegaPlaces3Handle {
  update: (elapsedSec: number) => void;
}

export function buildKyivMegaPlaces3(params: MegaPlaces3Params): MegaPlaces3Handle {
  const {
    grp,
    colliders,
    shopZones,
    disposables,
    textures,
    registerLight,
    mats,
    addPine,
    addLamp,
    addBench,
    makeSignMat,
  } = params;

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const makeMat = (p: THREE.MeshStandardMaterialParameters) => track(new THREE.MeshStandardMaterial(p));

  const whiteStucco = makeMat({ map: textures.stuccoWhite, color: 0xf4f1ea, roughness: 0.78 });
  const thatchMat = makeMat({ map: textures.woodTimber, color: 0xc29b61, roughness: 0.94 });
  const greenCupolaMat = makeMat({ map: textures.copperPatina, color: 0x2f855a, roughness: 0.48, metalness: 0.25 });
  const concreteMat = makeMat({ map: textures.concretePanel, bumpMap: textures.concreteBump, bumpScale: 0.06, color: 0xd1d5db, roughness: 0.85 });
  const darkGalleryMat = makeMat({ map: textures.steelTruss, color: 0x111827, roughness: 0.35, metalness: 0.72 });
  const plazaOffsetMat = makeMat({ map: textures.cobblestoneSnow, bumpMap: textures.cobbleBump, bumpScale: 0.04, color: 0xd6d3d1, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const iceLakeMat = makeMat({ map: textures.koiIceWater, color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.22, roughness: 0.14, metalness: 0.28 });
  const neonPink = makeMat({ color: 0xf472b6, emissive: 0xec4899, emissiveIntensity: 2.0, roughness: 0.2 });
  const neonCyan = makeMat({ color: 0x7dd3fc, emissive: 0x06b6d4, emissiveIntensity: 2.0, roughness: 0.2 });
  const neonGold = makeMat({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.9, roughness: 0.22 });
  const neonViolet = makeMat({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 2.0, roughness: 0.2 });
  const smokeMat = makeMat({ color: 0xe2e8f0, transparent: true, opacity: 0.45, depthWrite: false });

  const windmillBlades: THREE.Group[] = [];
  const holoSculptures: THREE.Object3D[] = [];
  const cabinSmoke: Array<{ m: THREE.Mesh; bx: number; bz: number; by: number; phase: number }> = [];

  // =========================================================================
  // 1. ПИРОГІВ — OPEN-AIR MUSEUM (center: -238, -665, y=0.14)
  //    3 spinning wooden windmills, wooden church, 4 cottages & varenyky fair!
  // =========================================================================
  const pgX = -238;
  const pgZ = -665;
  const pgGround = new THREE.Mesh(track(new THREE.BoxGeometry(118, 0.8, 108)), mats.snowMat);
  pgGround.position.set(pgX, -0.32, pgZ);
  pgGround.receiveShadow = true;
  const pgPath = new THREE.Mesh(track(new THREE.BoxGeometry(92, 0.16, 10)), plazaOffsetMat);
  pgPath.position.set(pgX + 10, 0.08, pgZ + 12);
  // Connector walkway east toward Ocean Plaza boulevard (-126, -655)
  const pgLink = new THREE.Mesh(track(new THREE.BoxGeometry(92, 0.16, 8.5)), plazaOffsetMat);
  pgLink.position.set(-158, 0.08, -655);
  grp.add(pgGround, pgPath, pgLink);

  // 3 Iconic Spinning Wooden Windmills!
  [[-32, -24, 1.1], [-10, -34, 1.25], [16, -28, 1.0]].forEach(([ox, oz, sc], idx) => {
    const mx = pgX + ox;
    const mz = pgZ + oz;
    const tower = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4 * sc, 2.7 * sc, 9.5 * sc, 8)), mats.warmWoodMat);
    tower.position.set(mx, 4.75 * sc, mz);
    tower.castShadow = true;
    const cap = new THREE.Mesh(track(new THREE.ConeGeometry(2.1 * sc, 2.4 * sc, 8)), thatchMat);
    cap.position.set(mx, 10.6 * sc, mz);
    const bladeGrp = new THREE.Group();
    bladeGrp.position.set(mx, 7.6 * sc, mz + 1.8 * sc);
    for (let b = 0; b < 4; b++) {
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.32 * sc, 5.4 * sc, 0.14 * sc)), mats.warmWoodMat);
      arm.position.y = 2.7 * sc;
      const sail = new THREE.Mesh(track(new THREE.BoxGeometry(1.1 * sc, 3.8 * sc, 0.06 * sc)), whiteStucco);
      sail.position.set(0.55 * sc, 3.2 * sc, 0.06 * sc);
      const bPivot = new THREE.Group();
      bPivot.rotation.z = b * Math.PI * 0.5 + idx * 0.4;
      bPivot.add(arm, sail);
      bladeGrp.add(bPivot);
    }
    grp.add(tower, cap, bladeGrp);
    windmillBlades.push(bladeGrp);
    colliders.push({ minX: mx - 2.4, maxX: mx + 2.4, minZ: mz - 2.4, maxZ: mz + 2.4 });
  });

  // Traditional Wooden Church with Golden Dome
  const chX = pgX + 34;
  const chZ = pgZ - 14;
  const chBody = new THREE.Mesh(track(new THREE.BoxGeometry(10, 7.2, 12)), mats.warmWoodMat);
  chBody.position.set(chX, 3.6, chZ);
  const chTier = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 4.6, 3.8, 8)), mats.warmWoodMat);
  chTier.position.set(chX, 9.0, chZ);
  const chDome = new THREE.Mesh(track(new THREE.SphereGeometry(2.6, 12, 10)), mats.goldMat);
  chDome.position.set(chX, 11.8, chZ);
  const chCross = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 2.2, 0.2)), mats.goldMat);
  chCross.position.set(chX, 15.0, chZ);
  grp.add(chBody, chTier, chDome, chCross);
  colliders.push({ minX: chX - 5.2, maxX: chX + 5.2, minZ: chZ - 6.2, maxZ: chZ + 6.2 });

  // 4 Painted Ukrainian Хати (thatched-roof winter cottages)
  [[-36, 14, 0], [-12, 26, Math.PI], [12, 28, Math.PI], [34, 22, -Math.PI * 0.5]].forEach(([ox, oz, ry]) => {
    const cg = new THREE.Group();
    cg.position.set(pgX + ox, 0.08, pgZ + oz);
    cg.rotation.y = ry;
    const walls = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 3.6, 6.2)), whiteStucco);
    walls.position.y = 1.8;
    const win = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 1.3, 6.35)), mats.warmGlassMat);
    win.position.y = 1.9;
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(6.6, 3.2, 4)), thatchMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.18, 1, 0.9);
    roof.position.y = 5.1;
    const chimney = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 2.0, 0.75)), whiteStucco);
    chimney.position.set(1.8, 5.2, -0.8);
    cg.add(walls, win, roof, chimney);
    grp.add(cg);
    const sm = new THREE.Mesh(track(new THREE.SphereGeometry(0.55, 7, 6)), smokeMat);
    grp.add(sm);
    cabinSmoke.push({ m: sm, bx: pgX + ox + 1.8, bz: pgZ + oz - 0.8, by: 6.4, phase: ox * 0.1 });
  });

  // Pirogovo Sign & Varenyky Fair Stall Shop!
  const pgSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(11.6, 1.6, 0.32)),
    makeSignMat('МУЗЕЙ «ПИРОГІВ»', 'Вітряки · Хати · Ярмарок вареників', '#451a03', '#fef3c7', '#f59e0b', 0.65),
  );
  pgSign.position.set(pgX + 26, 4.4, pgZ + 12);
  grp.add(pgSign);
  const pgStall = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 3.2, 4.2)), mats.warmWoodMat);
  pgStall.position.set(pgX + 2, 1.6, pgZ + 2);
  grp.add(pgStall);
  shopZones.push({
    x: pgX + 2,
    y: 0.14,
    z: pgZ + 7.2,
    radius: 5.5,
    info: {
      shopId: 'pirogovo_fair',
      title: 'Ярмарок у Пирогові · Варенична',
      cashierName: 'Господиня Ганна',
      items: [
        { id: 'pg_varen', name: 'Вареники з вишнею та сметаною', price: 110, hpRestore: 48, kind: 'food' },
        { id: 'pg_uzvar', name: 'Гарячий узвар із сухофруктів', price: 60, hpRestore: 32, kind: 'drink' },
        { id: 'pg_borsch', name: 'Український борщ у хлібі', price: 140, hpRestore: 58, kind: 'food' },
      ],
    },
  });
  for (let i = -3; i <= 3; i++) {
    addPine(pgX + i * 16, 0.08, pgZ - 46, 1.25 + (Math.abs(i) % 2) * 0.25);
    if (i % 2 === 0) addLamp(pgX + i * 14, 0.08, pgZ + 16, 26);
  }
  addBench(pgX - 4, 0.12, pgZ + 16, 0);
  addBench(pgX + 12, 0.12, pgZ + 16, 0);
  registerLight(pgX + 2, 5.2, pgZ + 12, 0xfde68a, 3.4, 40, 1.15, 0.2);

  // =========================================================================
  // 2. БАБИН ЯР & КИРИЛІВСЬКА ЦЕРКВА (center: -302, 368, y=0.14)
  // =========================================================================
  const byX = -302;
  const byZ = 368;
  const byGround = new THREE.Mesh(track(new THREE.BoxGeometry(92, 0.6, 86)), mats.snowMat);
  byGround.position.set(byX, -0.22, byZ);
  byGround.receiveShadow = true;
  const byAlley = new THREE.Mesh(track(new THREE.BoxGeometry(10, 0.16, 72)), plazaOffsetMat);
  byAlley.position.set(byX - 18, 0.08, byZ);
  grp.add(byGround, byAlley);

  // Memorial Stone Arc & Flame Monument
  const memBase = new THREE.Mesh(track(new THREE.CylinderGeometry(7.2, 8.0, 0.9, 16)), mats.graniteMat);
  memBase.position.set(byX - 18, 0.48, byZ - 14);
  const memObelisk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 1.4, 14.5, 6)), mats.darkIronMat);
  memObelisk.position.set(byX - 18, 8.0, byZ - 14);
  const memRing = new THREE.Mesh(track(new THREE.TorusGeometry(4.6, 0.35, 10, 28, Math.PI)), mats.goldMat);
  memRing.position.set(byX - 18, 1.0, byZ - 14);
  const memFlame = new THREE.Mesh(track(new THREE.ConeGeometry(0.65, 1.6, 8)), neonGold);
  memFlame.position.set(byX - 18, 1.8, byZ - 9.4);
  grp.add(memBase, memObelisk, memRing, memFlame);
  registerLight(byX - 18, 3.0, byZ - 9.4, 0xfbbf24, 3.2, 30, 1.2, 0.5);

  // Ancient 12th-century Kirillivska Church (white stucco + emerald cupola + gold cross!)
  const kcX = byX + 20;
  const kcZ = byZ + 6;
  const kcBody = new THREE.Mesh(track(new THREE.BoxGeometry(18, 11.5, 22)), whiteStucco);
  kcBody.position.set(kcX, 5.75, kcZ);
  kcBody.castShadow = true;
  const kcDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(3.8, 4.0, 6.2, 12)), whiteStucco);
  kcDrum.position.set(kcX, 14.6, kcZ);
  const kcDome = new THREE.Mesh(track(new THREE.SphereGeometry(4.1, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)), greenCupolaMat);
  kcDome.position.set(kcX, 17.6, kcZ);
  const kcCross = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 3.2, 0.24)), mats.goldMat);
  kcCross.position.set(kcX, 22.8, kcZ);
  const kcDoor = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 5.2, 0.45)), mats.warmWoodMat);
  kcDoor.position.set(kcX, 2.6, kcZ + 11.1);
  const bySign = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.2, 1.5, 0.3)),
    makeSignMat('БАБИН ЯР · КИРИЛІВСЬКА ЦЕРКВА', 'Меморіальний парк · XII століття', '#0f172a', '#fef3c7', '#34d399', 0.65),
  );
  bySign.position.set(byX - 2, 3.8, byZ + 32);
  grp.add(kcBody, kcDrum, kcDome, kcCross, kcDoor, bySign);
  colliders.push({ minX: kcX - 9.2, maxX: kcX + 9.2, minZ: kcZ - 11.2, maxZ: kcZ + 11.2 });
  [-24, -4, 16].forEach((oz) => {
    addLamp(byX - 12, 0.08, byZ + oz, 26);
    addLamp(byX - 24, 0.08, byZ + oz, 26);
    addPine(byX - 34, 0.08, byZ + oz, 1.25);
    addPine(byX + 36, 0.08, byZ + oz, 1.3);
  });
  addBench(byX - 11, 0.1, byZ + 4, -Math.PI * 0.5);
  addBench(byX - 25, 0.1, byZ + 4, Math.PI * 0.5);

  // =========================================================================
  // 3. ГОЛОСІЇВСЬКИЙ ЛІС (center: 48, -695, dense pines, 2 lakes, колиба!)
  // =========================================================================
  const glX = 48;
  const glZ = -695;
  const glGround = new THREE.Mesh(track(new THREE.BoxGeometry(144, 0.6, 132)), mats.snowMat);
  glGround.position.set(glX, -0.22, glZ);
  glGround.receiveShadow = true;
  // Wide snowy trail connecting west straight to Ocean Plaza Boulevard (-53, -640)
  const glLink = new THREE.Mesh(track(new THREE.BoxGeometry(92, 0.16, 10)), plazaOffsetMat);
  glLink.position.set(-18, 0.08, -660);
  // Two frozen glistening lakes + wooden footbridge!
  const lake1 = new THREE.Mesh(track(new THREE.CylinderGeometry(18, 19, 0.18, 20)), iceLakeMat);
  lake1.scale.set(1.25, 1, 0.85);
  lake1.position.set(glX - 20, 0.09, glZ + 12);
  const lake2 = new THREE.Mesh(track(new THREE.CylinderGeometry(14, 15, 0.18, 18)), iceLakeMat);
  lake2.position.set(glX + 28, 0.09, glZ - 14);
  const lakeBridge = new THREE.Mesh(track(new THREE.BoxGeometry(14, 0.28, 4.2)), mats.warmWoodMat);
  lakeBridge.position.set(glX + 4, 0.24, glZ - 2);
  lakeBridge.rotation.y = -0.4;
  grp.add(glGround, glLink, lake1, lake2, lakeBridge);

  // Dense winter evergreen pine forest encircling the lakes!
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = 42 + (i % 3) * 10;
    const px = glX + Math.cos(a) * r * 1.1;
    const pz = glZ + Math.sin(a) * r * 0.95;
    addPine(px, 0.08, pz, 1.3 + (i % 4) * 0.28);
  }
  // Cozy Wooden Forest Колиба (Cabin Café) with warm chimney smoke!
  const klX = glX + 8;
  const klZ = glZ + 38;
  const klBody = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 4.6, 8.2)), mats.warmWoodMat);
  klBody.position.set(klX, 2.3, klZ);
  const klWin = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 2.0, 8.4)), mats.warmGlassMat);
  klWin.position.set(klX, 2.2, klZ);
  const klRoof = new THREE.Mesh(track(new THREE.ConeGeometry(8.8, 3.6, 4)), thatchMat);
  klRoof.rotation.y = Math.PI * 0.25;
  klRoof.scale.set(1.18, 1, 0.92);
  klRoof.position.set(klX, 6.2, klZ);
  const glSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(10.8, 1.5, 0.3)),
    makeSignMat('ГОЛОСІЇВСЬКИЙ ЛІС', 'Озера · Сосни · Лісова Колиба', '#064e3b', '#ecfdf5', '#34d399', 0.65),
  );
  glSign.position.set(klX, 4.8, klZ - 4.6);
  grp.add(klBody, klWin, klRoof, glSign);
  const klSmoke = new THREE.Mesh(track(new THREE.SphereGeometry(0.6, 7, 6)), smokeMat);
  grp.add(klSmoke);
  cabinSmoke.push({ m: klSmoke, bx: klX + 2.4, bz: klZ, by: 7.4, phase: 2.1 });
  registerLight(klX, 3.6, klZ - 6, 0xfdba74, 3.6, 36, 1.15, 0.3);
  addLamp(glX - 24, 0.08, glZ + 32, 26);
  addLamp(glX + 24, 0.08, glZ + 22, 26);
  addBench(glX - 8, 0.1, glZ + 30, 0);
  shopZones.push({
    x: klX,
    y: 0.1,
    z: klZ - 6.8,
    radius: 5.5,
    info: {
      shopId: 'holosiiv_kolyba',
      title: 'Голосіївська Колиба у лісі',
      cashierName: 'Лісник Остап',
      items: [
        { id: 'hl_banosh', name: 'Карпатський банош з бринзою', price: 145, hpRestore: 56, kind: 'food' },
        { id: 'hl_tea', name: 'Хвойний чай з медом та імбиром', price: 65, hpRestore: 38, kind: 'drink' },
      ],
    },
  });

  // =========================================================================
  // 4. ПІНЧУК АРТ ЦЕНТР (center: -10, -278, near Bessarabska — open neon gallery!)
  // =========================================================================
  const paX = -10;
  const paZ = -278;
  const paFloor = new THREE.Mesh(track(new THREE.BoxGeometry(16, 0.24, 16)), mats.marbleFloorMat);
  paFloor.position.set(paX, 0.12, paZ);
  paFloor.receiveShadow = true;
  // Hollow modern gallery shell with wide open south/east entrance
  const paBack = new THREE.Mesh(track(new THREE.BoxGeometry(16, 9.2, 0.7)), darkGalleryMat);
  paBack.position.set(paX, 4.6, paZ - 7.65);
  const paSideW = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 9.2, 16)), darkGalleryMat);
  paSideW.position.set(paX - 7.65, 4.6, paZ);
  const paSideE = paSideW.clone();
  paSideE.position.x = paX + 7.65;
  const paFrontW = new THREE.Mesh(track(new THREE.BoxGeometry(5.0, 9.2, 0.7)), darkGalleryMat);
  paFrontW.position.set(paX - 5.5, 4.6, paZ + 7.65);
  const paFrontE = paFrontW.clone();
  paFrontE.position.x = paX + 5.5;
  const paRoof = new THREE.Mesh(track(new THREE.BoxGeometry(16.6, 0.8, 16.6)), darkGalleryMat);
  paRoof.position.set(paX, 9.4, paZ);
  const paTrim = new THREE.Mesh(track(new THREE.BoxGeometry(16.8, 0.28, 16.8)), neonPink);
  paTrim.position.set(paX, 9.0, paZ);
  const paSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(10.6, 1.35, 0.28)),
    makeSignMat('PinchukArtCentre', 'Сучасне мистецтво · Неонові зали', '#09090b', '#fdf4ff', '#ec4899', 0.65),
  );
  paSign.position.set(paX, 7.6, paZ + 8.2);
  grp.add(paFloor, paBack, paSideW, paSideE, paFrontW, paFrontE, paRoof, paTrim, paSign);

  // Interactive Neon Rainbow Portal Arches + Rotating Holographic Sculpture inside!
  [neonPink, neonCyan, neonViolet, neonGold].forEach((nm, ni) => {
    const arc = new THREE.Mesh(track(new THREE.TorusGeometry(2.6, 0.14, 8, 24, Math.PI)), nm);
    arc.position.set(paX, 0.24, paZ - 5.0 + ni * 2.2);
    grp.add(arc);
  });
  const holo = new THREE.Mesh(track(new THREE.TorusKnotGeometry(1.15, 0.22, 48, 8)), neonCyan);
  holo.position.set(paX, 3.6, paZ - 1.0);
  const holoOuter = new THREE.Mesh(track(new THREE.OctahedronGeometry(2.1, 0)), makeMat({ color: 0xf472b6, wireframe: true, emissive: 0xec4899, emissiveIntensity: 1.5 }));
  holoOuter.position.set(paX, 3.6, paZ - 1.0);
  grp.add(holo, holoOuter);
  holoSculptures.push(holo, holoOuter);
  registerLight(paX, 4.2, paZ, 0xec4899, 3.6, 26, 1.1, 0.1);
  registerLight(paX, 4.2, paZ - 2, 0x06b6d4, 2.8, 22, 1.1, 0.6);
  colliders.push(
    { minX: paX - 8.1, maxX: paX - 7.1, minZ: paZ - 8.1, maxZ: paZ + 8.1 },
    { minX: paX + 7.1, maxX: paX + 8.1, minZ: paZ - 8.1, maxZ: paZ + 8.1 },
    { minX: paX - 8.1, maxX: paX + 8.1, minZ: paZ - 8.1, maxZ: paZ - 7.1 },
  );

  // =========================================================================
  // 5. ЖИТНІЙ РИНОК НА ПОДІЛІ (center: -56, 200, iconic wave roof & open market!)
  // =========================================================================
  const zhX = -56;
  const zhZ = 200;
  const zhFloor = new THREE.Mesh(track(new THREE.BoxGeometry(28, 0.28, 22)), mats.marbleFloorMat);
  zhFloor.position.set(zhX, 0.14, zhZ);
  zhFloor.receiveShadow = true;
  // Open-front brutalist concrete market hall with glass east entrance toward Kontraktova
  const zhBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 8.2, 22)), concreteMat);
  zhBack.position.set(zhX - 13.6, 4.1, zhZ);
  const zhSideN = new THREE.Mesh(track(new THREE.BoxGeometry(28, 8.2, 0.9)), concreteMat);
  zhSideN.position.set(zhX, 4.1, zhZ + 10.6);
  const zhSideS = zhSideN.clone();
  zhSideS.position.z = zhZ - 10.6;
  // Iconic sweeping concave "hanging wave" roof of Zhytniy Market!
  const waveShape = new THREE.Shape();
  waveShape.moveTo(-14.5, 8.2);
  waveShape.quadraticCurveTo(0, 6.2, 14.5, 10.2);
  waveShape.lineTo(14.5, 11.4);
  waveShape.quadraticCurveTo(0, 7.4, -14.5, 9.4);
  waveShape.closePath();
  const zhRoof = new THREE.Mesh(track(new THREE.ExtrudeGeometry(waveShape, { depth: 23.6, bevelEnabled: false })), concreteMat);
  zhRoof.position.set(zhX, 0, zhZ - 11.8);
  const zhSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 1.6, 11.2)),
    makeSignMat('ЖИТНІЙ РИНОК', 'Поділ · Свіжі продукти & Випічка', '#7c2d12', '#fef3c7', '#fb923c', 0.65),
  );
  zhSign.position.set(zhX + 14.3, 8.2, zhZ);
  grp.add(zhFloor, zhBack, zhSideN, zhSideS, zhRoof, zhSign);

  // Bustling interior market stalls (Honey, Cheese, Pastries, Flowers)
  [
    [-8, -6, 0xfacc15, 'МЕД & ГОРІХИ'],
    [-8, 6, 0xfb923c, 'СИРИ'],
    [2, -6, 0xf472b6, 'КВІТИ'],
    [2, 6, 0x22c55e, 'ФЕРМЕРСЬКЕ'],
  ].forEach(([ox, oz, col, label]) => {
    const cnt = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 1.25, 2.2)), mats.warmWoodMat);
    cnt.position.set(zhX + (ox as number), 0.72, zhZ + (oz as number));
    const ban = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 1.0, 0.22)),
      makeSignMat(label as string, 'Свіже сьогодні', '#1c1917', '#fef3c7', `#${(col as number).toString(16).padStart(6, '0')}`, 0.7),
    );
    ban.position.set(zhX + (ox as number), 3.3, zhZ + (oz as number));
    grp.add(cnt, ban);
  });
  registerLight(zhX + 2, 6.2, zhZ, 0xfde68a, 3.6, 30, 1.1, 0.2);
  colliders.push(
    { minX: zhX - 14.1, maxX: zhX - 13.1, minZ: zhZ - 11.1, maxZ: zhZ + 11.1 },
    { minX: zhX - 14.1, maxX: zhX + 14.1, minZ: zhZ + 10.1, maxZ: zhZ + 11.1 },
    { minX: zhX - 14.1, maxX: zhX + 14.1, minZ: zhZ - 11.1, maxZ: zhZ - 10.1 },
  );
  shopZones.push({
    x: zhX + 4,
    y: 0.2,
    z: zhZ,
    radius: 7.5,
    info: {
      shopId: 'zhytniy_market',
      title: 'Житній ринок · Поділ',
      cashierName: 'Продавчиня Оля',
      items: [
        { id: 'zh_honey', name: 'Баночка липового меду (подарунок)', price: 120, hpRestore: 42, kind: 'food' },
        { id: 'zh_pie', name: 'Гарячий пиріжок з маком та яблуком', price: 55, hpRestore: 35, kind: 'food' },
        { id: 'zh_tea', name: 'Чай з чебрецем', price: 45, hpRestore: 28, kind: 'drink' },
      ],
    },
  });

  return {
    update: (elapsedSec) => {
      // Spin Pirogovo wooden windmills!
      for (let i = 0; i < windmillBlades.length; i++) {
        windmillBlades[i].rotation.z = elapsedSec * (0.45 + i * 0.08);
      }
      // Rotate PinchukArtCentre holographic sculptures
      for (let i = 0; i < holoSculptures.length; i++) {
        holoSculptures[i].rotation.y = elapsedSec * (i === 0 ? 0.9 : -0.65);
        holoSculptures[i].rotation.x = Math.sin(elapsedSec * 0.7) * 0.35;
      }
      // Chimney smoke rising from Pirogovo cottages & Holosiiv forest cabin
      for (let i = 0; i < cabinSmoke.length; i++) {
        const s = cabinSmoke[i];
        const rise = (elapsedSec * 1.4 + s.phase) % 4.5;
        s.m.position.set(s.bx + Math.sin(elapsedSec + s.phase) * 0.5, s.by + rise, s.bz);
        s.m.scale.setScalar(0.75 + rise * 0.25);
      }
    },
  };
}
