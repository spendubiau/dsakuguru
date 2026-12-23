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

interface PanjatPinangStage3DProps {
  phase: TugMatchPhase;
  /** 0..1 climb progress for JOE (Tim Biru, left pole) */
  blueProgress: number;
  /** 0..1 climb progress for JORA (Tim Merah, right pole) */
  redProgress: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

/**
 * Generates a procedural glossy oiled Pinang / Areca palm pole CanvasTexture (SRGBColorSpace).
 */
function createOiledPinangPoleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm honey-amber wood base with subtle vertical cylinder shading
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#9a5b25');
  grad.addColorStop(0.28, '#d99a52');
  grad.addColorStop(0.5, '#f2c88b'); // glossy grease specular sheen down center
  grad.addColorStop(0.75, '#c9823c');
  grad.addColorStop(1, '#854a1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Authentic horizontal pinang palm trunk growth rings
  for (let y = 20; y < 512; y += 38) {
    ctx.fillStyle = 'rgba(92, 46, 14, 0.34)';
    ctx.fillRect(0, y, 256, 4);
    ctx.fillStyle = 'rgba(255, 240, 210, 0.25)';
    ctx.fillRect(0, y + 4, 256, 2);
  }

  // Subtle vertical wood grain & glistening oil streaks
  ctx.strokeStyle = 'rgba(255, 248, 225, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 44; x < 210; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 4, 512);
    ctx.stroke();
  }

  // Festive Merah-Putih tape bands near top and bottom
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 26, 256, 22);

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 464, 256, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 488, 256, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface PinangPoleRig {
  group: THREE.Group;
  prizeWheel: THREE.Group;
  flagClothRed: THREE.Mesh;
  flagClothWhite: THREE.Mesh;
  tuntasRingMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

/**
 * Builds a complete 3D Panjat Pinang pole with wooden base support, 60% Tuntas milestone ring,
 * rotating festive prize wheel with colorful hanging gift boxes, and a Merah-Putih summit flag.
 */
function buildPinangPoleRig(
  xPos: number,
  groundY: number,
  poleHeight: number,
  tuntasY: number,
  poleMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial,
  accentHex: number,
  castShadow: boolean
): PinangPoleRig {
  const group = new THREE.Group();
  group.position.set(xPos, groundY, -0.05);

  const localGeos: THREE.BufferGeometry[] = [];
  const localMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    localGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    localMats.push(m);
    return m;
  };

  // Ground dirt mound & wooden collar base
  const moundMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9a5b2c, roughness: 0.92, metalness: 0.02 })
  );
  const mound = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 0.14, 20)), moundMat);
  mound.position.y = 0.07;
  group.add(mound);

  const baseCollarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.3 })
  );
  const baseCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.22, 0.036, 10, 24)),
    baseCollarMat
  );
  baseCollar.rotation.x = Math.PI * 0.5;
  baseCollar.position.y = 0.14;
  group.add(baseCollar);

  // Main glossy oiled pinang pole
  const poleMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.115, 0.155, poleHeight, 22, 1)),
    poleMat
  );
  poleMesh.position.y = poleHeight * 0.5;
  poleMesh.castShadow = castShadow;
  group.add(poleMesh);

  // 60% (6/10) Tuntas Milestone Ring around the pole
  const tuntasRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.72,
    })
  );
  const tuntasRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.185, 0.026, 10, 28)),
    tuntasRingMat
  );
  tuntasRing.rotation.x = Math.PI * 0.5;
  tuntasRing.position.y = tuntasY - groundY;
  group.add(tuntasRing);

  // Festive Prize Wheel ("Roda Hadiah Panjat Pinang") at summit
  const prizeWheel = new THREE.Group();
  prizeWheel.position.y = poleHeight - 0.06;
  group.add(prizeWheel);

  const wheelRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.68, 0.032, 10, 32)),
    goldMat
  );
  wheelRim.rotation.x = Math.PI * 0.5;
  prizeWheel.add(wheelRim);

  const innerRim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.36, 0.018, 8, 24)),
    goldMat
  );
  innerRim.rotation.x = Math.PI * 0.5;
  prizeWheel.add(innerRim);

  // 6 Bamboo spokes connecting hub to rim
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 1.34, 8));
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(spokeGeo, goldMat);
    spoke.rotation.z = Math.PI * 0.5;
    spoke.rotation.y = (i / 3) * Math.PI;
    prizeWheel.add(spoke);
  }

  // Hanging colorful prize boxes & golden trophies around the wheel rim
  const prizeColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xec4899, 0x8b5cf6];
  const cordGeo = trackGeo(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 6));
  const boxGeo = trackGeo(new THREE.BoxGeometry(0.15, 0.14, 0.15));
  const cordMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const px = Math.cos(ang) * 0.64;
    const pz = Math.sin(ang) * 0.64;

    const cord = new THREE.Mesh(cordGeo, cordMat);
    cord.position.set(px, -0.12, pz);
    prizeWheel.add(cord);

    const pMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: prizeColors[i],
        roughness: 0.3,
        metalness: 0.2,
      })
    );
    const giftBox = new THREE.Mesh(boxGeo, pMat);
    giftBox.position.set(px, -0.25, pz);
    giftBox.rotation.y = ang;
    prizeWheel.add(giftBox);

    // Golden ribbon cross on each gift box
    const ribbonStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.16, 0.032, 0.16)),
      goldMat
    );
    ribbonStripe.position.set(px, -0.25, pz);
    ribbonStripe.rotation.y = ang;
    prizeWheel.add(ribbonStripe);
  }

  // Summit Golden Star Finial + Merah-Putih Indonesian Flag
  const starGeo = trackGeo(new THREE.OctahedronGeometry(0.12, 0));
  const starFinial = new THREE.Mesh(starGeo, goldMat);
  starFinial.position.y = poleHeight + 0.1;
  group.add(starFinial);

  const flagStaff = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.62, 8)),
    goldMat
  );
  flagStaff.position.y = poleHeight + 0.36;
  group.add(flagStaff);

  const redClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const whiteClothMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      side: THREE.DoubleSide,
    })
  );
  const clothGeo = trackGeo(new THREE.PlaneGeometry(0.46, 0.14));
  const flagClothRed = new THREE.Mesh(clothGeo, redClothMat);
  flagClothRed.position.set(0.24, poleHeight + 0.56, 0);
  group.add(flagClothRed);

  const flagClothWhite = new THREE.Mesh(clothGeo, whiteClothMat);
  flagClothWhite.position.set(0.24, poleHeight + 0.42, 0);
  group.add(flagClothWhite);

  return {
    group,
    prizeWheel,
    flagClothRed,
    flagClothWhite,
    tuntasRingMat,
    dispose: () => {
      for (const g of localGeos) g.dispose();
      for (const m of localMats) m.dispose();
    },
  };
}

export const PanjatPinangStage3D: React.FC<PanjatPinangStage3DProps> = ({
  phase,
  blueProgress,
  redProgress,
  blueReaction,
  redReaction,
  winnerSide = null,
  costumeMode = 'adat_buol',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<TugMatchPhase>(phase);
  const blueProgressRef = useRef<number>(blueProgress);
  const redProgressRef = useRef<number>(redProgress);
  const blueReactionRef = useRef<TugReaction>(blueReaction);
  const redReactionRef = useRef<TugReaction>(redReaction);
  const winnerSideRef = useRef<'blue' | 'red' | 'draw' | null>(winnerSide);
  const costumeModeRef = useRef<RobotCostumeMode>(costumeMode);
  const applyCostumeRef = useRef<((m: RobotCostumeMode) => void) | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    blueProgressRef.current = blueProgress;
  }, [blueProgress]);
  useEffect(() => {
    redProgressRef.current = redProgress;
  }, [redProgress]);
  useEffect(() => {
    blueReactionRef.current = blueReaction;
  }, [blueReaction]);
  useEffect(() => {
    redReactionRef.current = redReaction;
  }, [redReaction]);
  useEffect(() => {
    winnerSideRef.current = winnerSide;
  }, [winnerSide]);
  useEffect(() => {
    costumeModeRef.current = costumeMode;
    applyCostumeRef.current?.(costumeMode);
  }, [costumeMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const initW = Math.max(320, container.clientWidth || 800);
    const initH = Math.max(200, container.clientHeight || 300);

    renderer.setClearColor(0xd99652, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    let isDisposed = false;
    let isContextLost = false;
    let frameId = 0;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();

    // Sunny schoolyard background with exact object-fit: cover
    let bgTexture: THREE.Texture | null = null;
    let bgImgW = 1376;
    let bgImgH = 768;

    const updateBgCover = (viewW: number, viewH: number) => {
      if (!bgTexture || viewW <= 0 || viewH <= 0 || bgImgW <= 0 || bgImgH <= 0) return;
      const viewAspect = viewW / viewH;
      const imgAspect = bgImgW / bgImgH;
      if (viewAspect > imgAspect) {
        const scaleY = imgAspect / viewAspect;
        bgTexture.repeat.set(1, scaleY);
        bgTexture.offset.set(0, (1 - scaleY) * 0.5);
      } else {
        const scaleX = viewAspect / imgAspect;
        bgTexture.repeat.set(scaleX, 1);
        bgTexture.offset.set((1 - scaleX) * 0.5, 0);
      }
      bgTexture.needsUpdate = true;
    };

    const bgImg = new Image();
    bgImg.onload = () => {
      if (isDisposed) return;
      bgImgW = bgImg.naturalWidth || 1376;
      bgImgH = bgImg.naturalHeight || 768;
      const tex = new THREE.Texture(bgImg);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      bgTexture = tex;
      updateBgCover(
        Math.max(1, container.clientWidth || initW),
        Math.max(1, container.clientHeight || initH)
      );
      scene.background = tex;
    };
    bgImg.src = arenaBackdropUrl;

    // RoomEnvironment for vivid metallic gold & glossy robot reflections
    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      envRT = null;
    }

    const GROUND_Y = -0.35;
    const POLE_HEIGHT = 4.05;
    const CLIMB_SPAN = 2.15; // JOE & JORA climb smoothly from GROUND_Y up to just below the Prize Wheel
    const TUNTAS_WORLD_Y = GROUND_Y + 0.6 * CLIMB_SPAN + 0.95; // aligns with torso at 6/10
    const POLE_OFFSET_X = 1.68;

    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 50);
    let baseCamZ = 7.4;
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.15, w / Math.max(1, h));
      camera.aspect = aspect;
      baseCamZ = aspect < 2.1 ? THREE.MathUtils.lerp(8.9, 7.35, (aspect - 1.15) / 0.95) : 7.25;
      camera.position.set(0, 1.95, baseCamZ);
      camera.lookAt(0, 1.88, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Warm sunlit outdoor lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xc2783e, 1.2);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff6e0, 2.35);
    sunKeyLight.position.set(3.2, 6.8, 5.2);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 0.5;
    sunKeyLight.shadow.camera.far = 20;
    sunKeyLight.shadow.camera.left = -4.2;
    sunKeyLight.shadow.camera.right = 4.2;
    sunKeyLight.shadow.camera.top = 5.0;
    sunKeyLight.shadow.camera.bottom = -1.2;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const blueRim = new THREE.DirectionalLight(0x38bdf8, 1.15);
    blueRim.position.set(-4.5, 3.8, -2.5);
    scene.add(blueRim);

    const pinkRim = new THREE.DirectionalLight(0xf472b6, 1.15);
    pinkRim.position.set(4.5, 3.8, -2.5);
    scene.add(pinkRim);

    // Shadow-receiving ground plane
    const groundShadowMat = new THREE.ShadowMaterial({ opacity: 0.24 });
    const groundShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), groundShadowMat);
    groundShadowPlane.rotation.x = -Math.PI * 0.5;
    groundShadowPlane.position.set(0, GROUND_Y, 0);
    groundShadowPlane.receiveShadow = !isSoftwareGl;
    scene.add(groundShadowPlane);

    // ==================== BUILD TWO 3D OILED PINANG POLES + PRIZE WHEELS ====================
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const poleTex = createOiledPinangPoleTexture(maxAniso);
    const poleMat = new THREE.MeshStandardMaterial({
      map: poleTex,
      roughness: 0.24, // glossy oiled slippery sheen!
      metalness: 0.08,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.85,
    });

    const leftPole = buildPinangPoleRig(
      -POLE_OFFSET_X,
      GROUND_Y,
      POLE_HEIGHT,
      TUNTAS_WORLD_Y,
      poleMat,
      goldMat,
      0x2563eb,
      !isSoftwareGl
    );
    const rightPole = buildPinangPoleRig(
      POLE_OFFSET_X,
      GROUND_Y,
      POLE_HEIGHT,
      TUNTAS_WORLD_Y,
      poleMat,
      goldMat,
      0xe11d48,
      !isSoftwareGl
    );
    scene.add(leftPole.group, rightPole.group);

    // ==================== BUILD EXACT 3D JOE & JORA MODELS ====================
    const sharedResources = createSharedRobotFactoryResources(maxAniso);
    const joe: TugRobotRig = buildExactTugRobotRig(
      'joe',
      maxAniso,
      sharedResources,
      costumeModeRef.current
    );
    const jora: TugRobotRig = buildExactTugRobotRig(
      'jora',
      maxAniso,
      sharedResources,
      costumeModeRef.current
    );

    const ROBOT_SCALE = 0.72;
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);
    scene.add(joe.stageGroup, jora.stageGroup);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== 3D CELEBRATION / CLIMB SPARKLES ====================
    const SPARK_COUNT = 28;
    const sparkPositions = new Float32Array(SPARK_COUNT * 3);
    const sparkSeeds = new Float32Array(SPARK_COUNT * 3);
    for (let i = 0; i < SPARK_COUNT; i++) {
      sparkSeeds[i * 3] = i < SPARK_COUNT / 2 ? -1 : 1; // left or right pole
      sparkSeeds[i * 3 + 1] = ((i * 41) % 100) / 100; // angle seed
      sparkSeeds[i * 3 + 2] = ((i * 67) % 100) / 100; // phase seed
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfde047,
      size: 0.11,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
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
    let smoothBlueY = GROUND_Y;
    let smoothRedY = GROUND_Y;
    let prevBlueProg = blueProgressRef.current;
    let prevRedProg = redProgressRef.current;
    let blueClimbBurst = 0; // 0..1 active upward hug-climbing energy burst on correct answer
    let redClimbBurst = 0;
    let blueClimbCyclePhase = 0;
    let redClimbCyclePhase = 0;
    let blueSlipDip = 0;
    let redSlipDip = 0;
    let smoothCamLookY = 1.88;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 3.1;
    let blinkJoe = 0;
    let blinkJora = 0;

    const POLE_Z = -0.05;
    // Exact contact distance so robot chest presses snugly against the oiled pinang trunk
    // (pole radius ~0.135 + scaled chest depth ~0.142 = 0.277)
    const HUG_DISTANCE = 0.275;
    // 3/4 inward-facing angle (66.5 deg): chest faces directly into the pole while
    // front arm wraps across the FRONT of the trunk, back arm wraps BEHIND the trunk,
    // and JOE/JORA's face & Busana Adat Buol stay clearly visible to the classroom!
    const HUG_YAW_ABS = 1.16;

    const clock = new THREE.Clock();

    const poseClimber = (
      rig: TugRobotRig,
      side: -1 | 1,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      progress: number,
      reaction: TugReaction,
      climbBurst: number,
      climbPhase: number,
      isWinner: boolean,
      currentY: number
    ) => {
      const isBuol = costumeModeRef.current === 'adat_buol';
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';
      // Robot actively hugs the pinang pole as soon as it climbs (correct answer / progress > 0)
      const isHuggingPole =
        (isPlaying || isFinished) && (progress > 0.005 || reaction === 'cheer' || climbBurst > 0.05);
      const legStrideMult = isBuol ? (rig.id === 'jora' ? 0.52 : 0.78) : 1.0;

      const poleX = side * POLE_OFFSET_X;
      // Local +Z (robot's chest front) after rotation.y = yaw points toward (sin(yaw), 0, cos(yaw))
      const hugYaw = side * HUG_YAW_ABS;
      const fwdX = Math.sin(hugYaw);
      const fwdZ = Math.cos(hugYaw);

      // Position robot directly behind the pole along -forward so chest hugs the trunk flush!
      const hugX = poleX - fwdX * HUG_DISTANCE;
      const hugZ = POLE_Z - fwdZ * HUG_DISTANCE;
      const readyX = poleX - side * 0.56;
      const readyZ = POLE_Z + 0.24;

      const targetX = isHuggingPole ? hugX : readyX;
      const targetZ = isHuggingPole ? hugZ : readyZ;
      rig.stageGroup.position.x = THREE.MathUtils.damp(rig.stageGroup.position.x, targetX, 9.5, dt);
      rig.stageGroup.position.z = THREE.MathUtils.damp(rig.stageGroup.position.z, targetZ, 9.5, dt);
      rig.stageGroup.position.y = currentY;

      // Ground shadow fades naturally as robot climbs up the pinang pole
      const heightAboveGround = Math.max(0, currentY - GROUND_Y);
      rig.shadowPlaneMat.opacity = THREE.MathUtils.clamp(0.5 - heightAboveGround * 0.4, 0, 0.5);

      const readyYaw = -side * 0.22;
      const targetYaw = isHuggingPole ? hugYaw : readyYaw;
      rig.stageGroup.rotation.y = THREE.MathUtils.damp(rig.stageGroup.rotation.y, targetYaw, 9, dt);

      if (isFinished) {
        const isLoser = !isWinner;
        if (isLoser) {
          const sobBounce = -0.02 + Math.abs(Math.sin(t * 9.5)) * 0.028;
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, sobBounce, 10, dt);
          rig.robotRoot.rotation.set(0.14, 0, Math.sin(t * 10) * 0.05);
          rig.torsoGroup.rotation.set(0.08, 0, 0);
          rig.headGroup.rotation.set(
            0.18 + Math.sin(t * 9.5) * 0.06,
            isHuggingPole ? -side * 0.65 : Math.sin(t * 6.5) * 0.1,
            Math.sin(t * 9.5) * 0.07
          );
          const rub = Math.sin(t * 11) * 0.14;
          if (isHuggingPole) {
            rig.leftLeg.rotation.set(-0.78 * legStrideMult, 0.16, -0.26);
            rig.rightLeg.rotation.set(-0.78 * legStrideMult, -0.16, 0.26);
            if (side < 0) {
              // JOE clings to pole with left arm while wiping tears with camera-facing right hand
              rig.leftArm.shoulder.rotation.set(-1.72, 0.08, -0.14);
              rig.leftArm.elbow.rotation.set(-0.22, 0, 1.08);
              rig.rightArm.shoulder.rotation.set(-1.55 + rub, -0.4, -0.35);
              rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);
            } else {
              // JORA clings to pole with right arm while wiping tears with camera-facing left hand
              rig.rightArm.shoulder.rotation.set(-1.72, -0.08, 0.14);
              rig.rightArm.elbow.rotation.set(-0.22, 0, -1.08);
              rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.4, 0.35);
              rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
            }
          } else {
            rig.leftLeg.rotation.set(0, 0, 0);
            rig.rightLeg.rotation.set(0, 0, 0);
            rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.42, 0.35);
            rig.rightArm.shoulder.rotation.set(-1.55 - rub, -0.42, -0.35);
            rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
            rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);
          }
          return;
        }

        const cheerBounce = Math.abs(Math.sin(t * 6.5)) * 0.08;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, cheerBounce, 10, dt);
        rig.robotRoot.rotation.set(0.06, 0, 0);
        rig.torsoGroup.rotation.set(0, 0, 0);
        // Turn head warmly toward the students to celebrate!
        rig.headGroup.rotation.set(-0.14, -side * 0.72, Math.sin(t * 4.5) * 0.06);

        if (isHuggingPole) {
          // Stay clamped on the pole while raising the camera-facing arm in triumph!
          rig.leftLeg.rotation.set(-0.78 * legStrideMult, 0.16, -0.26);
          rig.rightLeg.rotation.set(-0.78 * legStrideMult, -0.16, 0.26);
          if (side < 0) {
            rig.leftArm.shoulder.rotation.set(-1.72, 0.08, -0.14);
            rig.leftArm.elbow.rotation.set(-0.22, 0, 1.08);
            rig.rightArm.shoulder.rotation.set(-2.65 + Math.sin(t * 8.5) * 0.2, 0, 0.35);
            rig.rightArm.elbow.rotation.set(-0.22, 0, -0.28);
          } else {
            rig.rightArm.shoulder.rotation.set(-1.72, -0.08, 0.14);
            rig.rightArm.elbow.rotation.set(-0.22, 0, -1.08);
            rig.leftArm.shoulder.rotation.set(-2.65 + Math.sin(t * 8.5) * 0.2, 0, -0.35);
            rig.leftArm.elbow.rotation.set(-0.22, 0, 0.28);
          }
        } else {
          rig.leftLeg.rotation.set(0, 0, 0);
          rig.rightLeg.rotation.set(0, 0, 0);
          rig.leftArm.shoulder.rotation.set(-2.35 + Math.sin(t * 7) * 0.15, 0.1, -0.3);
          rig.rightArm.shoulder.rotation.set(-2.35 - Math.sin(t * 7) * 0.15, -0.1, 0.3);
          rig.leftArm.elbow.rotation.set(-0.25, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.25, 0, 0);
        }
        return;
      }

      if (!isHuggingPole) {
        // Ready stance on schoolyard ground beside the oiled pinang pole before first correct answer
        const breath = Math.sin(t * 2.6 + (side < 0 ? 0 : 1.2));
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, breath * 0.015, 8, dt);
        rig.robotRoot.rotation.set(0, 0, 0);
        rig.torsoGroup.rotation.set(0, 0, 0);
        rig.headGroup.rotation.set(-0.1 + breath * 0.03, side * 0.18 + Math.sin(t * 1.4) * 0.07, 0);
        rig.leftLeg.rotation.set(0, 0, 0);
        rig.rightLeg.rotation.set(0, 0, 0);
        rig.leftArm.shoulder.rotation.set(-0.72 + breath * 0.08, 0.15, -0.18);
        rig.rightArm.shoulder.rotation.set(-0.92 - breath * 0.08, -0.15, 0.18);
        rig.leftArm.elbow.rotation.set(-0.52, 0, 0.15);
        rig.rightArm.elbow.rotation.set(-0.52, 0, -0.15);
        for (const f of [...rig.leftArm.hand.fingers, ...rig.rightArm.hand.fingers]) {
          f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 0.35, 10, dt);
        }
        return;
      }

      // ==================== ACTIVE 3D POLE-HUGGING & CLIMBING KINEMATICS ====================
      const isActivelyClimbing = reaction === 'cheer' || climbBurst > 0.08;
      const isSlipping = reaction === 'slip' && !isActivelyClimbing;
      const stroke = Math.sin(climbPhase);
      const strokeCos = Math.cos(climbPhase);
      const climbEnergy = isActivelyClimbing ? Math.max(0.75, climbBurst) : 0.18;

      // Upward inchworm body heave while pulling up the oiled pinang pole
      const heaveY = isActivelyClimbing
        ? Math.abs(stroke) * 0.065 * climbEnergy
        : Math.sin(t * 3.0 + side) * 0.012;
      rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, heaveY, 12, dt);

      // Lean torso slightly into the pole while hugging tightly (or tilt back slightly if slipping)
      rig.robotRoot.rotation.x = THREE.MathUtils.damp(
        rig.robotRoot.rotation.x,
        isSlipping ? -0.1 : 0.08 + strokeCos * 0.03 * climbEnergy,
        10,
        dt
      );
      rig.robotRoot.rotation.z = isSlipping ? Math.sin(t * 22) * 0.07 : stroke * 0.03 * climbEnergy;

      // Subtle shoulder twist during hand-over-hand pole climb
      rig.torsoGroup.rotation.set(0, stroke * 0.08 * climbEnergy, 0);

      // Look upward toward the hanging gifts while turning head partially toward camera so eyes shine clearly
      rig.headGroup.rotation.x = THREE.MathUtils.damp(
        rig.headGroup.rotation.x,
        isSlipping ? 0.14 : -0.28,
        10,
        dt
      );
      rig.headGroup.rotation.y = THREE.MathUtils.damp(
        rig.headGroup.rotation.y,
        isActivelyClimbing ? -side * 0.45 : -side * 0.62,
        8,
        dt
      );
      rig.headGroup.rotation.z = stroke * 0.04 * climbEnergy;

      // LEGS: Both knees tuck forward AND splay slightly outward around the left & right sides
      // of the pinang trunk so the robot physically clamps the tree with its legs and pumps upward!
      const legPumpAmp = isActivelyClimbing ? 0.36 * climbEnergy : 0.06;
      const leftLegX = (-0.82 + stroke * legPumpAmp) * legStrideMult;
      const rightLegX = (-0.82 - stroke * legPumpAmp) * legStrideMult;
      const splayOut = isBuol && rig.id === 'jora' ? 0.2 : 0.29;
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, leftLegX, 12, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, rightLegX, 12, dt);
      rig.leftLeg.rotation.z = THREE.MathUtils.damp(rig.leftLeg.rotation.z, -splayOut, 10, dt);
      rig.rightLeg.rotation.z = THREE.MathUtils.damp(rig.rightLeg.rotation.z, splayOut, 10, dt);
      rig.leftLeg.rotation.y = THREE.MathUtils.damp(rig.leftLeg.rotation.y, 0.2, 10, dt);
      rig.rightLeg.rotation.y = THREE.MathUtils.damp(rig.rightLeg.rotation.y, -0.2, 10, dt);

      // ARMS: Both arms reach forward (-1.82 rad X) and wrap INWARD around the trunk via elbow Z-bend
      // (+1.12 rad left, -1.12 rad right) so the pole sits squarely INSIDE the robot's hugging embrace!
      const armReachAmp = isActivelyClimbing ? 0.46 * climbEnergy : 0.07;
      const baseShoulderX = isSlipping ? -2.05 : -1.82;
      const leftArmX = baseShoulderX + stroke * armReachAmp;
      const rightArmX = baseShoulderX - stroke * armReachAmp;

      rig.leftArm.shoulder.rotation.set(leftArmX, 0.08, -0.14);
      rig.rightArm.shoulder.rotation.set(rightArmX, -0.08, 0.14);
      // Forearms bend sharply inward around the curved pinang trunk (true hug!)
      const hugBend = isSlipping ? 1.18 : 1.08 + Math.abs(stroke) * 0.1 * climbEnergy;
      rig.leftArm.elbow.rotation.set(-0.24 - stroke * 0.14 * climbEnergy, 0, hugBend);
      rig.rightArm.elbow.rotation.set(-0.24 + stroke * 0.14 * climbEnergy, 0, -hugBend);

      // Fingers curl tightly to grip the oiled pinang bark
      for (const f of [...rig.leftArm.hand.fingers, ...rig.rightArm.hand.fingers]) {
        f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 0.92, 14, dt);
      }

      // Antenna bounce + LED equalizer energy
      rig.antennaPivots.forEach((ant, idx) => {
        const s = idx === 0 ? -1 : 1;
        ant.rotation.z = -s * 0.28 + Math.sin(t * 9 + idx) * (isActivelyClimbing ? 0.16 : 0.07);
      });
      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy = isActivelyClimbing
          ? 1.25 + Math.sin(t * 18 + i) * 0.45
          : 0.6 + Math.sin(t * 7 + i) * 0.2;
        rig.eqBarMeshes[i].scale.y = THREE.MathUtils.clamp(energy, 0.35, 1.85);
      }
    };

    const tick = () => {
      if (isDisposed || isContextLost) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const curPhase = phaseRef.current;
      const bProg = THREE.MathUtils.clamp(blueProgressRef.current, 0, 1);
      const rProg = THREE.MathUtils.clamp(redProgressRef.current, 0, 1);
      const bReact = blueReactionRef.current;
      const rReact = redReactionRef.current;
      const winSide = winnerSideRef.current;

      // Trigger a vigorous hug-and-climb burst whenever a student gets a correct answer!
      if (bProg > prevBlueProg + 0.001 || bReact === 'cheer') {
        blueClimbBurst = Math.max(blueClimbBurst, 1.0);
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redClimbBurst = Math.max(redClimbBurst, 1.0);
      }
      if (curPhase === 'setup') {
        blueClimbBurst = 0;
        redClimbBurst = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;

      blueClimbBurst = Math.max(0, blueClimbBurst - dt * 0.85);
      redClimbBurst = Math.max(0, redClimbBurst - dt * 0.85);

      // Advance climbing hand-over-hand cycle rapidly during climb bursts, gently while holding on
      blueClimbCyclePhase += dt * (blueClimbBurst > 0.08 ? 13.5 : 2.2);
      redClimbCyclePhase += dt * (redClimbBurst > 0.08 ? 13.5 : 2.2);

      // Slip dip when answering wrong/timeout on the greased pole
      blueSlipDip = THREE.MathUtils.damp(blueSlipDip, bReact === 'slip' ? -0.18 : 0, 9, dt);
      redSlipDip = THREE.MathUtils.damp(redSlipDip, rReact === 'slip' ? -0.18 : 0, 9, dt);

      // When progress > 0, lift boots slightly off the ground (+0.16) so the climb off the dirt is immediately unmistakable!
      const blueLift = bProg > 0.005 ? 0.16 + bProg * CLIMB_SPAN : 0;
      const redLift = rProg > 0.005 ? 0.16 + rProg * CLIMB_SPAN : 0;
      const targetBlueY = Math.max(GROUND_Y, GROUND_Y + blueLift + blueSlipDip);
      const targetRedY = Math.max(GROUND_Y, GROUND_Y + redLift + redSlipDip);
      smoothBlueY = THREE.MathUtils.damp(smoothBlueY, targetBlueY, 4.8, dt);
      smoothRedY = THREE.MathUtils.damp(smoothRedY, targetRedY, 4.8, dt);

      // Rotate festive prize wheels & flutter Merah-Putih flags at the summit
      leftPole.prizeWheel.rotation.y = t * (bProg >= 1 ? 2.4 : 0.55);
      rightPole.prizeWheel.rotation.y = -t * (rProg >= 1 ? 2.4 : 0.55);
      const flagWave = Math.sin(t * 7.5) * 0.14;
      leftPole.flagClothRed.rotation.y = flagWave;
      leftPole.flagClothWhite.rotation.y = flagWave * 1.08;
      rightPole.flagClothRed.rotation.y = -flagWave;
      rightPole.flagClothWhite.rotation.y = -flagWave * 1.08;

      // Light up 60% (6/10) Tuntas Milestone Rings emerald-green once passed!
      if (bProg >= 0.6) {
        leftPole.tuntasRingMat.color.setHex(0x10b981);
        leftPole.tuntasRingMat.emissive.setHex(0x059669);
        leftPole.tuntasRingMat.emissiveIntensity = 1.2 + Math.sin(t * 6) * 0.3;
      } else {
        leftPole.tuntasRingMat.color.setHex(0xfbbf24);
        leftPole.tuntasRingMat.emissive.setHex(0xd97706);
        leftPole.tuntasRingMat.emissiveIntensity = 0.45;
      }
      if (rProg >= 0.6) {
        rightPole.tuntasRingMat.color.setHex(0x10b981);
        rightPole.tuntasRingMat.emissive.setHex(0x059669);
        rightPole.tuntasRingMat.emissiveIntensity = 1.2 + Math.sin(t * 6) * 0.3;
      } else {
        rightPole.tuntasRingMat.color.setHex(0xfbbf24);
        rightPole.tuntasRingMat.emissive.setHex(0xd97706);
        rightPole.tuntasRingMat.emissiveIntensity = 0.45;
      }

      // Gentle upward camera tilt as climbers ascend high toward the prize wheels
      const maxProg = Math.max(bProg, rProg);
      const desiredLookY = 1.82 + maxProg * 0.34;
      smoothCamLookY = THREE.MathUtils.damp(smoothCamLookY, desiredLookY, 3.5, dt);
      camera.position.set(0, 1.9 + maxProg * 0.3, baseCamZ);
      camera.lookAt(0, smoothCamLookY, 0);

      // Pose JOE & JORA hugging and climbing their oiled Pinang poles!
      poseClimber(
        joe,
        -1,
        t,
        dt,
        curPhase,
        bProg,
        bReact,
        blueClimbBurst,
        blueClimbCyclePhase,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'),
        smoothBlueY
      );
      poseClimber(
        jora,
        1,
        t,
        dt,
        curPhase,
        rProg,
        rReact,
        redClimbBurst,
        redClimbCyclePhase,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'),
        smoothRedY
      );

      // Update summit / climb celebration sparkles
      const showSparks =
        bReact === 'cheer' || rReact === 'cheer' || bProg >= 0.6 || rProg >= 0.6 || curPhase === 'finished';
      sparkPoints.visible = showSparks;
      if (showSparks) {
        const attr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < SPARK_COUNT; i++) {
          const s = sparkSeeds[i * 3];
          const ang = sparkSeeds[i * 3 + 1] * Math.PI * 2 + t * 2.2;
          const life = (t * 0.9 + sparkSeeds[i * 3 + 2]) % 1;
          const activeThisSide =
            s < 0
              ? bReact === 'cheer' || bProg >= 0.6 || (curPhase === 'finished' && winSide !== 'red')
              : rReact === 'cheer' || rProg >= 0.6 || (curPhase === 'finished' && winSide !== 'blue');
          if (!activeThisSide) {
            sparkPositions[i * 3] = 0;
            sparkPositions[i * 3 + 1] = -99;
            sparkPositions[i * 3 + 2] = 0;
          } else {
            const baseY = s < 0 ? smoothBlueY + 1.15 : smoothRedY + 1.15;
            const radius = 0.35 + life * 0.35;
            sparkPositions[i * 3] = s * POLE_OFFSET_X + Math.cos(ang) * radius;
            sparkPositions[i * 3 + 1] = baseY + life * 0.9;
            sparkPositions[i * 3 + 2] = Math.sin(ang) * radius;
          }
        }
        attr.needsUpdate = true;
      }

      // Expressive OLED Visor & Chest Nameplate refresh (~15Hz)
      if (t >= nextBlinkJoe) {
        blinkJoe = 1;
        nextBlinkJoe = t + 2.5 + ((t * 1.3) % 2.1);
      } else {
        blinkJoe = Math.max(0, blinkJoe - dt * 9);
      }
      if (t >= nextBlinkJora) {
        blinkJora = 1;
        nextBlinkJora = t + 2.8 + ((t * 1.7) % 2.3);
      } else {
        blinkJora = Math.max(0, blinkJora - dt * 9);
      }

      if (t - lastVisorUpdate > 0.065) {
        lastVisorUpdate = t;
        const joeExpr: VisorExpression =
          curPhase === 'finished'
            ? winSide === 'red'
              ? 'crying'
              : 'happy'
            : bReact === 'cheer'
            ? 'happy'
            : bReact === 'slip'
            ? 'surprised'
            : curPhase === 'playing'
            ? 'serious'
            : 'smile';

        const joraExpr: VisorExpression =
          curPhase === 'finished'
            ? winSide === 'blue'
              ? 'crying'
              : 'happy'
            : rReact === 'cheer'
            ? 'happy'
            : rReact === 'slip'
            ? 'surprised'
            : curPhase === 'playing'
            ? 'serious'
            : 'smile';

        joe.visorController.render(
          bReact === 'cheer' ? 0.65 : curPhase === 'playing' ? 0.25 : 0.08,
          blinkJoe,
          t,
          joeExpr,
          0.15,
          -0.25
        );
        jora.visorController.render(
          rReact === 'cheer' ? 0.65 : curPhase === 'playing' ? 0.25 : 0.08,
          blinkJora,
          t,
          joraExpr,
          -0.15,
          -0.25
        );

        joe.chestPlateController.render(
          bReact === 'cheer' || bProg >= 0.6 ? 'speaking' : 'idle',
          bReact === 'cheer' ? 0.85 : 0.25,
          t
        );
        jora.chestPlateController.render(
          rReact === 'cheer' || rProg >= 0.6 ? 'speaking' : 'idle',
          rReact === 'cheer' ? 0.85 : 0.25,
          t
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (isDisposed || isContextLost) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(tick, 75);
            }
          };
          frameId = window.setTimeout(poll, 6);
        } else {
          frameId = window.setTimeout(tick, 90);
        }
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    const ro = new ResizeObserver((entries) => {
      if (isDisposed) return;
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        renderer.setSize(w, h);
        updateCameraForAspect(w, h);
        updateBgCover(w, h);
      }
    });
    ro.observe(container);

    return () => {
      isDisposed = true;
      applyCostumeRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      joe.dispose();
      jora.dispose();
      sharedResources.dispose();
      leftPole.dispose();
      rightPole.dispose();
      poleMat.dispose();
      poleTex.dispose();
      goldMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      groundShadowPlane.geometry.dispose();
      groundShadowMat.dispose();
      if (bgTexture) bgTexture.dispose();
      if (envRT) envRT.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="absolute inset-0">
        <img
          src={arenaBackdropUrl}
          alt="Arena Panjat Pinang 3D JOE vs JORA"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center"
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 w-full h-full"
      aria-label="Arena 3D Panjat Pinang Robot JOE dan JORA"
    />
  );
};
