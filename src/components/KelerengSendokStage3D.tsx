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

interface KelerengSendokStage3DProps {
  phase: TugMatchPhase;
  /** 0..1 track progress for JOE (Tim Biru, front lane) */
  blueProgress: number;
  /** 0..1 track progress for JORA (Tim Merah, back lane) */
  redProgress: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

/**
 * Procedural cat's-eye glass marble texture with luminous inner swirl ribbons.
 */
function createMarbleTexture(
  baseHex: string,
  swirlHex: string,
  accentHex: string,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, baseHex);
  bg.addColorStop(0.5, '#f8fafc');
  bg.addColorStop(1, baseHex);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  // Swirling cat's-eye bands
  ctx.lineWidth = 14;
  ctx.strokeStyle = swirlHex;
  ctx.beginPath();
  for (let x = 0; x <= 256; x += 4) {
    const y = 64 + Math.sin((x / 256) * Math.PI * 4) * 34;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.lineWidth = 7;
  ctx.strokeStyle = accentHex;
  ctx.beginPath();
  for (let x = 0; x <= 256; x += 4) {
    const y = 64 + Math.cos((x / 256) * Math.PI * 4) * 26;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createCheckeredBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const sq = 32;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 16; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#0f172a' : '#ffffff';
      ctx.fillRect(c * sq, r * sq, sq, sq);
    }
  }
  ctx.fillStyle = 'rgba(245, 158, 11, 0.94)';
  ctx.fillRect(108, 28, 296, 72);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(108, 28, 296, 72);
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH KELERENG', 256, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createTrackCanvasTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(0.5, '#64748b');
  grad.addColorStop(1, '#475569');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle paving speckles
  for (let i = 0; i < 480; i++) {
    const x = (i * 83) % 512;
    const y = (i * 59) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, 4, 3);
  }

  // Lane divider lines
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 12, 512, 6);
  ctx.fillRect(0, 238, 512, 6);
  ctx.setLineDash([24, 16]);
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface SpoonMarbleRig {
  spoonGroup: THREE.Group;
  marbleMesh: THREE.Mesh;
  marbleHomeLocal: THREE.Vector3;
  dispose: () => void;
}

/**
 * Composite 3D stainless-steel spoon (Lathe bowl + neck + bolster handle)
 * paired with a glossy cat's-eye glass marble balanced inside the bowl.
 */
function buildSpoonMarbleRig(
  silverMat: THREE.MeshStandardMaterial,
  teamBandMat: THREE.MeshStandardMaterial,
  marbleMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): SpoonMarbleRig {
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const spoonGroup = new THREE.Group();

  // Tapered metallic handle extending forward (+Z in head local space)
  const handleGeo = track(new THREE.BoxGeometry(0.055, 0.024, 0.56));
  const handle = new THREE.Mesh(handleGeo, silverMat);
  handle.position.set(0, 0, 0.28);
  handle.castShadow = castShadow;
  spoonGroup.add(handle);

  // Team grip band near mouth end
  const bandGeo = track(new THREE.BoxGeometry(0.064, 0.032, 0.12));
  const band = new THREE.Mesh(bandGeo, teamBandMat);
  band.position.set(0, 0, 0.11);
  spoonGroup.add(band);

  // Sculpted spoon bowl using LatheGeometry (stretched oval)
  const bowlPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.045, 0.004),
    new THREE.Vector2(0.088, 0.024),
    new THREE.Vector2(0.115, 0.058),
    new THREE.Vector2(0.124, 0.072),
    new THREE.Vector2(0.112, 0.074),
    new THREE.Vector2(0.082, 0.036),
    new THREE.Vector2(0.001, 0.014),
  ];
  const bowlGeo = track(new THREE.LatheGeometry(bowlPts, 20));
  const bowl = new THREE.Mesh(bowlGeo, silverMat);
  bowl.scale.set(0.95, 1.0, 1.32);
  bowl.position.set(0, -0.028, 0.68);
  bowl.castShadow = castShadow;
  spoonGroup.add(bowl);

  // Glossy glass marble resting in the bowl
  const marbleGeo = track(new THREE.SphereGeometry(0.088, 22, 18));
  const marbleMesh = new THREE.Mesh(marbleGeo, marbleMat);
  const marbleHomeLocal = new THREE.Vector3(0, 0.068, 0.68);
  marbleMesh.position.copy(marbleHomeLocal);
  marbleMesh.castShadow = castShadow;
  spoonGroup.add(marbleMesh);

  return {
    spoonGroup,
    marbleMesh,
    marbleHomeLocal,
    dispose: () => {
      geos.forEach((g) => g.dispose());
    },
  };
}

export const KelerengSendokStage3D: React.FC<KelerengSendokStage3DProps> = ({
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
    camera.position.set(0.08, 2.35, 8.2);
    camera.lookAt(0.05, 0.45, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Soft PBR studio reflections (makes silver spoons & glass marbles gleam!)
    pmremGenerator = new THREE.PMREMGenerator(renderer);
    envScene = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = isSoftwareGl ? 0.52 : 0.72;

    // Lighting
    const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x334155, 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.15);
    sunLight.position.set(4.5, 8.2, 6.4);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 22;
      sunLight.shadow.camera.left = -5.5;
      sunLight.shadow.camera.right = 5.5;
      sunLight.shadow.camera.top = 4.5;
      sunLight.shadow.camera.bottom = -3.5;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.8);
    rimLight.position.set(-5.0, 4.0, -4.5);
    scene.add(rimLight);

    // ==================== TRACK & ARENA PROPS ====================
    const GROUND_Y = -1.18;
    const START_X = -2.42;
    const FINISH_X = 2.40;
    const LANE_Z_BLUE = 0.62;
    const LANE_Z_RED = -0.62;

    const trackTex = tTex(createTrackCanvasTexture(maxAniso));
    trackTex.repeat.set(3, 1);
    const trackMat = tMat(
      new THREE.MeshStandardMaterial({
        map: trackTex,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    const trackMesh = new THREE.Mesh(tGeo(new THREE.BoxGeometry(7.2, 0.14, 2.75)), trackMat);
    trackMesh.position.set(0, GROUND_Y - 0.07, 0);
    trackMesh.receiveShadow = !isSoftwareGl;
    scene.add(trackMesh);

    // Grass aprons flanking track
    const grassMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.95, metalness: 0.0 })
    );
    const grassFront = new THREE.Mesh(tGeo(new THREE.BoxGeometry(8.5, 0.12, 1.3)), grassMat);
    grassFront.position.set(0, GROUND_Y - 0.08, 2.02);
    scene.add(grassFront);
    const grassBack = new THREE.Mesh(tGeo(new THREE.BoxGeometry(8.5, 0.12, 1.3)), grassMat);
    grassBack.position.set(0, GROUND_Y - 0.08, -2.02);
    scene.add(grassBack);

    // Start, 60% Tuntas, and Finish lines
    const startLineMat = tMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const startLine = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.08, 0.015, 2.5)), startLineMat);
    startLine.position.set(START_X, GROUND_Y + 0.008, 0);
    scene.add(startLine);

    const tuntasX = THREE.MathUtils.lerp(START_X, FINISH_X, 0.6);
    const tuntasMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        roughness: 0.4,
      })
    );
    const tuntasLine = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.09, 0.018, 2.52)), tuntasMat);
    tuntasLine.position.set(tuntasX, GROUND_Y + 0.009, 0);
    scene.add(tuntasLine);

    // Checkered finish arch
    const poleMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 }));
    const postGeo = tGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 14));
    const postFront = new THREE.Mesh(postGeo, poleMat);
    postFront.position.set(FINISH_X, GROUND_Y + 1.375, 1.28);
    postFront.castShadow = !isSoftwareGl;
    scene.add(postFront);

    const postBack = new THREE.Mesh(postGeo, poleMat);
    postBack.position.set(FINISH_X, GROUND_Y + 1.375, -1.28);
    postBack.castShadow = !isSoftwareGl;
    scene.add(postBack);

    const bannerTex = tTex(createCheckeredBannerTexture(maxAniso));
    const bannerMat = tMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.5 }));
    const banner = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.14, 0.44, 2.74)), bannerMat);
    banner.position.set(FINISH_X, GROUND_Y + 2.6, 0);
    scene.add(banner);

    // Finish tape ribbon
    const ribbonMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.25,
        roughness: 0.45,
      })
    );
    const finishRibbon = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.03, 0.08, 2.48)), ribbonMat);
    finishRibbon.position.set(FINISH_X - 0.04, GROUND_Y + 1.05, 0);
    scene.add(finishRibbon);

    // Trackside traffic cones (orange + white stripes)
    const coneMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }));
    const coneGeo = tGeo(new THREE.ConeGeometry(0.11, 0.28, 12));
    for (const cx of [-2.0, -0.8, 0.4, 1.6]) {
      for (const cz of [1.48, -1.48]) {
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(cx, GROUND_Y + 0.14, cz);
        scene.add(cone);
      }
    }

    // ==================== ROBOTS + SPOON & MARBLE RIGS ====================
    const sharedRes = createSharedRobotFactoryResources(maxAniso);
    const joe = buildExactTugRobotRig('joe', maxAniso, sharedRes, costumeModeRef.current);
    const jora = buildExactTugRobotRig('jora', maxAniso, sharedRes, costumeModeRef.current);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    const silverMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.92,
        roughness: 0.14,
      })
    );
    const blueBandMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }));
    const redBandMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 }));

    const blueMarbleTex = tTex(createMarbleTexture('#1d4ed8', '#38bdf8', '#fef08a', maxAniso));
    const redMarbleTex = tTex(createMarbleTexture('#be123c', '#fb7185', '#fde047', maxAniso));

    const blueMarbleMat = tMat(
      new THREE.MeshStandardMaterial({
        map: blueMarbleTex,
        metalness: 0.18,
        roughness: 0.08,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.15,
      })
    );
    const redMarbleMat = tMat(
      new THREE.MeshStandardMaterial({
        map: redMarbleTex,
        metalness: 0.18,
        roughness: 0.08,
        emissive: 0xbe123c,
        emissiveIntensity: 0.15,
      })
    );

    const joeSpoon = buildSpoonMarbleRig(silverMat, blueBandMat, blueMarbleMat, !isSoftwareGl);
    const joraSpoon = buildSpoonMarbleRig(silverMat, redBandMat, redMarbleMat, !isSoftwareGl);

    // Mount spoons cleanly right at the lower visor/chin of each robot head
    joeSpoon.spoonGroup.position.set(0, -0.14, 0.24);
    joe.headGroup.add(joeSpoon.spoonGroup);

    joraSpoon.spoonGroup.position.set(0, -0.14, 0.24);
    jora.headGroup.add(joraSpoon.spoonGroup);

    const joeActor = new THREE.Group();
    joe.stageGroup.scale.setScalar(0.84);
    joeActor.add(joe.stageGroup);
    joeActor.position.set(START_X, GROUND_Y, LANE_Z_BLUE);
    scene.add(joeActor);

    const joraActor = new THREE.Group();
    jora.stageGroup.scale.setScalar(0.84);
    joraActor.add(jora.stageGroup);
    joraActor.position.set(START_X, GROUND_Y, LANE_Z_RED);
    scene.add(joraActor);

    // Sparkle burst particles when a marble advances or wins
    const SPARK_COUNT = 32;
    const sparkPos = new Float32Array(SPARK_COUNT * 3);
    const sparkSeeds = new Float32Array(SPARK_COUNT * 3);
    for (let i = 0; i < SPARK_COUNT; i++) {
      sparkSeeds[i * 3] = i < SPARK_COUNT / 2 ? -1 : 1;
      sparkSeeds[i * 3 + 1] = ((i * 53) % 100) / 100;
      sparkSeeds[i * 3 + 2] = ((i * 79) % 100) / 100;
    }
    const sparkGeo = tGeo(new THREE.BufferGeometry());
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = tMat(
      new THREE.PointsMaterial({
        color: 0xfef08a,
        size: 0.11,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // non-fatal
      }
    }

    // ==================== ANIMATION LOOP ====================
    let smoothBlueX = START_X;
    let smoothRedX = START_X;
    let prevBlueProg = blueProgressRef.current;
    let prevRedProg = redProgressRef.current;
    let blueRushBurst = 0;
    let redRushBurst = 0;
    let blueSlipTimer = 0;
    let redSlipTimer = 0;
    let prevBlueReact: TugReaction = 'pulling';
    let prevRedReact: TugReaction = 'pulling';
    let blueStepPhase = 0;
    let redStepPhase = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 2.9;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseMarbleRunner = (
      actor: THREE.Group,
      rig: TugRobotRig,
      spoonRig: SpoonMarbleRig,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      rushBurst: number,
      slipTimer: number,
      stepPhase: number,
      isWinner: boolean,
      worldX: number,
      laneZ: number
    ) => {
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';

      actor.position.set(worldX, GROUND_Y, laneZ);
      const targetYaw = isFinished ? 0.12 : 1.28;
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, targetYaw, 8, dt);

      if (isFinished) {
        spoonRig.spoonGroup.rotation.set(0, 0, 0);
        spoonRig.marbleMesh.position.copy(spoonRig.marbleHomeLocal);
        spoonRig.marbleMesh.rotation.y = t * 2.4;

        if (isWinner) {
          actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, 0, 8, dt);
          rig.robotRoot.position.y = THREE.MathUtils.damp(
            rig.robotRoot.position.y,
            Math.abs(Math.sin(t * 7.5)) * 0.18,
            12,
            dt
          );
          rig.headGroup.rotation.set(-0.08, Math.sin(t * 3) * 0.14, 0);
          rig.leftArm.shoulder.rotation.set(-2.5 + Math.sin(t * 9) * 0.22, 0.1, -0.32);
          rig.rightArm.shoulder.rotation.set(-2.5 - Math.sin(t * 9) * 0.22, -0.1, 0.32);
          rig.leftArm.elbow.rotation.set(-0.18, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.18, 0, 0);
          rig.leftLeg.rotation.set(0, 0, 0);
          rig.rightLeg.rotation.set(0, 0, 0);
        } else {
          actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, 0.1, 8, dt);
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, -0.05, 10, dt);
          rig.headGroup.rotation.set(0.22, Math.sin(t * 4) * 0.12, 0);
          rig.leftArm.shoulder.rotation.set(-0.4, 0, -0.2);
          rig.rightArm.shoulder.rotation.set(-0.4, 0, 0.2);
          rig.leftArm.elbow.rotation.set(-0.4, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.4, 0, 0);
        }
        return;
      }

      // Slip / marble drop physics!
      if ((reaction === 'slip' || slipTimer > 0.01) && isPlaying) {
        const p = 1 - Math.max(0, Math.min(1, slipTimer)); // 0 -> 1 over drop duration
        const wobble = Math.sin(t * 20) * 0.2;
        actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, wobble, 14, dt);
        rig.headGroup.rotation.set(-0.24 + Math.sin(t * 16) * 0.08, -0.25, wobble * 0.5);
        spoonRig.spoonGroup.rotation.set(0.28, 0, Math.sin(t * 22) * 0.25);

        // Marble launches off spoon, bounces twice, then pops back!
        const bounceArc =
          p < 0.45
            ? Math.sin((p / 0.45) * Math.PI) * 0.35 - (p / 0.45) * 0.72
            : p < 0.78
              ? -0.72 + Math.abs(Math.sin(((p - 0.45) / 0.33) * Math.PI)) * 0.26
              : THREE.MathUtils.lerp(-0.72, 0, (p - 0.78) / 0.22);
        const forwardSlip = Math.sin(p * Math.PI) * 0.42;
        spoonRig.marbleMesh.position.set(
          spoonRig.marbleHomeLocal.x + Math.sin(p * Math.PI * 2) * 0.08,
          spoonRig.marbleHomeLocal.y + bounceArc,
          spoonRig.marbleHomeLocal.z + forwardSlip
        );
        spoonRig.marbleMesh.rotation.x += dt * 16;

        // Arms wave in panic
        rig.leftArm.shoulder.rotation.set(-1.35, 0.15, -0.82 + Math.sin(t * 22) * 0.25);
        rig.rightArm.shoulder.rotation.set(-1.35, -0.15, 0.82 - Math.sin(t * 22) * 0.25);
        rig.leftArm.elbow.rotation.set(-0.35, 0, 0);
        rig.rightArm.elbow.rotation.set(-0.35, 0, 0);
        return;
      }

      const active = rushBurst > 0.08 && isPlaying ? 1.0 : isPlaying ? 0.3 : 0.06;
      const stride = Math.sin(stepPhase);

      // Careful brisk hustle keeping head level to balance the marble!
      actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, stride * 0.04 * active, 12, dt);
      rig.robotRoot.position.y = THREE.MathUtils.damp(
        rig.robotRoot.position.y,
        Math.abs(stride) * 0.065 * active,
        14,
        dt
      );
      rig.robotRoot.rotation.set(0.05 * active, 0, 0);
      rig.headGroup.rotation.set(-0.04, -0.22, -stride * 0.03 * active);

      // Marble jiggles delicately in the spoon bowl
      spoonRig.spoonGroup.rotation.set(Math.sin(stepPhase * 2) * 0.04 * active, 0, stride * 0.05 * active);
      spoonRig.marbleMesh.position.set(
        spoonRig.marbleHomeLocal.x + Math.sin(stepPhase) * 0.022 * active,
        spoonRig.marbleHomeLocal.y + Math.abs(Math.cos(stepPhase)) * 0.015 * active,
        spoonRig.marbleHomeLocal.z + Math.cos(stepPhase * 1.5) * 0.018 * active
      );
      spoonRig.marbleMesh.rotation.x += dt * (2.5 + rushBurst * 5.0);
      spoonRig.marbleMesh.rotation.z = stride * 0.3;

      // Fast little steps + outstretched airplane balancing arms!
      rig.leftLeg.rotation.set(-stride * 0.52 * active, 0, 0);
      rig.rightLeg.rotation.set(stride * 0.52 * active, 0, 0);
      rig.leftArm.shoulder.rotation.set(-0.22, 0.1, -1.18 + Math.sin(t * 5) * 0.12 * active);
      rig.rightArm.shoulder.rotation.set(-0.22, -0.1, 1.18 - Math.sin(t * 5) * 0.12 * active);
      rig.leftArm.elbow.rotation.set(-0.18, 0, 0);
      rig.rightArm.elbow.rotation.set(-0.18, 0, 0);

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy =
          rushBurst > 0.1 ? 1.3 + Math.sin(t * 19 + i) * 0.4 : 0.65 + Math.sin(t * 7 + i) * 0.2;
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
        blueRushBurst = Math.max(blueRushBurst, 1.0);
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redRushBurst = Math.max(redRushBurst, 1.0);
      }
      if (bReact === 'slip' && prevBlueReact !== 'slip') {
        blueSlipTimer = 1.0;
      }
      if (rReact === 'slip' && prevRedReact !== 'slip') {
        redSlipTimer = 1.0;
      }
      if (curPhase === 'setup') {
        blueRushBurst = 0;
        redRushBurst = 0;
        blueSlipTimer = 0;
        redSlipTimer = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;
      prevBlueReact = bReact;
      prevRedReact = rReact;

      blueRushBurst = Math.max(0, blueRushBurst - dt * 0.85);
      redRushBurst = Math.max(0, redRushBurst - dt * 0.85);
      blueSlipTimer = Math.max(0, blueSlipTimer - dt * 0.9);
      redSlipTimer = Math.max(0, redSlipTimer - dt * 0.9);
      blueStepPhase += dt * (blueRushBurst > 0.08 ? 14.5 : 3.2);
      redStepPhase += dt * (redRushBurst > 0.08 ? 14.5 : 3.2);

      const targetBlueX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.14, bProg);
      const targetRedX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.14, rProg);
      smoothBlueX = THREE.MathUtils.damp(smoothBlueX, targetBlueX, 4.6, dt);
      smoothRedX = THREE.MathUtils.damp(smoothRedX, targetRedX, 4.6, dt);

      const crossedFinish = bProg >= 1 || rProg >= 1;
      finishRibbon.position.y = GROUND_Y + (crossedFinish ? 1.9 : 1.05 + Math.sin(t * 6) * 0.02);

      poseMarbleRunner(
        joeActor,
        joe,
        joeSpoon,
        t,
        dt,
        curPhase,
        bReact,
        blueRushBurst,
        blueSlipTimer,
        blueStepPhase,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'),
        smoothBlueX,
        LANE_Z_BLUE
      );
      poseMarbleRunner(
        joraActor,
        jora,
        joraSpoon,
        t,
        dt,
        curPhase,
        rReact,
        redRushBurst,
        redSlipTimer,
        redStepPhase,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'),
        smoothRedX,
        LANE_Z_RED
      );

      const showSpark = blueRushBurst > 0.08 || redRushBurst > 0.08 || curPhase === 'finished';
      sparkPoints.visible = showSpark;
      if (showSpark) {
        const attr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < SPARK_COUNT; i++) {
          const isBlueP = sparkSeeds[i * 3] < 0;
          const activeP = isBlueP
            ? blueRushBurst > 0.08 || (curPhase === 'finished' && winSide !== 'red')
            : redRushBurst > 0.08 || (curPhase === 'finished' && winSide !== 'blue');
          if (!activeP) {
            sparkPos[i * 3] = 0;
            sparkPos[i * 3 + 1] = -99;
            sparkPos[i * 3 + 2] = 0;
          } else {
            const life = (t * 1.6 + sparkSeeds[i * 3 + 2]) % 1;
            const baseX = isBlueP ? smoothBlueX : smoothRedX;
            const baseZ = isBlueP ? LANE_Z_BLUE : LANE_Z_RED;
            sparkPos[i * 3] = baseX + 0.35 + (sparkSeeds[i * 3 + 1] - 0.5) * 0.65;
            sparkPos[i * 3 + 1] = GROUND_Y + 0.9 + life * 0.65;
            sparkPos[i * 3 + 2] = baseZ + Math.sin(t * 5 + i) * 0.25;
          }
        }
        attr.needsUpdate = true;
      }

      // Eye blinking & expressions
      if (t >= nextBlinkJoe) {
        blinkJoe = 1;
        nextBlinkJoe = t + 2.4 + ((t * 1.3) % 2.1);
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
            : bReact === 'slip' || blueSlipTimer > 0.1
              ? 'surprised'
              : bReact === 'cheer' || blueRushBurst > 0.15
                ? 'happy'
                : curPhase === 'playing'
                  ? 'serious'
                  : 'smile';
        const joraExpr: VisorExpression =
          curPhase === 'finished'
            ? winSide === 'red' || winSide === 'draw'
              ? 'happy'
              : 'crying'
            : rReact === 'slip' || redSlipTimer > 0.1
              ? 'surprised'
              : rReact === 'cheer' || redRushBurst > 0.15
                ? 'happy'
                : curPhase === 'playing'
                  ? 'serious'
                  : 'smile';

        joe.visorController.render(blueRushBurst > 0.15 ? 0.7 : 0.2, blinkJoe, t, joeExpr, 0.2, -0.05);
        jora.visorController.render(redRushBurst > 0.15 ? 0.7 : 0.2, blinkJora, t, joraExpr, 0.2, -0.05);
        joe.chestPlateController.render(
          blueRushBurst > 0.15 ? 'speaking' : 'idle',
          blueRushBurst > 0.15 ? 0.85 : 0.25,
          t
        );
        jora.chestPlateController.render(
          redRushBurst > 0.15 ? 'speaking' : 'idle',
          redRushBurst > 0.15 ? 0.85 : 0.25,
          t
        );
      }

      // Gentle camera tracking along leader
      const leadX = Math.max(smoothBlueX, smoothRedX);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, leadX * 0.16, 3.0, dt);
      camera.lookAt(leadX * 0.12, 0.2, 0);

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
      joeSpoon.dispose();
      joraSpoon.dispose();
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
          Visual 3D Lomba Kelereng Sendok membutuhkan WebGL aktif pada peramban.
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
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-sky-900/20" />
      <div ref={containerRef} className="relative z-10 h-full w-full" />
    </div>
  );
};

export default KelerengSendokStage3D;
