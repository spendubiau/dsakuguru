import * as THREE from 'three';
import {
  ChestNameplateController,
  VisorFaceController,
  createBuolSongketTexture,
  createContactShadowTexture,
  type RobotCharacterId,
} from './robotTextures';
import type { RobotCostumeMode } from '../components/RobotStage3D';

export interface RobotHandRig {
  wrist: THREE.Group;
  fingers: THREE.Group[];
  gripAnchor: THREE.Object3D;
}

export interface RobotArmRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  hand: RobotHandRig;
}

export interface RobotUnitMaterials {
  primary: THREE.Material;
  secondary: THREE.Material;
  pearl: THREE.Material;
  titanium: THREE.Material;
  darkJoint: THREE.Material;
  accentGlow: THREE.Material;
  goldAccent: THREE.Material;
}

export interface SharedRobotFactoryResources {
  sharedTorsoGeo: THREE.LatheGeometry;
  contactShadowTexture: THREE.Texture;
  buolYellowTunicTex: THREE.Texture;
  buolBlackSarungTex: THREE.Texture;
  buolGoldSashTex: THREE.Texture;
  buolBlackVelvetMat: THREE.MeshStandardMaterial;
  buolYellowSilkMat: THREE.MeshStandardMaterial;
  buolBlackGoldSarungMat: THREE.MeshStandardMaterial;
  buolGoldSashMat: THREE.MeshStandardMaterial;
  buolRoyalGoldMat: THREE.Material;
  buolGoldPearlMat: THREE.Material;
  buolRubyGemMat: THREE.Material;
  visorGlassOuterMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface TugRobotRig {
  id: RobotCharacterId;
  stageGroup: THREE.Group;
  robotRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: RobotArmRig;
  rightArm: RobotArmRig;
  antennaPivots: THREE.Group[];
  eqBarMeshes: THREE.Mesh[];
  eqBarMaterials: THREE.MeshStandardMaterial[];
  shadowPlane: THREE.Mesh;
  shadowPlaneMat: THREE.MeshBasicMaterial;
  visorController: VisorFaceController;
  chestPlateController: ChestNameplateController;
  buolCostumeParts: THREE.Object3D[];
  modernOnlyParts: THREE.Object3D[];
  setCostumeMode: (mode: RobotCostumeMode) => void;
  dispose: () => void;
}

function makeGlossyMaterial(opts: {
  color: number;
  metalness: number;
  roughness: number;
  emissive?: number;
  emissiveIntensity?: number;
}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: opts.color,
    metalness: opts.metalness,
    roughness: Math.max(0.08, opts.roughness * 0.92),
    envMapIntensity: 1.05,
    ...(opts.emissive !== undefined ? { emissive: opts.emissive } : {}),
    ...(opts.emissiveIntensity !== undefined
      ? { emissiveIntensity: opts.emissiveIntensity }
      : {}),
  });
}

/**
 * Exact rounded capsule-styled LatheGeometry torso used on the main screen.
 */
function createRoundedTorsoGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.295, 0.18),
    new THREE.Vector2(0.325, 0.31),
    new THREE.Vector2(0.32, 0.44),
    new THREE.Vector2(0.27, 0.55),
    new THREE.Vector2(0.18, 0.61),
    new THREE.Vector2(0.11, 0.63),
  ];
  return new THREE.LatheGeometry(pts, 36);
}

/**
 * Shared Kabupaten Buol traditional attire textures, PBR materials, and contact shadow.
 */
export function createSharedRobotFactoryResources(maxAniso: number): SharedRobotFactoryResources {
  const sharedTorsoGeo = createRoundedTorsoGeometry();
  const contactShadowTexture = createContactShadowTexture();

  const buolYellowTunicTex = createBuolSongketTexture(maxAniso, 'yellow_gold_tunic');
  const buolBlackSarungTex = createBuolSongketTexture(maxAniso, 'black_gold_sarung');
  const buolGoldSashTex = createBuolSongketTexture(maxAniso, 'gold_sash');
  buolBlackSarungTex.repeat.set(2, 1);
  buolYellowTunicTex.repeat.set(2, 1);
  buolGoldSashTex.repeat.set(3, 1);

  const buolBlackVelvetMat = new THREE.MeshStandardMaterial({
    color: 0x09090d,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });

  const buolYellowSilkMat = new THREE.MeshStandardMaterial({
    map: buolYellowTunicTex,
    roughness: 0.42,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  const buolBlackGoldSarungMat = new THREE.MeshStandardMaterial({
    map: buolBlackSarungTex,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.28,
    side: THREE.DoubleSide,
  });

  const buolGoldSashMat = new THREE.MeshStandardMaterial({
    map: buolGoldSashTex,
    roughness: 0.34,
    metalness: 0.46,
    side: THREE.DoubleSide,
  });

  const buolRoyalGoldMat = makeGlossyMaterial({
    color: 0xfbbf24,
    emissive: 0xb45309,
    emissiveIntensity: 0.2,
    metalness: 0.88,
    roughness: 0.18,
  });

  const buolGoldPearlMat = makeGlossyMaterial({
    color: 0xfef08a,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    metalness: 0.9,
    roughness: 0.11,
  });

  const buolRubyGemMat = makeGlossyMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.35,
    metalness: 0.25,
    roughness: 0.12,
  });

  const visorGlassOuterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.07,
    roughness: 0.06,
    metalness: 0.05,
    depthWrite: false,
  });

  return {
    sharedTorsoGeo,
    contactShadowTexture,
    buolYellowTunicTex,
    buolBlackSarungTex,
    buolGoldSashTex,
    buolBlackVelvetMat,
    buolYellowSilkMat,
    buolBlackGoldSarungMat,
    buolGoldSashMat,
    buolRoyalGoldMat,
    buolGoldPearlMat,
    buolRubyGemMat,
    visorGlassOuterMat,
    dispose: () => {
      sharedTorsoGeo.dispose();
      contactShadowTexture.dispose();
      buolYellowTunicTex.dispose();
      buolBlackSarungTex.dispose();
      buolGoldSashTex.dispose();
      buolBlackVelvetMat.dispose();
      buolYellowSilkMat.dispose();
      buolBlackGoldSarungMat.dispose();
      buolGoldSashMat.dispose();
      buolRoyalGoldMat.dispose();
      buolGoldPearlMat.dispose();
      buolRubyGemMat.dispose();
      visorGlassOuterMat.dispose();
    },
  };
}

function createMaterialsForCharacter(charId: RobotCharacterId): RobotUnitMaterials {
  const isJora = charId === 'jora';
  return {
    primary: makeGlossyMaterial({
      color: isJora ? 0xdb2777 : 0x133688, // Glossy Rose-Pink vs Royal Cobalt
      metalness: isJora ? 0.34 : 0.46,
      roughness: isJora ? 0.16 : 0.17,
    }),
    secondary: makeGlossyMaterial({
      color: isJora ? 0xf472b6 : 0x2563eb, // Sakura Pink vs Vibrant Sapphire
      metalness: isJora ? 0.28 : 0.38,
      roughness: 0.19,
    }),
    pearl: makeGlossyMaterial({
      color: isJora ? 0xfff1f5 : 0xe6eef9, // Warm Pearl-Blush vs Pearl-White
      metalness: 0.15,
      roughness: 0.18,
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: isJora ? 0xc4a7b5 : 0x8ea0b8,
      metalness: 0.84,
      roughness: 0.24,
    }),
    darkJoint: new THREE.MeshStandardMaterial({
      color: isJora ? 0x3b1227 : 0x1a2640,
      metalness: 0.28,
      roughness: 0.62,
    }),
    accentGlow: new THREE.MeshStandardMaterial({
      color: isJora ? 0xfbcfe8 : 0x7dd3fc,
      emissive: isJora ? 0xec4899 : 0x06b6d4,
      emissiveIntensity: 1.85,
      roughness: 0.15,
      metalness: 0.15,
    }),
    goldAccent: makeGlossyMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.22,
      metalness: 0.82,
      roughness: 0.18,
    }),
  };
}

function buildModernCuteArm(side: -1 | 1, mats: RobotUnitMaterials): RobotArmRig {
  const shoulder = new THREE.Group();

  const shoulderSocket = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 14), mats.darkJoint);
  shoulder.add(shoulderSocket);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.primary
  );
  shoulderCap.position.set(side * 0.028, 0.024, 0);
  shoulderCap.rotation.z = -side * 0.42;
  shoulderCap.castShadow = true;
  shoulder.add(shoulderCap);

  const shoulderRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.114, 0.012, 10, 24, Math.PI * 1.15),
    mats.pearl
  );
  shoulderRing.position.set(side * 0.028, 0.018, 0);
  shoulderRing.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
  shoulder.add(shoulderRing);

  const shoulderGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.118, 0.006, 8, 24, Math.PI * 0.9),
    mats.accentGlow
  );
  shoulderGlow.position.set(side * 0.028, 0.02, 0.008);
  shoulderGlow.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
  shoulder.add(shoulderGlow);

  const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 10, 18), mats.pearl);
  upperArm.position.set(side * 0.018, -0.155, 0);
  upperArm.castShadow = true;
  shoulder.add(upperArm);

  const bicepBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.09, 20),
    mats.secondary
  );
  bicepBand.position.set(side * 0.018, -0.155, 0);
  shoulder.add(bicepBand);

  const elbow = new THREE.Group();
  elbow.position.set(side * 0.018, -0.285, 0);
  shoulder.add(elbow);

  const elbowBall = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 14), mats.titanium);
  elbow.add(elbowBall);

  const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.145, 10, 18), mats.primary);
  forearm.position.set(0, -0.145, 0);
  forearm.castShadow = true;
  elbow.add(forearm);

  const wristCuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.009, 10, 24),
    mats.accentGlow
  );
  wristCuff.position.set(0, -0.235, 0);
  wristCuff.rotation.x = Math.PI * 0.5;
  elbow.add(wristCuff);

  const wrist = new THREE.Group();
  wrist.position.set(0, -0.275, 0);
  elbow.add(wrist);

  const wristSphere = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), mats.darkJoint);
  wrist.add(wristSphere);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 14), mats.pearl);
  palm.scale.set(1.02, 0.96, 0.62);
  palm.position.set(0, -0.052, 0);
  palm.castShadow = true;
  wrist.add(palm);

  const palmPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.012, 16),
    mats.accentGlow
  );
  palmPad.rotation.x = Math.PI * 0.5;
  palmPad.position.set(0, -0.052, 0.032);
  wrist.add(palmPad);

  // Invisible anchor inside the cupped palm where the 3D rope threads cleanly through
  const gripAnchor = new THREE.Object3D();
  gripAnchor.position.set(0, -0.068, 0.048);
  wrist.add(gripAnchor);

  const fingers: THREE.Group[] = [];

  const thumb = new THREE.Group();
  thumb.position.set(-side * 0.054, -0.042, 0.012);
  thumb.rotation.z = side * 0.58;
  const thumbTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.032, 6, 10), mats.secondary);
  thumbTip.position.set(0, -0.022, 0);
  thumb.add(thumbTip);
  wrist.add(thumb);
  fingers.push(thumb);

  const fingerSpecs = [
    { x: -side * 0.034, y: -0.095, len: 0.034 },
    { x: -side * 0.011, y: -0.102, len: 0.038 },
    { x: side * 0.012, y: -0.099, len: 0.035 },
    { x: side * 0.034, y: -0.091, len: 0.027 },
  ];

  for (const spec of fingerSpecs) {
    const fGroup = new THREE.Group();
    fGroup.position.set(spec.x, spec.y, 0.002);

    const fBase = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.011, spec.len * 0.6, 6, 10),
      mats.pearl
    );
    fBase.position.set(0, -spec.len * 0.35, 0);
    fGroup.add(fBase);

    const fTip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0105, spec.len * 0.55, 6, 10),
      mats.primary
    );
    fTip.position.set(0, -spec.len * 0.92, 0.004);
    fTip.rotation.x = 0.2;
    fGroup.add(fTip);

    wrist.add(fGroup);
    fingers.push(fGroup);
  }

  return {
    shoulder,
    elbow,
    hand: { wrist, fingers, gripAnchor },
  };
}

/**
 * Builds the EXACT 3D JOE or JORA model from RobotStage3D.tsx (complete with VisorFaceController,
 * ChestNameplateController, articulated arms/legs/5-finger hands, and full Busana Adat Buol & Modern mode).
 */
export function buildExactTugRobotRig(
  charId: RobotCharacterId,
  maxAniso: number,
  shared: SharedRobotFactoryResources,
  initialCostumeMode: RobotCostumeMode = 'adat_buol'
): TugRobotRig {
  const isJora = charId === 'jora';
  const mats = createMaterialsForCharacter(charId);

  const stageGroup = new THREE.Group();

  // Ground contact shadow directly beneath the boots
  const shadowPlaneMat = new THREE.MeshBasicMaterial({
    map: shared.contactShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.54,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.92), shadowPlaneMat);
  shadowPlane.rotation.x = -Math.PI * 0.5;
  shadowPlane.position.y = 0.005;
  stageGroup.add(shadowPlane);

  const robotRoot = new THREE.Group();
  robotRoot.position.y = 0;
  stageGroup.add(robotRoot);

  // Legs
  const buildCuteLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.165, 0.84, 0);

    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 14), mats.darkJoint);
    legGroup.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.17, 10, 18), mats.pearl);
    thigh.position.set(0, -0.17, 0);
    thigh.castShadow = true;
    legGroup.add(thigh);

    const thighPad = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), mats.secondary);
    thighPad.scale.set(0.45, 1.3, 0.85);
    thighPad.position.set(side * 0.075, -0.17, 0);
    legGroup.add(thighPad);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 14), mats.titanium);
    knee.position.set(0, -0.355, 0);
    legGroup.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), mats.primary);
    kneeCap.scale.set(0.95, 0.95, 0.55);
    kneeCap.position.set(0, -0.355, 0.052);
    legGroup.add(kneeCap);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.21, 10, 20), mats.primary);
    shin.position.set(0, -0.56, 0);
    shin.castShadow = true;
    legGroup.add(shin);

    const ankleRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.01, 10, 24),
      mats.accentGlow
    );
    ankleRing.rotation.x = Math.PI * 0.5;
    ankleRing.position.set(0, -0.69, 0);
    legGroup.add(ankleRing);

    const bootUpper = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      mats.primary
    );
    bootUpper.scale.set(0.86, 0.95, 1.38);
    bootUpper.position.set(0, -0.815, 0.05);
    bootUpper.castShadow = true;
    legGroup.add(bootUpper);

    const bootSole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.102, 0.108, 0.032, 22),
      mats.pearl
    );
    bootSole.scale.set(0.92, 1, 1.38);
    bootSole.position.set(0, -0.824, 0.05);
    legGroup.add(bootSole);

    const bootToeGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.098, 0.008, 10, 24, Math.PI * 0.65),
      mats.accentGlow
    );
    bootToeGlow.rotation.set(Math.PI * 0.5, 0, -Math.PI * 0.82);
    bootToeGlow.position.set(0, -0.79, 0.09);
    legGroup.add(bootToeGlow);

    return legGroup;
  };

  const leftLeg = buildCuteLeg(-1);
  const rightLeg = buildCuteLeg(1);
  robotRoot.add(leftLeg);
  robotRoot.add(rightLeg);

  // Pelvis
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.225, 24, 16), mats.pearl);
  pelvis.scale.set(1.06, 0.62, 0.88);
  pelvis.position.set(0, 0.86, 0);
  pelvis.castShadow = true;
  robotRoot.add(pelvis);

  const buolCostumeParts: THREE.Object3D[] = [];
  const modernOnlyParts: THREE.Object3D[] = [];

  if (isJora) {
    const peplumGroup = new THREE.Group();
    const peplumSkirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.305, 0.16, 32, 1, true),
      mats.secondary
    );
    peplumSkirt.position.set(0, 0.835, 0);
    peplumSkirt.castShadow = true;
    peplumGroup.add(peplumSkirt);

    const peplumHem = new THREE.Mesh(
      new THREE.TorusGeometry(0.305, 0.011, 10, 32),
      mats.pearl
    );
    peplumHem.rotation.x = Math.PI * 0.5;
    peplumHem.position.set(0, 0.758, 0);
    peplumGroup.add(peplumHem);
    robotRoot.add(peplumGroup);
    modernOnlyParts.push(peplumGroup);
  }

  const waistRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.022, 10, 28),
    mats.primary
  );
  waistRing.rotation.x = Math.PI * 0.5;
  waistRing.position.set(0, 0.93, 0);
  robotRoot.add(waistRing);

  const beltGem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), mats.goldAccent);
  beltGem.scale.set(1.3, 0.85, 0.55);
  beltGem.position.set(0, 0.93, 0.21);
  robotRoot.add(beltGem);

  // Torso
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.95, 0);
  robotRoot.add(torsoGroup);

  const chestShell = new THREE.Mesh(shared.sharedTorsoGeo, mats.primary);
  chestShell.scale.set(1.04, 1.0, 0.86);
  chestShell.castShadow = true;
  torsoGroup.add(chestShell);

  const collarWrap = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.034, 12, 32),
    mats.pearl
  );
  collarWrap.rotation.x = Math.PI * 0.45;
  collarWrap.position.set(0, 0.57, 0.02);
  torsoGroup.add(collarWrap);

  const collarAccentLine = new THREE.Mesh(
    new THREE.TorusGeometry(0.195, 0.008, 10, 32),
    mats.accentGlow
  );
  collarAccentLine.rotation.x = Math.PI * 0.45;
  collarAccentLine.position.set(0, 0.565, 0.025);
  torsoGroup.add(collarAccentLine);

  const backPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.16, 10, 18), mats.pearl);
  backPod.scale.set(1.25, 1.0, 0.65);
  backPod.position.set(0, 0.34, -0.25);
  backPod.castShadow = true;
  torsoGroup.add(backPod);

  const backPodGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.012, 10, 24),
    mats.accentGlow
  );
  backPodGlow.position.set(0, 0.34, -0.34);
  torsoGroup.add(backPodGlow);

  const chestPlateController = new ChestNameplateController(maxAniso, charId);
  const emblemMat = new THREE.MeshBasicMaterial({
    map: chestPlateController.texture,
    toneMapped: false,
  });

  const emblemFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.23, 0.1), mats.pearl);
  emblemFrame.position.set(0, 0.34, 0.27);
  torsoGroup.add(emblemFrame);

  const emblemPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.338, 0.208), emblemMat);
  emblemPlate.position.set(0, 0.34, 0.323);
  torsoGroup.add(emblemPlate);

  // Neck & Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.12, 18), mats.titanium);
  neck.position.set(0, 0.64, 0);
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0);
  torsoGroup.add(headGroup);

  const helmetMain = new THREE.Mesh(new THREE.SphereGeometry(0.295, 32, 24), mats.primary);
  helmetMain.scale.set(1.08, 0.98, 0.9);
  helmetMain.position.set(0, 0.22, -0.045);
  helmetMain.castShadow = true;
  headGroup.add(helmetMain);

  const headArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.305, 0.026, 12, 36, Math.PI * 1.05),
    mats.pearl
  );
  headArch.position.set(0, 0.225, -0.005);
  headArch.rotation.z = -0.08;
  headGroup.add(headArch);

  const headArchGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.312, 0.008, 8, 36, Math.PI * 0.92),
    mats.accentGlow
  );
  headArchGlow.position.set(0, 0.23, 0.01);
  headArchGlow.rotation.z = 0.12;
  headGroup.add(headArchGlow);

  // Twin Ear Pods + Antennas
  const antennaPivots: THREE.Group[] = [];
  for (const side of [-1, 1] as const) {
    const earPod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.065, 22),
      mats.pearl
    );
    earPod.rotation.z = Math.PI * 0.5;
    earPod.position.set(side * 0.31, 0.215, 0);
    headGroup.add(earPod);

    const earCenter = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), mats.secondary);
    earCenter.scale.set(0.45, 1, 1);
    earCenter.position.set(side * 0.34, 0.215, 0);
    headGroup.add(earCenter);

    const earRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.074, 0.01, 10, 24),
      mats.accentGlow
    );
    earRing.rotation.y = Math.PI * 0.5;
    earRing.position.set(side * 0.345, 0.215, 0);
    headGroup.add(earRing);

    const antGroup = new THREE.Group();
    antGroup.position.set(side * 0.285, 0.31, -0.01);
    antGroup.rotation.z = -side * 0.28;

    const antStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.11, 8, 12), mats.pearl);
    antStem.position.set(0, 0.065, 0);
    antGroup.add(antStem);

    const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 12), mats.goldAccent);
    antTip.position.set(0, 0.135, 0);
    antGroup.add(antTip);

    const antHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.005, 8, 18),
      mats.accentGlow
    );
    antHalo.rotation.x = Math.PI * 0.5;
    antHalo.position.set(0, 0.135, 0);
    antGroup.add(antHalo);

    headGroup.add(antGroup);
    antennaPivots.push(antGroup);
  }

  // Forehead crest gem
  const foreheadSun = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 14), mats.goldAccent);
  foreheadSun.scale.set(1.0, 1.0, 0.5);
  foreheadSun.position.set(0, 0.452, 0.19);
  headGroup.add(foreheadSun);

  const foreheadRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.006, 8, 18),
    mats.accentGlow
  );
  foreheadRing.position.set(0, 0.452, 0.194);
  headGroup.add(foreheadRing);

  // Visor housing, bezel, OLED face & glass dome
  const visorController = new VisorFaceController(maxAniso, charId);
  const visorMat = new THREE.MeshBasicMaterial({
    map: visorController.texture,
    toneMapped: false,
  });

  const visorBacking = new THREE.Mesh(
    new THREE.CylinderGeometry(0.228, 0.238, 0.1, 40),
    mats.darkJoint
  );
  visorBacking.rotation.x = Math.PI * 0.5;
  visorBacking.scale.set(1.14, 1, 0.96);
  visorBacking.position.set(0, 0.222, 0.212);
  headGroup.add(visorBacking);

  const visorBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.228, 0.025, 14, 40),
    mats.pearl
  );
  visorBezel.scale.set(1.14, 0.96, 0.55);
  visorBezel.position.set(0, 0.222, 0.264);
  headGroup.add(visorBezel);

  const visorScreen = new THREE.Mesh(new THREE.CircleGeometry(0.224, 40), visorMat);
  visorScreen.scale.set(1.13, 0.95, 1);
  visorScreen.position.set(0, 0.222, 0.27);
  headGroup.add(visorScreen);

  const visorGlass = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.232,
      24,
      18,
      Math.PI * 0.12,
      Math.PI * 0.76,
      Math.PI * 0.18,
      Math.PI * 0.64
    ),
    shared.visorGlassOuterMat
  );
  visorGlass.scale.set(1.13, 0.95, 0.14);
  visorGlass.position.set(0, 0.222, 0.268);
  visorGlass.renderOrder = 5;
  headGroup.add(visorGlass);

  for (const side of [-1, 1] as const) {
    const cheekGlow = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.009, 0.028, 6, 10),
      mats.accentGlow
    );
    cheekGlow.rotation.z = Math.PI * 0.5;
    cheekGlow.position.set(side * 0.245, 0.155, 0.24);
    headGroup.add(cheekGlow);
  }

  // Chin Pod + 7-Bar LED Equalizer
  const chinPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.15, 8, 16), mats.darkJoint);
  chinPod.rotation.z = Math.PI * 0.5;
  chinPod.position.set(0, 0.0, 0.235);
  headGroup.add(chinPod);

  const eqBarMeshes: THREE.Mesh[] = [];
  const eqBarMaterials: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 7; i++) {
    const barMat = new THREE.MeshStandardMaterial({
      color: isJora ? 0xfbcfe8 : 0x7dd3fc,
      emissive: isJora ? 0xec4899 : 0x06b6d4,
      emissiveIntensity: 1.65,
      roughness: 0.16,
    });
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0075, 0.028, 6, 10), barMat);
    const offsetX = (i - 3) * 0.024;
    bar.position.set(offsetX, 0.0, 0.273);
    headGroup.add(bar);
    eqBarMeshes.push(bar);
    eqBarMaterials.push(barMat);
  }

  // Articulated Arms
  const leftArm = buildModernCuteArm(-1, mats);
  leftArm.shoulder.position.set(-0.365, 0.47, 0);
  torsoGroup.add(leftArm.shoulder);

  const rightArm = buildModernCuteArm(1, mats);
  rightArm.shoulder.position.set(0.365, 0.47, 0);
  torsoGroup.add(rightArm.shoulder);

  // ==================== BUSANA ADAT DAERAH KABUPATEN BUOL (IDENTICAL TO MAIN SCREEN) ====================
  if (!isJora) {
    // JOE: Songkok Taud Adat Buol
    const songkokGroup = new THREE.Group();
    songkokGroup.position.set(0, 0.445, -0.025);

    const songkokProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.242, 0.0),
      new THREE.Vector2(0.232, 0.085),
      new THREE.Vector2(0.214, 0.175),
      new THREE.Vector2(0.186, 0.21),
      new THREE.Vector2(0.01, 0.215),
    ];
    const songkokBody = new THREE.Mesh(
      new THREE.LatheGeometry(songkokProfile, 32),
      shared.buolBlackVelvetMat
    );
    songkokBody.scale.set(1.06, 1.0, 0.93);
    songkokBody.castShadow = true;
    songkokGroup.add(songkokBody);

    const songkokGoldBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.228, 0.239, 0.072, 32, 1, true),
      shared.buolGoldSashMat
    );
    songkokGoldBand.scale.set(1.07, 1.0, 0.94);
    songkokGoldBand.position.y = 0.044;
    songkokGroup.add(songkokGoldBand);

    const songkokRimBottom = new THREE.Mesh(
      new THREE.TorusGeometry(0.242, 0.011, 10, 32),
      shared.buolRoyalGoldMat
    );
    songkokRimBottom.rotation.x = Math.PI * 0.5;
    songkokRimBottom.scale.set(1.06, 0.93, 1.0);
    songkokRimBottom.position.y = 0.008;
    songkokGroup.add(songkokRimBottom);

    // 14 Golden Mustika gems + Bezels
    const mustikaCount = 14;
    const mustikaGeo = new THREE.OctahedronGeometry(0.028, 0);
    const mustikaRingMesh = new THREE.InstancedMesh(
      mustikaGeo,
      shared.buolRoyalGoldMat,
      mustikaCount
    );
    const mustikaBezelGeo = new THREE.TorusGeometry(0.0235, 0.0046, 8, 14);
    const mustikaBezelMesh = new THREE.InstancedMesh(
      mustikaBezelGeo,
      shared.buolRoyalGoldMat,
      mustikaCount
    );
    const mustikaDummy = new THREE.Object3D();
    mustikaDummy.rotation.order = 'YXZ';

    for (let i = 0; i < mustikaCount; i++) {
      const theta = Math.PI * 0.5 + (i / mustikaCount) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const isFrontHero = i === 0;
      const posY = isFrontHero ? 0.126 : 0.068;
      const rx = isFrontHero ? 0.242 : 0.253;
      const rz = isFrontHero ? 0.213 : 0.222;
      const tiltX = isFrontHero ? -0.18 : -0.12;
      const faceYaw = Math.atan2(cosT / rx, sinT / rz);
      const sizeMul = isFrontHero ? 1.18 : 0.98;

      mustikaDummy.position.set(cosT * rx, posY, sinT * rz);
      mustikaDummy.rotation.set(tiltX, faceYaw, 0);
      mustikaDummy.scale.set(0.86 * sizeMul, 1.36 * sizeMul, 0.52 * sizeMul);
      mustikaDummy.updateMatrix();
      mustikaRingMesh.setMatrixAt(i, mustikaDummy.matrix);

      mustikaDummy.position.set(cosT * (rx - 0.003), posY, sinT * (rz - 0.003));
      mustikaDummy.scale.set(0.95 * sizeMul, 1.28 * sizeMul, 0.72 * sizeMul);
      mustikaDummy.updateMatrix();
      mustikaBezelMesh.setMatrixAt(i, mustikaDummy.matrix);
    }
    mustikaRingMesh.instanceMatrix.needsUpdate = true;
    mustikaRingMesh.computeBoundingSphere();
    mustikaBezelMesh.instanceMatrix.needsUpdate = true;
    mustikaBezelMesh.computeBoundingSphere();
    songkokGroup.add(mustikaRingMesh);
    songkokGroup.add(mustikaBezelMesh);

    // Golden Pearls around bottom rim & side band
    const bottomPearlCount = 26;
    const totalSongkokPearls = bottomPearlCount + mustikaCount;
    const songkokPearlGeo = new THREE.SphereGeometry(0.0155, 10, 8);
    const songkokPearls = new THREE.InstancedMesh(
      songkokPearlGeo,
      shared.buolGoldPearlMat,
      totalSongkokPearls
    );
    const pearlDummy = new THREE.Object3D();
    let pIdx = 0;
    for (let i = 0; i < bottomPearlCount; i++) {
      const theta = (i / bottomPearlCount) * Math.PI * 2;
      pearlDummy.position.set(Math.cos(theta) * 0.258, 0.014, Math.sin(theta) * 0.227);
      pearlDummy.scale.setScalar(1.0);
      pearlDummy.updateMatrix();
      songkokPearls.setMatrixAt(pIdx++, pearlDummy.matrix);
    }
    for (let i = 0; i < mustikaCount; i++) {
      const theta = Math.PI * 0.5 + ((i + 0.5) / mustikaCount) * Math.PI * 2;
      pearlDummy.position.set(Math.cos(theta) * 0.252, 0.068, Math.sin(theta) * 0.221);
      pearlDummy.scale.setScalar(0.82);
      pearlDummy.updateMatrix();
      songkokPearls.setMatrixAt(pIdx++, pearlDummy.matrix);
    }
    songkokPearls.instanceMatrix.needsUpdate = true;
    songkokPearls.computeBoundingSphere();
    songkokGroup.add(songkokPearls);

    headGroup.add(songkokGroup);
    buolCostumeParts.push(songkokGroup);

    // JOE: Black Velvet Tunic + Mandarin Gold Collar + Diagonal Songket Selempang
    const joeTunicGroup = new THREE.Group();
    const tunicShell = new THREE.Mesh(shared.sharedTorsoGeo, shared.buolBlackVelvetMat);
    tunicShell.scale.set(1.068, 1.015, 0.888);
    tunicShell.castShadow = true;
    joeTunicGroup.add(tunicShell);

    const mandarinCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.168, 0.088, 28, 1, true),
      shared.buolBlackVelvetMat
    );
    mandarinCollar.position.set(0, 0.61, 0.008);
    joeTunicGroup.add(mandarinCollar);

    const collarGoldRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.148, 0.01, 10, 28),
      shared.buolRoyalGoldMat
    );
    collarGoldRim.rotation.x = Math.PI * 0.5;
    collarGoldRim.position.set(0, 0.65, 0.008);
    joeTunicGroup.add(collarGoldRim);

    const tunicHemGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.246, 0.011, 10, 32),
      shared.buolRoyalGoldMat
    );
    tunicHemGold.rotation.x = Math.PI * 0.5;
    tunicHemGold.scale.set(1.06, 0.88, 1);
    tunicHemGold.position.set(0, 0.055, 0);
    joeTunicGroup.add(tunicHemGold);

    for (const s of [-1, 1] as const) {
      const chestGoldStripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.34, 0.018),
        shared.buolRoyalGoldMat
      );
      chestGoldStripe.position.set(s * 0.215, 0.34, 0.255);
      chestGoldStripe.rotation.y = s * 0.32;
      joeTunicGroup.add(chestGoldStripe);
    }

    const sashCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.24, 0.54, 0.15),
        new THREE.Vector3(-0.11, 0.42, 0.275),
        new THREE.Vector3(0.06, 0.25, 0.295),
        new THREE.Vector3(0.22, 0.08, 0.22),
        new THREE.Vector3(0.27, 0.08, -0.02),
        new THREE.Vector3(0.14, 0.26, -0.25),
        new THREE.Vector3(-0.08, 0.44, -0.24),
        new THREE.Vector3(-0.24, 0.54, -0.06),
      ],
      true
    );
    const sashMesh = new THREE.Mesh(
      new THREE.TubeGeometry(sashCurve, 48, 0.038, 10, true),
      shared.buolGoldSashMat
    );
    sashMesh.scale.set(1.02, 1.0, 0.96);
    joeTunicGroup.add(sashMesh);

    const shoulderBrooch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.014, 16),
      shared.buolRoyalGoldMat
    );
    shoulderBrooch.rotation.x = Math.PI * 0.45;
    shoulderBrooch.position.set(-0.22, 0.52, 0.185);
    joeTunicGroup.add(shoulderBrooch);

    torsoGroup.add(joeTunicGroup);
    buolCostumeParts.push(joeTunicGroup);

    // JOE Sleeves
    for (const [arm, side] of [
      [leftArm, -1],
      [rightArm, 1],
    ] as const) {
      const shoulderEp = new THREE.Mesh(
        new THREE.TorusGeometry(0.122, 0.013, 10, 24, Math.PI * 1.15),
        shared.buolRoyalGoldMat
      );
      shoulderEp.position.set(side * 0.028, 0.034, 0);
      shoulderEp.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
      arm.shoulder.add(shoulderEp);
      buolCostumeParts.push(shoulderEp);

      const sleeveOverlay = new THREE.Mesh(
        new THREE.CylinderGeometry(0.078, 0.076, 0.16, 18),
        shared.buolBlackVelvetMat
      );
      sleeveOverlay.position.set(side * 0.018, -0.155, 0);
      arm.shoulder.add(sleeveOverlay);
      buolCostumeParts.push(sleeveOverlay);

      const forearmSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.068, 0.165, 18),
        shared.buolBlackVelvetMat
      );
      forearmSleeve.position.set(0, -0.145, 0);
      arm.elbow.add(forearmSleeve);
      buolCostumeParts.push(forearmSleeve);

      const goldWristBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.071, 0.071, 0.042, 20),
        shared.buolGoldSashMat
      );
      goldWristBand.position.set(0, -0.218, 0);
      arm.elbow.add(goldWristBand);
      buolCostumeParts.push(goldWristBand);
    }

    // JOE Yellow Silk Sampot + Pending Emas + Black Trouser Shins (attached to legs so knees/legs stride cleanly!)
    const joeWaistGroup = new THREE.Group();
    const sampotProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.242, 0.94),
      new THREE.Vector2(0.268, 0.84),
      new THREE.Vector2(0.285, 0.68),
      new THREE.Vector2(0.296, 0.56),
    ];
    const sampotSarung = new THREE.Mesh(
      new THREE.LatheGeometry(sampotProfile, 32),
      shared.buolYellowSilkMat
    );
    sampotSarung.scale.set(1.06, 1.0, 0.9);
    sampotSarung.castShadow = true;
    joeWaistGroup.add(sampotSarung);

    const pendingBelt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248, 0.252, 0.058, 32),
      shared.buolRoyalGoldMat
    );
    pendingBelt.scale.set(1.05, 1.0, 0.9);
    pendingBelt.position.set(0, 0.935, 0);
    joeWaistGroup.add(pendingBelt);

    const pendingBuckle = new THREE.Mesh(
      new THREE.SphereGeometry(0.056, 16, 14),
      shared.buolRoyalGoldMat
    );
    pendingBuckle.scale.set(1.35, 0.85, 0.45);
    pendingBuckle.position.set(0, 0.935, 0.232);
    joeWaistGroup.add(pendingBuckle);

    const buckleCenterGem = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      shared.buolRubyGemMat
    );
    buckleCenterGem.scale.set(1.2, 0.85, 0.5);
    buckleCenterGem.position.set(0, 0.935, 0.255);
    joeWaistGroup.add(buckleCenterGem);

    robotRoot.add(joeWaistGroup);
    buolCostumeParts.push(joeWaistGroup);

    // Attach trouser shins directly to leftLeg & rightLeg so they move with tug-of-war leg bracing!
    for (const leg of [leftLeg, rightLeg]) {
      const trouserShin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.089, 0.34, 18),
        shared.buolBlackVelvetMat
      );
      trouserShin.position.set(0, -0.51, 0);
      leg.add(trouserShin);
      buolCostumeParts.push(trouserShin);

      const ankleGoldTrim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.092, 0.044, 20),
        shared.buolGoldSashMat
      );
      ankleGoldTrim.position.set(0, -0.67, 0);
      leg.add(ankleGoldTrim);
      buolCostumeParts.push(ankleGoldTrim);
    }
  } else {
    // JORA: Busana Adat Putri Kabupaten Buol (Black Velvet Haruas Kerudung + Yellow Silk Blouse + Black-Gold Sarung)
    const kerudungGroup = new THREE.Group();

    const hoodShell = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.318,
        32,
        24,
        Math.PI * 0.14,
        Math.PI * 1.72,
        0.05,
        Math.PI * 0.78
      ),
      shared.buolBlackVelvetMat
    );
    hoodShell.scale.set(1.1, 1.02, 0.96);
    hoodShell.rotation.y = Math.PI * 0.5;
    hoodShell.position.set(0, 0.228, -0.055);
    hoodShell.castShadow = true;
    kerudungGroup.add(hoodShell);

    for (const side of [-1, 1] as const) {
      const veilSide = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.115, 0.52, 16, 1, true, 0, Math.PI * 1.25),
        shared.buolBlackVelvetMat
      );
      veilSide.position.set(side * 0.28, -0.02, -0.025);
      veilSide.rotation.y = side > 0 ? -Math.PI * 0.35 : Math.PI * 0.15;
      veilSide.rotation.z = side * 0.11;
      kerudungGroup.add(veilSide);

      const veilGoldBorder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.5, 10),
        shared.buolRoyalGoldMat
      );
      veilGoldBorder.position.set(side * 0.285, -0.015, 0.088);
      veilGoldBorder.rotation.z = side * 0.1;
      kerudungGroup.add(veilGoldBorder);
    }

    const backVeil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.255, 0.325, 0.48, 22, 1, true, Math.PI * 0.55, Math.PI * 0.9),
      shared.buolBlackVelvetMat
    );
    backVeil.position.set(0, -0.03, -0.105);
    kerudungGroup.add(backVeil);

    const kerudungGoldArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.312, 0.017, 12, 36, Math.PI * 1.12),
      shared.buolRoyalGoldMat
    );
    kerudungGoldArch.position.set(0, 0.22, 0.145);
    kerudungGoldArch.rotation.z = -0.18;
    kerudungGroup.add(kerudungGoldArch);

    for (let b = -3; b <= 3; b++) {
      const angle = Math.PI * 0.5 + b * 0.22;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.017, 10, 8),
        b === 0 ? shared.buolRubyGemMat : shared.buolRoyalGoldMat
      );
      bead.position.set(Math.cos(angle) * 0.305, 0.22 + Math.sin(angle) * 0.305, 0.168);
      kerudungGroup.add(bead);
    }

    const crownCrest = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.038, 0),
      shared.buolRoyalGoldMat
    );
    crownCrest.scale.set(0.9, 1.3, 0.42);
    crownCrest.position.set(0, 0.542, 0.142);
    kerudungGroup.add(crownCrest);

    headGroup.add(kerudungGroup);
    buolCostumeParts.push(kerudungGroup);

    // Long flowing kerudung cape attached to torsoGroup
    const joraLongKerudungGroup = new THREE.Group();
    const longBackProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.295, 0.65),
      new THREE.Vector2(0.355, 0.42),
      new THREE.Vector2(0.388, 0.15),
      new THREE.Vector2(0.415, -0.14),
    ];
    const longBackCape = new THREE.Mesh(
      new THREE.LatheGeometry(longBackProfile, 26, Math.PI * 0.58, Math.PI * 0.84),
      shared.buolBlackVelvetMat
    );
    longBackCape.position.set(0, 0, -0.055);
    longBackCape.castShadow = true;
    joraLongKerudungGroup.add(longBackCape);

    const longBackGoldHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.412, 0.418, 0.048, 24, 1, true, Math.PI * 0.58, Math.PI * 0.84),
      shared.buolGoldSashMat
    );
    longBackGoldHem.position.set(0, -0.118, -0.055);
    joraLongKerudungGroup.add(longBackGoldHem);

    for (const side of [-1, 1] as const) {
      const longSideCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.255, 0.62, 0.06),
        new THREE.Vector3(side * 0.292, 0.44, 0.145),
        new THREE.Vector3(side * 0.302, 0.22, 0.168),
        new THREE.Vector3(side * 0.295, -0.04, 0.145),
      ]);
      const longSidePanel = new THREE.Mesh(
        new THREE.TubeGeometry(longSideCurve, 22, 0.062, 10, false),
        shared.buolBlackVelvetMat
      );
      longSidePanel.scale.set(0.95, 1.0, 0.34);
      longSidePanel.castShadow = true;
      joraLongKerudungGroup.add(longSidePanel);

      const longGoldEdgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.215, 0.61, 0.11),
        new THREE.Vector3(side * 0.244, 0.43, 0.195),
        new THREE.Vector3(side * 0.252, 0.21, 0.215),
        new THREE.Vector3(side * 0.246, -0.045, 0.192),
      ]);
      const longGoldEdge = new THREE.Mesh(
        new THREE.TubeGeometry(longGoldEdgeCurve, 20, 0.012, 8, false),
        shared.buolRoyalGoldMat
      );
      joraLongKerudungGroup.add(longGoldEdge);

      const tipGoldBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.03, 0.028),
        shared.buolGoldSashMat
      );
      tipGoldBand.position.set(side * 0.285, -0.042, 0.155);
      tipGoldBand.rotation.y = side * 0.32;
      joraLongKerudungGroup.add(tipGoldBand);
    }

    torsoGroup.add(joraLongKerudungGroup);
    buolCostumeParts.push(joraLongKerudungGroup);

    // Golden Yellow Silk Blouse + Layered Gold Necklace
    const joraBlouseGroup = new THREE.Group();
    const blouseShell = new THREE.Mesh(shared.sharedTorsoGeo, shared.buolYellowSilkMat);
    blouseShell.scale.set(1.068, 1.015, 0.888);
    blouseShell.castShadow = true;
    joraBlouseGroup.add(blouseShell);

    const necklaceTier1 = new THREE.Mesh(
      new THREE.TorusGeometry(0.192, 0.013, 10, 30, Math.PI * 1.1),
      shared.buolRoyalGoldMat
    );
    necklaceTier1.rotation.set(Math.PI * 0.42, 0, Math.PI * 0.95);
    necklaceTier1.position.set(0, 0.552, 0.035);
    joraBlouseGroup.add(necklaceTier1);

    const necklaceTier2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.225, 0.011, 10, 30, Math.PI * 0.95),
      shared.buolRoyalGoldMat
    );
    necklaceTier2.rotation.set(Math.PI * 0.36, 0, Math.PI * 1.02);
    necklaceTier2.position.set(0, 0.515, 0.055);
    joraBlouseGroup.add(necklaceTier2);

    for (let p = -2; p <= 2; p++) {
      const ang = p * 0.28;
      const pendant = new THREE.Mesh(
        new THREE.OctahedronGeometry(p === 0 ? 0.022 : 0.015, 0),
        p === 0 ? shared.buolRubyGemMat : shared.buolRoyalGoldMat
      );
      pendant.position.set(
        Math.sin(ang) * 0.18,
        0.495 - Math.abs(p) * 0.008,
        0.22 + Math.cos(ang) * 0.045
      );
      joraBlouseGroup.add(pendant);
    }

    const blouseGoldBorder = new THREE.Mesh(
      new THREE.TorusGeometry(0.242, 0.011, 10, 32),
      shared.buolRoyalGoldMat
    );
    blouseGoldBorder.rotation.x = Math.PI * 0.5;
    blouseGoldBorder.scale.set(1.06, 0.88, 1);
    blouseGoldBorder.position.set(0, 0.035, 0);
    joraBlouseGroup.add(blouseGoldBorder);

    torsoGroup.add(joraBlouseGroup);
    buolCostumeParts.push(joraBlouseGroup);

    // Golden Yellow Silk Sleeves & Gold Wrist Bangles
    for (const [arm, side] of [
      [leftArm, -1],
      [rightArm, 1],
    ] as const) {
      const sleeveUpper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.078, 0.165, 18),
        shared.buolYellowSilkMat
      );
      sleeveUpper.position.set(side * 0.018, -0.155, 0);
      arm.shoulder.add(sleeveUpper);
      buolCostumeParts.push(sleeveUpper);

      const shoulderGoldTrim = new THREE.Mesh(
        new THREE.TorusGeometry(0.122, 0.012, 10, 24, Math.PI * 1.15),
        shared.buolRoyalGoldMat
      );
      shoulderGoldTrim.position.set(side * 0.028, 0.03, 0);
      shoulderGoldTrim.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
      arm.shoulder.add(shoulderGoldTrim);
      buolCostumeParts.push(shoulderGoldTrim);

      const sleeveForearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.072, 0.068, 0.16, 18),
        shared.buolYellowSilkMat
      );
      sleeveForearm.position.set(0, -0.145, 0);
      arm.elbow.add(sleeveForearm);
      buolCostumeParts.push(sleeveForearm);

      for (const dy of [-0.21, -0.236]) {
        const bangle = new THREE.Mesh(
          new THREE.TorusGeometry(0.067, 0.0095, 10, 22),
          shared.buolRoyalGoldMat
        );
        bangle.rotation.x = Math.PI * 0.5;
        bangle.position.set(0, dy, 0);
        arm.elbow.add(bangle);
        buolCostumeParts.push(bangle);
      }
    }

    // Black-Gold Sarung Tenun Buol + Pending Emas
    const joraSarungGroup = new THREE.Group();
    const sarungProfile: THREE.Vector2[] = [
      new THREE.Vector2(0.238, 0.93),
      new THREE.Vector2(0.275, 0.8),
      new THREE.Vector2(0.305, 0.56),
      new THREE.Vector2(0.325, 0.32),
      new THREE.Vector2(0.342, 0.145),
    ];
    const sarungMesh = new THREE.Mesh(
      new THREE.LatheGeometry(sarungProfile, 36),
      shared.buolBlackGoldSarungMat
    );
    sarungMesh.scale.set(1.05, 1.0, 0.9);
    sarungMesh.castShadow = true;
    joraSarungGroup.add(sarungMesh);

    const sarungHemGold = new THREE.Mesh(
      new THREE.TorusGeometry(0.343, 0.011, 10, 36),
      shared.buolRoyalGoldMat
    );
    sarungHemGold.rotation.x = Math.PI * 0.5;
    sarungHemGold.scale.set(1.05, 0.9, 1);
    sarungHemGold.position.set(0, 0.148, 0);
    joraSarungGroup.add(sarungHemGold);

    const joraPendingBelt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.244, 0.248, 0.056, 32),
      shared.buolRoyalGoldMat
    );
    joraPendingBelt.scale.set(1.05, 1.0, 0.9);
    joraPendingBelt.position.set(0, 0.932, 0);
    joraSarungGroup.add(joraPendingBelt);

    const joraBuckle = new THREE.Mesh(
      new THREE.SphereGeometry(0.054, 16, 14),
      shared.buolRoyalGoldMat
    );
    joraBuckle.scale.set(1.32, 0.85, 0.45);
    joraBuckle.position.set(0, 0.932, 0.228);
    joraSarungGroup.add(joraBuckle);

    const joraBuckleGem = new THREE.Mesh(
      new THREE.SphereGeometry(0.023, 12, 10),
      shared.buolRubyGemMat
    );
    joraBuckleGem.scale.set(1.2, 0.88, 0.52);
    joraBuckleGem.position.set(0, 0.932, 0.25);
    joraSarungGroup.add(joraBuckleGem);

    robotRoot.add(joraSarungGroup);
    buolCostumeParts.push(joraSarungGroup);
  }

  const setCostumeMode = (mode: RobotCostumeMode) => {
    const showBuol = mode === 'adat_buol';
    for (const p of buolCostumeParts) p.visible = showBuol;
    for (const p of modernOnlyParts) p.visible = !showBuol;
  };
  setCostumeMode(initialCostumeMode);

  const dispose = () => {
    const disposedGeos = new Set<THREE.BufferGeometry>();
    stageGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && mesh.geometry !== shared.sharedTorsoGeo && !disposedGeos.has(mesh.geometry)) {
        disposedGeos.add(mesh.geometry);
        mesh.geometry.dispose();
      }
    });
    mats.primary.dispose();
    mats.secondary.dispose();
    mats.pearl.dispose();
    mats.titanium.dispose();
    mats.darkJoint.dispose();
    mats.accentGlow.dispose();
    mats.goldAccent.dispose();
    shadowPlaneMat.dispose();
    emblemMat.dispose();
    visorMat.dispose();
    for (const m of eqBarMaterials) m.dispose();
    visorController.dispose();
    chestPlateController.dispose();
  };

  return {
    id: charId,
    stageGroup,
    robotRoot,
    torsoGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    antennaPivots,
    eqBarMeshes,
    eqBarMaterials,
    shadowPlane,
    shadowPlaneMat,
    visorController,
    chestPlateController,
    buolCostumeParts,
    modernOnlyParts,
    setCostumeMode,
    dispose,
  };
}
