import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import arenaBackdropUrl from '../assets/images/schoolyard_arena_smpn2biau_1797322782600.jpg';
import type { RobotCostumeMode } from './RobotStage3D';
import type { VisorExpression } from '../lib/robotTextures';
import type { TugMatchPhase, TugReaction } from './TugOfWarStage3D';
import {
  buildExactTugRobotRig,
  createSharedRobotFactoryResources,
  type TugRobotRig,
} from '../lib/robotModelFactory';

interface PakuBotolStage3DProps {
  phase: TugMatchPhase;
  /** 0..1 nail descent progress for JOE (Tim Biru, left podium) */
  blueProgress: number;
  /** 0..1 nail descent progress for JORA (Tim Merah, right podium) */
  redProgress: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

function createPodiumBannerTexture(label: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 256, 12);
  ctx.fillRect(0, 84, 256, 12);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface BottleNailRig {
  bottleGroup: THREE.Group;
  targetHalo: THREE.Mesh;
  beltGroup: THREE.Group;
  stringPivot: THREE.Group;
  stringMesh: THREE.Mesh;
  nailGroup: THREE.Group;
  dispose: () => void;
}

/**
 * Builds composite 17-Agustus bottle-and-nail props:
 * - LatheGeometry translucent emerald glass bottle with lip ring & wooden base
 * - Glowing target ring around the bottle mouth
 * - Waist rope belt + swinging pendulum string + 3-part metallic carpenter's nail
 */
function buildBottleNailRig(
  glassMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial,
  haloMat: THREE.MeshStandardMaterial,
  beltMat: THREE.MeshStandardMaterial,
  stringMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): BottleNailRig {
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // ---- Translucent Glass Bottle (LatheGeometry) ----
  const bottleGroup = new THREE.Group();

  const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 20)), woodMat);
  plinth.position.y = 0.04;
  plinth.receiveShadow = castShadow;
  bottleGroup.add(plinth);

  const bottlePts = [
    new THREE.Vector2(0.001, 0.08),
    new THREE.Vector2(0.19, 0.08),
    new THREE.Vector2(0.20, 0.14),
    new THREE.Vector2(0.20, 0.48),
    new THREE.Vector2(0.18, 0.58),
    new THREE.Vector2(0.085, 0.72),
    new THREE.Vector2(0.072, 0.90),
    new THREE.Vector2(0.086, 0.92),
    new THREE.Vector2(0.086, 0.95),
    new THREE.Vector2(0.060, 0.95),
    new THREE.Vector2(0.056, 0.74),
  ];
  const bottleGeo = track(new THREE.LatheGeometry(bottlePts, 24));
  const bottleMesh = new THREE.Mesh(bottleGeo, glassMat);
  bottleMesh.castShadow = castShadow;
  bottleGroup.add(bottleMesh);

  // Decorative paper bottle band
  const bandMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.203, 0.203, 0.18, 24, 1, true)),
    beltMat
  );
  bandMesh.position.y = 0.31;
  bottleGroup.add(bandMesh);

  // Glowing golden target ring around the bottle mouth (y = 0.96)
  const targetHalo = new THREE.Mesh(track(new THREE.TorusGeometry(0.115, 0.016, 10, 24)), haloMat);
  targetHalo.rotation.x = Math.PI * 0.5;
  targetHalo.position.y = 0.96;
  bottleGroup.add(targetHalo);

  // ---- Waist Rope Belt ----
  const beltGroup = new THREE.Group();
  const beltTorus = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.025, 10, 24)), beltMat);
  beltTorus.rotation.x = Math.PI * 0.5;
  beltGroup.add(beltTorus);

  // ---- Pendulum String + Carpenter's Nail ----
  const stringPivot = new THREE.Group();
  // Unit-length string cylinder anchored at top (y = 0 -> -1)
  const strGeo = track(new THREE.CylinderGeometry(0.011, 0.011, 1.0, 8));
  strGeo.translate(0, -0.5, 0);
  const stringMesh = new THREE.Mesh(strGeo, stringMat);
  stringPivot.add(stringMesh);

  const nailGroup = new THREE.Group();
  // Flat nail head
  const nailHead = new THREE.Mesh(track(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 14)), steelMat);
  nailHead.position.y = 0;
  nailGroup.add(nailHead);

  // Cylindrical steel shaft
  const nailShaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.021, 0.019, 0.34, 12)), steelMat);
  nailShaft.position.y = -0.18;
  nailShaft.castShadow = castShadow;
  nailGroup.add(nailShaft);

  // Pointed steel tip
  const nailTip = new THREE.Mesh(track(new THREE.ConeGeometry(0.019, 0.075, 12)), steelMat);
  nailTip.rotation.x = Math.PI;
  nailTip.position.y = -0.385;
  nailGroup.add(nailTip);

  stringPivot.add(nailGroup);

  return {
    bottleGroup,
    targetHalo,
    beltGroup,
    stringPivot,
    stringMesh,
    nailGroup,
    dispose: () => {
      geos.forEach((g) => g.dispose());
    },
  };
}

export const PakuBotolStage3D: React.FC<PakuBotolStage3DProps> = ({
  phase,
  blueProgress,
  redProgress,
  blueReaction,
  redReaction,
  winnerSide = null,
  costumeMode = 'adat_buol',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const phaseRef = useRef(phase);
  const blueProgressRef = useRef(blueProgress);
  const redProgressRef = useRef(redProgress);
  const blueReactionRef = useRef(blueReaction);
  const redReactionRef = useRef(redReaction);
  const winnerSideRef = useRef(winnerSide);
  const costumeModeRef = useRef<RobotCostumeMode>(costumeMode);
  const applyCostumeRef = useRef<((mode: RobotCostumeMode) => void) | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
    blueProgressRef.current = blueProgress;
    redProgressRef.current = redProgress;
    blueReactionRef.current = blueReaction;
    redReactionRef.current = redReaction;
    winnerSideRef.current = winnerSide;
  }, [phase, blueProgress, redProgress, blueReaction, redReaction, winnerSide]);

  useEffect(() => {
    costumeModeRef.current = costumeMode;
    applyCostumeRef.current?.(costumeMode);
  }, [costumeMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;
    let isContextLost = false;
    let frameId = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    let envScene: THREE.Scene | null = null;
    let resizeObserver: ResizeObserver | null = null;

    const trackedGeos: THREE.BufferGeometry[] = [];
    const trackedMats: THREE.Material[] = [];
    const trackedTexs: THREE.Texture[] = [];

    const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      trackedGeos.push(g);
      return g;
    };
    const tMat = <T extends THREE.Material>(m: T): T => {
      trackedMats.push(m);
      return m;
    };
    const tTex = <T extends THREE.Texture>(tx: T): T => {
      trackedTexs.push(tx);
      return tx;
    };

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const glCtx = renderer.getContext();
    let glRendererStr = '';
    try {
      const dbg = glCtx.getExtension('WEBGL_debug_renderer_info');
      glRendererStr = String(
        (dbg ? glCtx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : glCtx.getParameter(glCtx.RENDERER)) || ''
      );
    } catch {
      glRendererStr = '';
    }
    const isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer|Mesa OffScreen/i.test(glRendererStr);

    const width = Math.max(container.clientWidth || 640, 320);
    const height = Math.max(container.clientHeight || 300, 220);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 7.6);
    camera.lookAt(0, 0.15, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    pmremGenerator = new THREE.PMREMGenerator(renderer);
    envScene = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = isSoftwareGl ? 0.55 : 0.78;

    const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x334155, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    sunLight.position.set(3.5, 7.5, 6.2);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 20;
      sunLight.shadow.camera.left = -4.5;
      sunLight.shadow.camera.right = 4.5;
      sunLight.shadow.camera.top = 4;
      sunLight.shadow.camera.bottom = -3;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.8);
    rimLight.position.set(-4.5, 3.8, -4.5);
    scene.add(rimLight);

    // ==================== ARENA FLOOR, PODIUMS & BUNTING ====================
    const GROUND_Y = -1.25;
    const JOE_X = -1.32;
    const JORA_X = 1.32;

    const stageMat = tMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 }));
    const stageBase = new THREE.Mesh(tGeo(new THREE.BoxGeometry(6.6, 0.22, 2.9)), stageMat);
    stageBase.position.set(0, GROUND_Y - 0.11, 0);
    stageBase.receiveShadow = !isSoftwareGl;
    scene.add(stageBase);

    // Podium mats & front team labels
    const joeMatColor = tMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 }));
    const joraMatColor = tMat(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.6 }));

    const joePad = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.15, 0.08, 2.1)), joeMatColor);
    joePad.position.set(JOE_X, GROUND_Y + 0.04, 0);
    joePad.receiveShadow = !isSoftwareGl;
    scene.add(joePad);

    const joraPad = new THREE.Mesh(tGeo(new THREE.BoxGeometry(2.15, 0.08, 2.1)), joraMatColor);
    joraPad.position.set(JORA_X, GROUND_Y + 0.04, 0);
    joraPad.receiveShadow = !isSoftwareGl;
    scene.add(joraPad);

    const joeLabelTex = tTex(createPodiumBannerTexture('JOE · BIRU', '#3b82f6', maxAniso));
    const joraLabelTex = tTex(createPodiumBannerTexture('JORA · MERAH', '#f43f5e', maxAniso));
    const joeLabel = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(1.15, 0.34)),
      tMat(new THREE.MeshStandardMaterial({ map: joeLabelTex, roughness: 0.4 }))
    );
    joeLabel.position.set(JOE_X, GROUND_Y - 0.02, 1.07);
    scene.add(joeLabel);

    const joraLabel = new THREE.Mesh(
      tGeo(new THREE.PlaneGeometry(1.15, 0.34)),
      tMat(new THREE.MeshStandardMaterial({ map: joraLabelTex, roughness: 0.4 }))
    );
    joraLabel.position.set(JORA_X, GROUND_Y - 0.02, 1.07);
    scene.add(joraLabel);

    // Overhead festive Merah-Putih bunting flags
    const buntingY = GROUND_Y + 3.05;
    const cordMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
    const cord = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.012, 0.012, 6.2, 8)), cordMat);
    cord.rotation.z = Math.PI * 0.5;
    cord.position.set(0, buntingY, -0.45);
    scene.add(cord);

    const redFlagMat = tMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide, roughness: 0.6 }));
    const whiteFlagMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.6 }));
    const flagGeo = tGeo(new THREE.ConeGeometry(0.14, 0.28, 3));
    flagGeo.rotateX(Math.PI);
    const buntingFlags: THREE.Mesh[] = [];
    for (let i = 0; i < 14; i++) {
      const fx = -2.8 + i * 0.43;
      const flag = new THREE.Mesh(flagGeo, i % 2 === 0 ? redFlagMat : whiteFlagMat);
      flag.position.set(fx, buntingY - 0.15, -0.45);
      scene.add(flag);
      buntingFlags.push(flag);
    }

    // ==================== ROBOTS + BOTTLE & NAIL RIGS ====================
    const sharedRes = createSharedRobotFactoryResources(maxAniso);
    const joe = buildExactTugRobotRig('joe', maxAniso, sharedRes, costumeModeRef.current);
    const jora = buildExactTugRobotRig('jora', maxAniso, sharedRes, costumeModeRef.current);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    const glassMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x065f46,
        emissiveIntensity: 0.22,
        transparent: true,
        opacity: 0.66,
        roughness: 0.1,
        metalness: 0.15,
      })
    );
    const woodMat = tMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }));
    const blueHaloMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      })
    );
    const redHaloMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xfb7185,
        emissive: 0xe11d48,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      })
    );
    const blueBeltMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.5 }));
    const redBeltMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 }));
    const stringMat = tMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 }));
    const steelMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.9,
        roughness: 0.18,
      })
    );

    const joeRig = buildBottleNailRig(
      glassMat,
      woodMat,
      blueHaloMat,
      blueBeltMat,
      stringMat,
      steelMat,
      !isSoftwareGl
    );
    const joraRig = buildBottleNailRig(
      glassMat,
      woodMat,
      redHaloMat,
      redBeltMat,
      stringMat,
      steelMat,
      !isSoftwareGl
    );

    const PODIUM_TOP_Y = GROUND_Y + 0.08;

    // Position JOE on left podium angled slightly so side profile of string+nail+bottle is crystal clear!
    const joeActor = new THREE.Group();
    joe.stageGroup.scale.setScalar(0.95);
    joeActor.add(joe.stageGroup);
    joeRig.beltGroup.position.set(0, 0.78, 0);
    joeActor.add(joeRig.beltGroup);
    // Stand JOE slightly left-of-bottle so the hanging nail & bottle are clearly visible right next to him
    joeActor.position.set(JOE_X - 0.34, PODIUM_TOP_Y, 0.05);
    joeActor.rotation.y = 0.62;
    scene.add(joeActor);

    joeRig.bottleGroup.position.set(JOE_X + 0.36, PODIUM_TOP_Y, 0.12);
    scene.add(joeRig.bottleGroup);
    joeRig.stringPivot.position.set(JOE_X + 0.36, PODIUM_TOP_Y + 1.48, 0.12);
    scene.add(joeRig.stringPivot);

    // Position JORA on right podium mirroring JOE
    const joraActor = new THREE.Group();
    jora.stageGroup.scale.setScalar(0.95);
    joraActor.add(jora.stageGroup);
    joraRig.beltGroup.position.set(0, 0.78, 0);
    joraActor.add(joraRig.beltGroup);
    joraActor.position.set(JORA_X + 0.34, PODIUM_TOP_Y, 0.05);
    joraActor.rotation.y = -0.62;
    scene.add(joraActor);

    joraRig.bottleGroup.position.set(JORA_X - 0.36, PODIUM_TOP_Y, 0.12);
    scene.add(joraRig.bottleGroup);
    joraRig.stringPivot.position.set(JORA_X - 0.36, PODIUM_TOP_Y + 1.48, 0.12);
    scene.add(joraRig.stringPivot);

    // Horizontal tether cords linking each robot's waist belt to the drop point above the bottle
    const tetherGeo = tGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.72, 8));
    tetherGeo.rotateZ(Math.PI * 0.5);
    const joeTether = new THREE.Mesh(tetherGeo, stringMat);
    joeTether.position.set(JOE_X + 0.01, PODIUM_TOP_Y + 1.48, 0.12);
    scene.add(joeTether);

    const joraTether = new THREE.Mesh(tetherGeo, stringMat);
    joraTether.position.set(JORA_X - 0.01, PODIUM_TOP_Y + 1.48, 0.12);
    scene.add(joraTether);

    // Golden star burst particles when nail drops into bottle or makes progress
    const STAR_COUNT = 44;
    const starPos = new Float32Array(STAR_COUNT * 3);
    const starSeeds = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      starSeeds[i * 3] = i < STAR_COUNT / 2 ? -1 : 1;
      starSeeds[i * 3 + 1] = ((i * 47) % 100) / 100;
      starSeeds[i * 3 + 2] = ((i * 83) % 100) / 100;
    }
    const starGeo = tGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = tMat(
      new THREE.PointsMaterial({
        color: 0xfde047,
        size: 0.13,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.frustumCulled = false;
    scene.add(starPoints);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // non-fatal
      }
    }

    // ==================== ANIMATION LOOP ====================
    let smoothBlueProg = 0;
    let smoothRedProg = 0;
    let prevBlueProg = blueProgressRef.current;
    let prevRedProg = redProgressRef.current;
    let blueBurst = 0;
    let redBurst = 0;
    let blueSwing = 0;
    let redSwing = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 2.9;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseNailPlayer = (
      actor: THREE.Group,
      rig: TugRobotRig,
      propRig: BottleNailRig,
      tether: THREE.Mesh,
      side: -1 | 1,
      bottleX: number,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      progress: number,
      burst: number,
      swingEnergy: number,
      isWinner: boolean
    ) => {
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';

      // Nail descent: at progress=0 nail tip hovers at y=1.35 above bottle mouth (0.95);
      // at progress=1 nail drops deep INSIDE the bottle (tip y=0.22)!
      const squatOffset = progress * 0.34;
      const anchorY = PODIUM_TOP_Y + 1.48 - squatOffset;
      const stringLength = THREE.MathUtils.lerp(0.28, 0.72, progress);

      propRig.stringPivot.position.set(bottleX, anchorY, 0.12);
      propRig.stringMesh.scale.y = stringLength;
      propRig.nailGroup.position.y = -stringLength;
      tether.position.y = anchorY;

      // Halo pulses brighter as nail nears the mouth
      const haloScale = 1 + Math.sin(t * 6) * 0.08 + progress * 0.14;
      propRig.targetHalo.scale.set(haloScale, haloScale, 1);

      if (isFinished) {
        propRig.stringPivot.rotation.set(0, 0, 0);
        if (isWinner) {
          rig.robotRoot.position.y = THREE.MathUtils.damp(
            rig.robotRoot.position.y,
            Math.abs(Math.sin(t * 7.5)) * 0.18,
            10,
            dt
          );
          actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, -side * 0.12, 8, dt);
          rig.headGroup.rotation.set(-0.08, Math.sin(t * 3) * 0.15, 0);
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.22, 0.1, -0.35);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.22, -0.1, 0.35);
          rig.leftArm.elbow.rotation.set(-0.18, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.18, 0, 0);
          rig.leftLeg.rotation.set(0, 0, 0);
          rig.rightLeg.rotation.set(0, 0, 0);
        } else {
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, -0.08, 8, dt);
          rig.headGroup.rotation.set(0.28, Math.sin(t * 5) * 0.12, 0);
          rig.leftArm.shoulder.rotation.set(-0.5, 0.2, -0.2);
          rig.rightArm.shoulder.rotation.set(-0.5, -0.2, 0.2);
        }
        return;
      }

      // Pendulum sway: huge comical swing on slip, tiny precision wiggle otherwise
      const swayAmp =
        reaction === 'slip' || swingEnergy > 0.1
          ? 0.45 * Math.max(swingEnergy, 0.65)
          : isPlaying
            ? 0.08 * (1 - progress * 0.7)
            : 0.04;
      const swayFreq = reaction === 'slip' || swingEnergy > 0.1 ? 11.5 : 3.4;
      propRig.stringPivot.rotation.z = Math.sin(t * swayFreq + side) * swayAmp;
      propRig.stringPivot.rotation.x = Math.cos(t * (swayFreq * 0.8)) * (swayAmp * 0.45);

      // Robot squats & wiggles hips carefully while peeking down at the bottle!
      const hipWiggle = isPlaying ? Math.sin(t * (burst > 0.1 ? 10 : 3.2) + side) * 0.09 : 0;
      rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, -squatOffset, 10, dt);
      rig.robotRoot.rotation.set(0.14 + progress * 0.12, hipWiggle, hipWiggle * 0.6);
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, -side * 0.62, 8, dt);

      // Peek back/down toward the bottle
      rig.headGroup.rotation.set(0.22 + progress * 0.1, -side * 0.32, 0);

      // Squatting knees & hands on hips / balancing out wide
      const kneeBend = progress * 0.48 + (burst > 0.1 ? 0.12 : 0);
      rig.leftLeg.rotation.set(-kneeBend, 0, 0.12);
      rig.rightLeg.rotation.set(-kneeBend, 0, -0.12);

      if (reaction === 'slip' && isPlaying) {
        rig.leftArm.shoulder.rotation.set(-1.25, 0.2, -0.85 + Math.sin(t * 20) * 0.25);
        rig.rightArm.shoulder.rotation.set(-1.25, -0.2, 0.85 - Math.sin(t * 20) * 0.25);
        rig.leftArm.elbow.rotation.set(-0.3, 0, 0);
        rig.rightArm.elbow.rotation.set(-0.3, 0, 0);
      } else {
        rig.leftArm.shoulder.rotation.set(-0.35, 0.1, -0.78 - hipWiggle * 0.8);
        rig.rightArm.shoulder.rotation.set(-0.35, -0.1, 0.78 - hipWiggle * 0.8);
        rig.leftArm.elbow.rotation.set(-0.45, 0, 0);
        rig.rightArm.elbow.rotation.set(-0.45, 0, 0);
      }

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy =
          burst > 0.1 ? 1.35 + Math.sin(t * 18 + i) * 0.45 : 0.65 + Math.sin(t * 7 + i) * 0.2;
        rig.eqBarMeshes[i].scale.y = THREE.MathUtils.clamp(energy, 0.35, 1.85);
      }
    };

    const tick = () => {
      if (isDisposed || isContextLost) return;
      if (document.hidden) {
        frameId = window.setTimeout(tick, 400);
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const curPhase = phaseRef.current;
      const bProg = THREE.MathUtils.clamp(blueProgressRef.current, 0, 1);
      const rProg = THREE.MathUtils.clamp(redProgressRef.current, 0, 1);
      const bReact = blueReactionRef.current;
      const rReact = redReactionRef.current;
      const winSide = winnerSideRef.current;

      if (bProg > prevBlueProg + 0.001 || bReact === 'cheer') {
        blueBurst = Math.max(blueBurst, 1.0);
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redBurst = Math.max(redBurst, 1.0);
      }
      if (bReact === 'slip') blueSwing = Math.max(blueSwing, 1.0);
      if (rReact === 'slip') redSwing = Math.max(redSwing, 1.0);
      if (curPhase === 'setup') {
        blueBurst = 0;
        redBurst = 0;
        blueSwing = 0;
        redSwing = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;

      blueBurst = Math.max(0, blueBurst - dt * 0.85);
      redBurst = Math.max(0, redBurst - dt * 0.85);
      blueSwing = Math.max(0, blueSwing - dt * 0.9);
      redSwing = Math.max(0, redSwing - dt * 0.9);

      smoothBlueProg = THREE.MathUtils.damp(smoothBlueProg, bProg, 4.8, dt);
      smoothRedProg = THREE.MathUtils.damp(smoothRedProg, rProg, 4.8, dt);

      // Gentle breeze on overhead bunting flags
      for (let i = 0; i < buntingFlags.length; i++) {
        buntingFlags[i].rotation.z = Math.sin(t * 3.5 + i * 0.6) * 0.14;
      }

      poseNailPlayer(
        joeActor,
        joe,
        joeRig,
        joeTether,
        -1,
        JOE_X + 0.36,
        t,
        dt,
        curPhase,
        bReact,
        smoothBlueProg,
        blueBurst,
        blueSwing,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw')
      );
      poseNailPlayer(
        joraActor,
        jora,
        joraRig,
        joraTether,
        1,
        JORA_X - 0.36,
        t,
        dt,
        curPhase,
        rReact,
        smoothRedProg,
        redBurst,
        redSwing,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw')
      );

      // Golden stars bursting around bottle mouth on progress or victory!
      const showStars = blueBurst > 0.08 || redBurst > 0.08 || smoothBlueProg >= 0.98 || smoothRedProg >= 0.98;
      starPoints.visible = showStars;
      if (showStars) {
        const attr = starGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < STAR_COUNT; i++) {
          const isBlueP = starSeeds[i * 3] < 0;
          const activeP = isBlueP
            ? blueBurst > 0.08 || smoothBlueProg >= 0.98
            : redBurst > 0.08 || smoothRedProg >= 0.98;
          if (!activeP) {
            starPos[i * 3] = 0;
            starPos[i * 3 + 1] = -99;
            starPos[i * 3 + 2] = 0;
          } else {
            const life = (t * 1.5 + starSeeds[i * 3 + 2]) % 1;
            const angle = starSeeds[i * 3 + 1] * Math.PI * 2 + t * 2;
            const radius = 0.1 + life * 0.42;
            const bx = isBlueP ? JOE_X + 0.36 : JORA_X - 0.36;
            starPos[i * 3] = bx + Math.cos(angle) * radius;
            starPos[i * 3 + 1] = PODIUM_TOP_Y + 0.95 + life * 0.85;
            starPos[i * 3 + 2] = 0.12 + Math.sin(angle) * radius;
          }
        }
        attr.needsUpdate = true;
      }

      if (t >= nextBlinkJoe) {
        blinkJoe = 1;
        nextBlinkJoe = t + 2.5 + ((t * 1.3) % 2.1);
      } else {
        blinkJoe = Math.max(0, blinkJoe - dt * 9);
      }
      if (t >= nextBlinkJora) {
        blinkJora = 1;
        nextBlinkJora = t + 2.8 + ((t * 1.7) % 2.2);
      } else {
        blinkJora = Math.max(0, blinkJora - dt * 9);
      }

      if (t - lastVisorUpdate > 0.065) {
        lastVisorUpdate = t;
        const joeExpr: VisorExpression =
          curPhase === 'finished'
            ? winSide === 'blue' || winSide === 'draw'
              ? 'happy'
              : 'crying'
            : bReact === 'slip'
              ? 'surprised'
              : bReact === 'cheer' || blueBurst > 0.15
                ? 'happy'
                : curPhase === 'playing'
                  ? 'serious'
                  : 'smile';
        const joraExpr: VisorExpression =
          curPhase === 'finished'
            ? winSide === 'red' || winSide === 'draw'
              ? 'happy'
              : 'crying'
            : rReact === 'slip'
              ? 'surprised'
              : rReact === 'cheer' || redBurst > 0.15
                ? 'happy'
                : curPhase === 'playing'
                  ? 'serious'
                  : 'smile';

        joe.visorController.render(blueBurst > 0.15 ? 0.7 : 0.2, blinkJoe, t, joeExpr, 0.25, -0.05);
        jora.visorController.render(redBurst > 0.15 ? 0.7 : 0.2, blinkJora, t, joraExpr, -0.25, -0.05);
        joe.chestPlateController.render(
          blueBurst > 0.15 ? 'speaking' : 'idle',
          blueBurst > 0.15 ? 0.85 : 0.25,
          t
        );
        jora.chestPlateController.render(
          redBurst > 0.15 ? 'speaking' : 'idle',
          redBurst > 0.15 ? 0.85 : 0.25,
          t
        );
      }

      camera.position.x = Math.sin(t * 0.45) * 0.14;
      camera.lookAt(0, 0.15, 0);

      renderer?.render(scene!, camera);

      if (isSoftwareGl) {
        frameId = window.setTimeout(() => {
          if (!isDisposed && !isContextLost) {
            frameId = requestAnimationFrame(tick);
          }
        }, 42);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && !isDisposed && !isContextLost) {
        clock.getDelta();
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        frameId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      isContextLost = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
    };
    const onContextRestored = () => {
      isContextLost = false;
      clock.getDelta();
      frameId = requestAnimationFrame(tick);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    resizeObserver = new ResizeObserver((entries) => {
      if (!renderer || isDisposed) return;
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 320);
        const h = Math.max(entry.contentRect.height, 220);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    frameId = requestAnimationFrame(tick);

    return () => {
      isDisposed = true;
      applyCostumeRef.current = null;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver?.disconnect();
      if (renderer) {
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      }
      joeRig.dispose();
      joraRig.dispose();
      joe.dispose();
      jora.dispose();
      sharedRes.dispose();
      trackedGeos.forEach((g) => g.dispose());
      trackedMats.forEach((m) => m.dispose());
      trackedTexs.forEach((tx) => tx.dispose());
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      envScene?.clear();
      scene?.clear();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden rounded-2xl bg-slate-900 flex items-center justify-center p-4 text-center">
        <p className="text-xs font-semibold text-amber-200">
          Visual 3D Masukkan Paku ke Botol membutuhkan WebGL aktif pada peramban.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-slate-900">
      <img
        src={arenaBackdropUrl}
        alt="Lapangan SMPN 2 Biau"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-amber-900/15" />
      <div ref={containerRef} className="relative z-10 h-full w-full" />
    </div>
  );
};

export default PakuBotolStage3D;
