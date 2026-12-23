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

interface BalapEgrangStage3DProps {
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
 * Procedural segmented Indonesian bamboo pole texture with warm golden rings.
 */
function createBambooTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#a17426');
  grad.addColorStop(0.35, '#e6c66a');
  grad.addColorStop(0.65, '#cfa244');
  grad.addColorStop(1, '#8c611b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Bamboo node seams
  for (const ny of [42, 118, 194]) {
    ctx.fillStyle = '#6b4714';
    ctx.fillRect(0, ny, 128, 6);
    ctx.fillStyle = '#f5e1a4';
    ctx.fillRect(0, ny + 6, 128, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface EgrangPairRig {
  leftStilt: THREE.Group;
  rightStilt: THREE.Group;
  dispose: () => void;
}

/**
 * Builds composite 6-part bamboo egrang stilts (left & right poles, node rings,
 * lashed rattan foot pegs, rubber ground tips, and team cloth grip wraps).
 */
function buildEgrangStiltsPair(
  bambooMat: THREE.MeshStandardMaterial,
  rattanMat: THREE.MeshStandardMaterial,
  rubberMat: THREE.MeshStandardMaterial,
  teamWrapMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): EgrangPairRig {
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const poleGeo = track(new THREE.CylinderGeometry(0.036, 0.042, 2.25, 12));
  const ringGeo = track(new THREE.TorusGeometry(0.043, 0.011, 8, 16));
  ringGeo.rotateX(Math.PI * 0.5);
  const footPegGeo = track(new THREE.BoxGeometry(0.18, 0.055, 0.14));
  const gripGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 12));
  const tipGeo = track(new THREE.CylinderGeometry(0.044, 0.048, 0.08, 12));

  const createSingleStilt = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();

    // Main bamboo shaft pivoted at ground tip (y = 0)
    const pole = new THREE.Mesh(poleGeo, bambooMat);
    pole.position.y = 1.125;
    pole.castShadow = castShadow;
    g.add(pole);

    // Raised bamboo node rings
    for (const ry of [0.35, 0.85, 1.35, 1.85]) {
      const ring = new THREE.Mesh(ringGeo, rattanMat);
      ring.position.y = ry;
      g.add(ring);
    }

    // Protective rubber foot tip at ground contact
    const tip = new THREE.Mesh(tipGeo, rubberMat);
    tip.position.y = 0.04;
    g.add(tip);

    // Sturdy lashed bamboo foothold peg where robot foot stands (y = 0.72)
    const peg = new THREE.Mesh(footPegGeo, rattanMat);
    peg.position.set(-side * 0.06, 0.72, 0.02);
    peg.castShadow = castShadow;
    g.add(peg);

    // Team-colored hand grip wrap near chest height
    const grip = new THREE.Mesh(gripGeo, teamWrapMat);
    grip.position.y = 1.68;
    g.add(grip);

    return g;
  };

  const leftStilt = createSingleStilt(-1);
  const rightStilt = createSingleStilt(1);

  return {
    leftStilt,
    rightStilt,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

export const BalapEgrangStage3D: React.FC<BalapEgrangStage3DProps> = ({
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
    renderer.toneMappingExposure = 1.08;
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

    let bgTexture: THREE.Texture | null = null;
    let bgImgW = 1280;
    let bgImgH = 714;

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
      bgImgW = bgImg.naturalWidth || 1280;
      bgImgH = bgImg.naturalHeight || 714;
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

    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      envRT = null;
    }

    const GROUND_Y = -0.58;
    const STILT_STAND_Y = 0.52;
    const START_X = -2.45;
    const FINISH_X = 2.42;
    const LANE_Z_BLUE = 0.58;
    const LANE_Z_RED = -0.52;

    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.1, 50);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.15, w / Math.max(1, h));
      camera.aspect = aspect;
      const camZ = aspect < 2.1 ? THREE.MathUtils.lerp(9.2, 7.5, (aspect - 1.15) / 0.95) : 7.35;
      camera.position.set(0, 1.55, camZ);
      camera.lookAt(0, 0.95, 0.02);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Warm sunlit lighting + cool sky fill
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xc2783e, 1.25);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff6e0, 2.35);
    sunKeyLight.position.set(3.2, 6.8, 5.2);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -4.5;
    sunKeyLight.shadow.camera.right = 4.5;
    sunKeyLight.shadow.camera.top = 3.8;
    sunKeyLight.shadow.camera.bottom = -1.5;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const blueRim = new THREE.DirectionalLight(0x38bdf8, 1.0);
    blueRim.position.set(-4.5, 3.2, -2.5);
    scene.add(blueRim);

    const pinkRim = new THREE.DirectionalLight(0xf472b6, 1.0);
    pinkRim.position.set(4.5, 3.2, -2.5);
    scene.add(pinkRim);

    const groundShadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
    const groundShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), groundShadowMat);
    groundShadowPlane.rotation.x = -Math.PI * 0.5;
    groundShadowPlane.position.set(0, GROUND_Y, 0);
    groundShadowPlane.receiveShadow = !isSoftwareGl;
    scene.add(groundShadowPlane);

    const localGeos: THREE.BufferGeometry[] = [];
    const localMats: THREE.Material[] = [];
    const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      localGeos.push(g);
      return g;
    };
    const tMat = <T extends THREE.Material>(m: T): T => {
      localMats.push(m);
      return m;
    };

    // ==================== SCHOOLYARD EGRANG TRACK & FINISH GATE ====================
    const chalkMat = tMat(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
    );
    const tuntasMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.65,
        roughness: 0.35,
      })
    );
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 }));
    const whiteMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));

    const laneLineGeo = tGeo(new THREE.BoxGeometry(5.6, 0.012, 0.045));
    for (const lz of [-1.05, 0.03, 1.12]) {
      const line = new THREE.Mesh(laneLineGeo, chalkMat);
      line.position.set(0, GROUND_Y + 0.014, lz);
      scene.add(line);
    }

    const crossGeo = tGeo(new THREE.BoxGeometry(0.08, 0.015, 2.2));
    const startLine = new THREE.Mesh(crossGeo, chalkMat);
    startLine.position.set(START_X + 0.2, GROUND_Y + 0.016, 0.03);
    scene.add(startLine);

    const tuntasX = START_X + (FINISH_X - START_X) * 0.6;
    const tuntasLine = new THREE.Mesh(crossGeo, tuntasMat);
    tuntasLine.position.set(tuntasX, GROUND_Y + 0.017, 0.03);
    scene.add(tuntasLine);

    const finishLine = new THREE.Mesh(crossGeo, redMat);
    finishLine.position.set(FINISH_X, GROUND_Y + 0.017, 0.03);
    scene.add(finishLine);

    // Tall bamboo Finish Arch with fluttering Merah-Putih ribbon
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const bambooTex = createBambooTexture(maxAniso);
    const bambooMat = tMat(
      new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.56, metalness: 0.04 })
    );
    const rattanMat = tMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 }));
    const rubberMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));

    const archPostGeo = tGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.55, 12));
    for (const pz of [-1.1, 1.16]) {
      const p = new THREE.Mesh(archPostGeo, bambooMat);
      p.position.set(FINISH_X + 0.14, GROUND_Y + 1.275, pz);
      p.castShadow = !isSoftwareGl;
      scene.add(p);
    }
    const archBar = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 12)), bambooMat);
    archBar.rotation.x = Math.PI * 0.5;
    archBar.position.set(FINISH_X + 0.14, GROUND_Y + 2.48, 0.03);
    scene.add(archBar);

    const ribbonMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, side: THREE.DoubleSide })
    );
    const finishRibbon = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(2.26, 0.15)), ribbonMat);
    finishRibbon.rotation.y = Math.PI * 0.5;
    finishRibbon.position.set(FINISH_X + 0.14, GROUND_Y + 1.45, 0.03);
    scene.add(finishRibbon);

    // ==================== BUILD EXACT 3D JOE & JORA ON BAMBOO EGRANG ====================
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

    const ROBOT_SCALE = 0.66;
    const joeActor = new THREE.Group();
    const joraActor = new THREE.Group();
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);
    joe.stageGroup.position.y = STILT_STAND_Y;
    jora.stageGroup.position.y = STILT_STAND_Y;
    joe.shadowPlaneMat.opacity = 0.22;
    jora.shadowPlaneMat.opacity = 0.22;

    const blueWrapMat = tMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 }));
    const redWrapMat = tMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.48 }));

    const joeStilts = buildEgrangStiltsPair(
      bambooMat,
      rattanMat,
      rubberMat,
      blueWrapMat,
      !isSoftwareGl
    );
    const joraStilts = buildEgrangStiltsPair(
      bambooMat,
      rattanMat,
      rubberMat,
      redWrapMat,
      !isSoftwareGl
    );

    joeStilts.leftStilt.position.set(-0.22, 0, 0);
    joeStilts.rightStilt.position.set(0.22, 0, 0);
    joraStilts.leftStilt.position.set(-0.22, 0, 0);
    joraStilts.rightStilt.position.set(0.22, 0, 0);

    joeActor.add(joe.stageGroup, joeStilts.leftStilt, joeStilts.rightStilt);
    joraActor.add(jora.stageGroup, joraStilts.leftStilt, joraStilts.rightStilt);
    joeActor.position.set(START_X, GROUND_Y, LANE_Z_BLUE);
    joraActor.position.set(START_X, GROUND_Y, LANE_Z_RED);
    scene.add(joeActor, joraActor);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== DUST PUFFS UNDER STILT TIPS ====================
    const DUST_COUNT = 24;
    const dustPos = new Float32Array(DUST_COUNT * 3);
    const dustSeeds = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustSeeds[i * 3] = i < DUST_COUNT / 2 ? -1 : 1;
      dustSeeds[i * 3 + 1] = ((i * 41) % 100) / 100;
      dustSeeds[i * 3 + 2] = ((i * 73) % 100) / 100;
    }
    const dustGeo = tGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = tMat(
      new THREE.PointsMaterial({
        color: 0xfde68a,
        size: 0.13,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    scene.add(dustPoints);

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
    let blueStrideBurst = 0;
    let redStrideBurst = 0;
    let blueStepPhase = 0;
    let redStepPhase = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.1;
    let nextBlinkJora = 3.0;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseStiltWalker = (
      actor: THREE.Group,
      rig: TugRobotRig,
      stilts: EgrangPairRig,
      side: -1 | 1,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      strideBurst: number,
      stepPhase: number,
      isWinner: boolean,
      worldX: number,
      laneZ: number
    ) => {
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';

      actor.position.set(worldX, GROUND_Y, laneZ);
      const targetYaw = isFinished ? 0.12 : 1.1;
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, targetYaw, 8, dt);

      if (isFinished) {
        stilts.leftStilt.position.set(-0.22, 0, 0);
        stilts.rightStilt.position.set(0.22, 0, 0);
        stilts.leftStilt.rotation.set(0, 0, 0);
        stilts.rightStilt.rotation.set(0, 0, 0);
        if (isWinner) {
          actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, Math.sin(t * 6) * 0.05, 8, dt);
          rig.robotRoot.position.y = THREE.MathUtils.damp(
            rig.robotRoot.position.y,
            Math.abs(Math.sin(t * 7)) * 0.14,
            10,
            dt
          );
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.2, 0.1, -0.32);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.2, -0.1, 0.32);
          rig.leftArm.elbow.rotation.set(-0.2, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.2, 0, 0);
        } else {
          actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, 0.12, 8, dt);
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, -0.04, 10, dt);
          rig.headGroup.rotation.set(0.24, Math.sin(t * 6) * 0.1, Math.sin(t * 9) * 0.08);
          const rub = Math.sin(t * 11) * 0.14;
          rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.42, 0.35);
          rig.rightArm.shoulder.rotation.set(-1.55 - rub, -0.42, -0.35);
          rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
          rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);
        }
        return;
      }

      if (reaction === 'slip' && isPlaying) {
        // Hilarious high-altitude stilt wobble!
        const wobble = Math.sin(t * 16) * 0.26;
        actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, wobble, 14, dt);
        rig.robotRoot.rotation.set(0.08, 0, -wobble * 0.5);
        rig.headGroup.rotation.set(0.1, -0.3, wobble * 0.6);
        rig.leftArm.shoulder.rotation.set(-1.3, 0.2, -0.75 + Math.sin(t * 20) * 0.3);
        rig.rightArm.shoulder.rotation.set(-1.3, -0.2, 0.75 - Math.sin(t * 20) * 0.3);
        stilts.leftStilt.rotation.set(0, 0, wobble * 0.25);
        stilts.rightStilt.rotation.set(0, 0, -wobble * 0.25);
        return;
      }

      const active = strideBurst > 0.08 && isPlaying ? 1.0 : isPlaying ? 0.28 : 0.06;
      const stepSin = Math.sin(stepPhase);
      const liftL = Math.max(0, stepSin) * 0.22 * active;
      const liftR = Math.max(0, -stepSin) * 0.22 * active;

      // Alternate lifting bamboo stilts forward & planting!
      stilts.leftStilt.position.set(-0.22, liftL, stepSin * 0.22 * active);
      stilts.rightStilt.position.set(0.22, liftR, -stepSin * 0.22 * active);
      stilts.leftStilt.rotation.set(-stepSin * 0.16 * active, 0, 0);
      stilts.rightStilt.rotation.set(stepSin * 0.16 * active, 0, 0);

      // Subtle lateral balance sway as stilts alternate
      actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, stepSin * 0.075 * active, 10, dt);
      rig.robotRoot.position.y = THREE.MathUtils.damp(
        rig.robotRoot.position.y,
        Math.abs(stepSin) * 0.08 * active,
        14,
        dt
      );
      rig.robotRoot.rotation.set(0.06 * active, 0, 0);
      rig.headGroup.rotation.set(-0.04, -0.4 + Math.sin(t * 2 + side) * 0.07, 0);

      // Legs match stilt stride
      rig.leftLeg.rotation.set(-stepSin * 0.38 * active, 0, 0.05);
      rig.rightLeg.rotation.set(stepSin * 0.38 * active, 0, -0.05);

      // Hands grip upper bamboo poles securely
      rig.leftArm.shoulder.rotation.set(-0.52 - stepSin * 0.18 * active, 0.15, -0.18);
      rig.rightArm.shoulder.rotation.set(-0.52 + stepSin * 0.18 * active, -0.15, 0.18);
      rig.leftArm.elbow.rotation.set(-0.55, 0, 0.15);
      rig.rightArm.elbow.rotation.set(-0.55, 0, -0.15);

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy =
          strideBurst > 0.1 ? 1.25 + Math.sin(t * 18 + i) * 0.45 : 0.6 + Math.sin(t * 7 + i) * 0.2;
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
        blueStrideBurst = Math.max(blueStrideBurst, 1.0);
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redStrideBurst = Math.max(redStrideBurst, 1.0);
      }
      if (curPhase === 'setup') {
        blueStrideBurst = 0;
        redStrideBurst = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;

      blueStrideBurst = Math.max(0, blueStrideBurst - dt * 0.85);
      redStrideBurst = Math.max(0, redStrideBurst - dt * 0.85);
      blueStepPhase += dt * (blueStrideBurst > 0.08 ? 11.0 : 2.6);
      redStepPhase += dt * (redStrideBurst > 0.08 ? 11.0 : 2.6);

      const targetBlueX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.12, bProg);
      const targetRedX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.12, rProg);
      smoothBlueX = THREE.MathUtils.damp(smoothBlueX, targetBlueX, 4.4, dt);
      smoothRedX = THREE.MathUtils.damp(smoothRedX, targetRedX, 4.4, dt);

      const crossedFinish = bProg >= 1 || rProg >= 1;
      finishRibbon.position.y = GROUND_Y + (crossedFinish ? 2.15 : 1.45 + Math.sin(t * 6) * 0.02);

      poseStiltWalker(
        joeActor,
        joe,
        joeStilts,
        -1,
        t,
        dt,
        curPhase,
        bReact,
        blueStrideBurst,
        blueStepPhase,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'),
        smoothBlueX,
        LANE_Z_BLUE
      );
      poseStiltWalker(
        joraActor,
        jora,
        joraStilts,
        1,
        t,
        dt,
        curPhase,
        rReact,
        redStrideBurst,
        redStepPhase,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'),
        smoothRedX,
        LANE_Z_RED
      );

      const showDust = blueStrideBurst > 0.08 || redStrideBurst > 0.08;
      dustPoints.visible = showDust;
      if (showDust) {
        const attr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < DUST_COUNT; i++) {
          const isBlueP = dustSeeds[i * 3] < 0;
          const burst = isBlueP ? blueStrideBurst : redStrideBurst;
          if (burst <= 0.08) {
            dustPos[i * 3] = 0;
            dustPos[i * 3 + 1] = -99;
            dustPos[i * 3 + 2] = 0;
          } else {
            const life = (t * 1.5 + dustSeeds[i * 3 + 2]) % 1;
            const baseX = isBlueP ? smoothBlueX : smoothRedX;
            const baseZ = isBlueP ? LANE_Z_BLUE : LANE_Z_RED;
            dustPos[i * 3] = baseX - 0.1 - life * 0.6;
            dustPos[i * 3 + 1] = GROUND_Y + 0.06 + life * 0.25;
            dustPos[i * 3 + 2] = baseZ + (dustSeeds[i * 3 + 1] - 0.5) * 0.4;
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
            ? winSide === 'red'
              ? 'crying'
              : 'happy'
            : blueStrideBurst > 0.1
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
            : redStrideBurst > 0.1
            ? 'happy'
            : rReact === 'slip'
            ? 'surprised'
            : curPhase === 'playing'
            ? 'serious'
            : 'smile';

        joe.visorController.render(blueStrideBurst > 0.1 ? 0.7 : 0.2, blinkJoe, t, joeExpr, 0.25, -0.05);
        jora.visorController.render(redStrideBurst > 0.1 ? 0.7 : 0.2, blinkJora, t, joraExpr, 0.25, -0.05);
        joe.chestPlateController.render(
          blueStrideBurst > 0.1 ? 'speaking' : 'idle',
          blueStrideBurst > 0.1 ? 0.85 : 0.25,
          t
        );
        jora.chestPlateController.render(
          redStrideBurst > 0.1 ? 'speaking' : 'idle',
          redStrideBurst > 0.1 ? 0.85 : 0.25,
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
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(tick, 80);
            }
          };
          frameId = window.setTimeout(poll, 6);
        } else {
          frameId = window.setTimeout(tick, 95);
        }
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (isDisposed || isContextLost || document.hidden) return;
      clock.getDelta();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      frameId = window.requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    tick();

    const resizeObserver = new ResizeObserver((entries) => {
      if (isDisposed) return;
      for (const entry of entries) {
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(150, Math.floor(entry.contentRect.height));
        renderer.setSize(w, h);
        updateCameraForAspect(w, h);
        updateBgCover(w, h);
      }
    });
    resizeObserver.observe(container);

    return () => {
      isDisposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resizeObserver.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      joeStilts.dispose();
      joraStilts.dispose();
      bambooTex.dispose();
      for (const g of localGeos) g.dispose();
      for (const m of localMats) m.dispose();
      groundShadowPlane.geometry.dispose();
      groundShadowMat.dispose();

      joe.dispose();
      jora.dispose();
      sharedResources.dispose();

      if (bgTexture) bgTexture.dispose();
      if (envRT) envRT.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-amber-100 text-slate-800 text-xs font-bold">
        Arena 3D Balap Egrang Bambu JOE &amp; JORA (WebGL tidak tersedia)
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full relative" />;
};
