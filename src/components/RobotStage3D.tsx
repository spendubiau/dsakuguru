import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChestNameplateController,
  SCHOOL_COURTYARD_IMAGE,
  VisorFaceController,
  createBuolSongketTexture,
  createContactShadowTexture,
  type ChestNameplateMode,
  type RobotCharacterId,
  type VisorExpression,
} from '../lib/robotTextures';
import type { RobotFacialMood } from '../lib/speechSentiment';
import { useAppThemeMode } from '../lib/themeMode';

export type RobotAnimationState = 'standby' | 'listening' | 'speaking';
export type RobotCastMode = 'none' | 'joe' | 'jora' | 'both';
export type RobotCostumeMode = 'adat_buol' | 'modern';

type CuteGestureId =
  | 'wave_cheerful'
  | 'happy_bounce'
  | 'curious_peek'
  | 'salute_wink'
  | 'shy_shimmy'
  | 'heart_welcome';

const CUTE_GESTURES: CuteGestureId[] = [
  'wave_cheerful',
  'happy_bounce',
  'curious_peek',
  'salute_wink',
  'shy_shimmy',
  'heart_welcome',
];

export const ROBOT_DANCE_STYLE_NAMES: readonly string[] = [
  'Joget Ayun Ceria Nusantara',
  'Goyang Robot Patah-Patah',
  'Duet Nyanyi Mikrofon Lucu',
  'Goyang Dayung Perahu Buol',
  'Tepuk & Lompat Bahagia',
  'Putar Gasing 360° & Shimmy',
  'Tari Anggun Daerah Buol',
  'Kepak Sayap Disko Kocak',
  'Disko Tunjuk Langit',
  'Ombak Tangan Gelombang',
  'Petik Gitar Akustik Ceria',
  'Tari Selendang & Kipas Buol',
  'Goyang Kereta Pacu Jalur',
  'Hip-Hop Silang Tangan',
  'Zumba Tinju Langit Ceria',
  'Selebrasi Bintang Panggung',
  'Tukar Posisi Duet Panggung',
];

interface RobotStage3DProps {
  robotState: RobotAnimationState;
  facialMood?: RobotFacialMood;
  activeRobots?: RobotCastMode;
  speakingRobot?: RobotCastMode;
  costumeMode?: RobotCostumeMode;
  speechLevelRef: React.MutableRefObject<number>;
  eqBandsRef: React.MutableRefObject<number[]>;
  isSlideOpen: boolean;
  panelSide?: 'left' | 'right' | 'center';
  cuteGestureSignal?: number;
  isLive?: boolean;
  isConnecting?: boolean;
  isMusicDancing?: boolean;
  isMusicListening?: boolean;
  musicBeatRef?: React.MutableRefObject<number>;
  danceStyleOffset?: number;
  activeTrackId?: string;
  facingBack?: { joe: boolean; jora: boolean };
  isPositionsSwapped?: boolean;
  customBackgroundUrl?: string | null;
  solidBackgroundColor?: string | null;
  onRobotClick?: (clickedRobot?: RobotCharacterId) => void;
}

interface HandRig {
  wrist: THREE.Group;
  fingers: THREE.Group[];
}

interface ArmRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  hand: HandRig;
}

interface RobotUnitMaterials {
  primary: THREE.Material;
  secondary: THREE.Material;
  pearl: THREE.Material;
  titanium: THREE.Material;
  darkJoint: THREE.Material;
  accentGlow: THREE.Material;
  goldAccent: THREE.Material;
}

interface RobotUnit {
  id: RobotCharacterId;
  stageGroup: THREE.Group;
  robotRoot: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: ArmRig;
  rightArm: ArmRig;
  antennaPivots: THREE.Group[];
  eqBarMeshes: THREE.Mesh[];
  eqBarMaterials: THREE.MeshStandardMaterial[];
  shadowPlane: THREE.Mesh;
  shadowPlaneMat: THREE.MeshBasicMaterial;
  teleportBeam: THREE.Mesh;
  teleportBeamMat: THREE.MeshBasicMaterial;
  teleportRing: THREE.Mesh;
  teleportRingMat: THREE.MeshBasicMaterial;
  teleportRingSecondary: THREE.Mesh;
  teleportRingSecondaryMat: THREE.MeshBasicMaterial;
  teleportParticles: THREE.Points;
  teleportParticlesMat: THREE.PointsMaterial;
  teleportParticlePositions: Float32Array;
  teleportParticleSeeds: Float32Array;
  teleportGlowLight: THREE.PointLight;
  visorController: VisorFaceController;
  chestPlateController: ChestNameplateController;
  buolCostumeParts: THREE.Object3D[];
  modernOnlyParts: THREE.Object3D[];
  // Per-unit animation & cinematic transition state
  presence: number;
  wasWanted: boolean;
  transitionPhase: 'hidden' | 'entering' | 'visible' | 'exiting';
  entranceProgress: number; // 0..1 smooth enter/exit timeline
  baseRotY: number; // decoupled damped yaw so spin-in never feeds back
  smoothPosY: number;
  smoothPosZ: number;
  smoothScaleX: number;
  smoothScaleY: number;
  smoothScaleZ: number;
  smoothFxIntensity: number;
  targetX: number;
  targetRotY: number;
  nextBlinkTime: number;
  blinkProgress: number;
  isBlinking: boolean;
  smoothMouth: number;
  lastVisorRenderTime: number;
  activeGesture: CuteGestureId | null;
  gestureStartTime: number;
  gestureDuration: number;
  nextGestureTime: number;
  lastGestureIndex: number;
  phaseOffset: number;
}

const _camTarget = new THREE.Vector3(0, 1.48, 0);

/**
 * Smooth rounded capsule-styled LatheGeometry torso.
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
 * Builds a sleek, rounded, cute-modern articulated arm with soft glossy armor,
 * pearl-titanium accent rings, glowing wrist cuffs, and 5 friendly fingers.
 */
function buildModernCuteArm(side: -1 | 1, mats: RobotUnitMaterials): ArmRig {
  const shoulder = new THREE.Group();

  const shoulderSocket = new THREE.Mesh(
    new THREE.SphereGeometry(0.082, 20, 16),
    mats.darkJoint
  );
  shoulder.add(shoulderSocket);

  const shoulderCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.primary
  );
  shoulderCap.position.set(side * 0.028, 0.024, 0);
  shoulderCap.rotation.z = -side * 0.42;
  shoulderCap.castShadow = true;
  shoulder.add(shoulderCap);

  const shoulderRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.114, 0.012, 12, 28, Math.PI * 1.15),
    mats.pearl
  );
  shoulderRing.position.set(side * 0.028, 0.018, 0);
  shoulderRing.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
  shoulder.add(shoulderRing);

  const shoulderGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.118, 0.006, 10, 28, Math.PI * 0.9),
    mats.accentGlow
  );
  shoulderGlow.position.set(side * 0.028, 0.02, 0.008);
  shoulderGlow.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
  shoulder.add(shoulderGlow);

  const upperArm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.14, 12, 20),
    mats.pearl
  );
  upperArm.position.set(side * 0.018, -0.155, 0);
  upperArm.castShadow = true;
  shoulder.add(upperArm);

  const bicepBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 0.09, 24),
    mats.secondary
  );
  bicepBand.position.set(side * 0.018, -0.155, 0);
  shoulder.add(bicepBand);

  const elbow = new THREE.Group();
  elbow.position.set(side * 0.018, -0.285, 0);
  shoulder.add(elbow);

  const elbowBall = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 18, 16),
    mats.titanium
  );
  elbow.add(elbowBall);

  const forearm = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.068, 0.145, 12, 22),
    mats.primary
  );
  forearm.position.set(0, -0.145, 0);
  forearm.castShadow = true;
  elbow.add(forearm);

  const wristCuff = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.009, 12, 28),
    mats.accentGlow
  );
  wristCuff.position.set(0, -0.235, 0);
  wristCuff.rotation.x = Math.PI * 0.5;
  elbow.add(wristCuff);

  const wrist = new THREE.Group();
  wrist.position.set(0, -0.275, 0);
  elbow.add(wrist);

  const wristSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 16, 14),
    mats.darkJoint
  );
  wrist.add(wristSphere);

  const palm = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 20, 16),
    mats.pearl
  );
  palm.scale.set(1.02, 0.96, 0.62);
  palm.position.set(0, -0.052, 0);
  palm.castShadow = true;
  wrist.add(palm);

  const palmPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.012, 18),
    mats.accentGlow
  );
  palmPad.rotation.x = Math.PI * 0.5;
  palmPad.position.set(0, -0.052, 0.032);
  wrist.add(palmPad);

  const fingers: THREE.Group[] = [];

  const thumb = new THREE.Group();
  thumb.position.set(-side * 0.054, -0.042, 0.012);
  thumb.rotation.z = side * 0.58;
  const thumbTip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.013, 0.032, 8, 12),
    mats.secondary
  );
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
      new THREE.CapsuleGeometry(0.011, spec.len * 0.6, 8, 12),
      mats.pearl
    );
    fBase.position.set(0, -spec.len * 0.35, 0);
    fGroup.add(fBase);

    const fTip = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0105, spec.len * 0.55, 8, 12),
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
    hand: { wrist, fingers },
  };
}

export const RobotStage3D: React.FC<RobotStage3DProps> = ({
  robotState,
  facialMood = 'neutral',
  activeRobots = 'joe',
  speakingRobot = 'joe',
  costumeMode = 'adat_buol',
  speechLevelRef,
  eqBandsRef,
  isSlideOpen,
  panelSide = 'right',
  cuteGestureSignal = 0,
  isLive = false,
  isMusicDancing = false,
  isMusicListening = false,
  musicBeatRef,
  danceStyleOffset = 0,
  activeTrackId = 'instrumen',
  facingBack = { joe: false, jora: false },
  isPositionsSwapped = false,
  customBackgroundUrl = null,
  solidBackgroundColor = null,
  onRobotClick,
}) => {
  const { isDay } = useAppThemeMode();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const robotStateRef = useRef<RobotAnimationState>(robotState);
  const facialMoodRef = useRef<RobotFacialMood>(facialMood);
  const activeRobotsRef = useRef<RobotCastMode>(activeRobots);
  const speakingRobotRef = useRef<RobotCastMode>(speakingRobot);
  const costumeModeRef = useRef<RobotCostumeMode>(costumeMode);
  const isSlideOpenRef = useRef<boolean>(isSlideOpen);
  const panelSideRef = useRef<'left' | 'right' | 'center'>(panelSide);
  const externalGestureSignalRef = useRef<number>(cuteGestureSignal);
  const isLiveRef = useRef<boolean>(isLive);
  const isMusicDancingRef = useRef<boolean>(isMusicDancing);
  const isMusicListeningRef = useRef<boolean>(isMusicListening);
  const musicBeatPropRef = useRef<React.MutableRefObject<number> | undefined>(musicBeatRef);
  const danceStyleOffsetRef = useRef<number>(danceStyleOffset);
  const activeTrackIdRef = useRef<string>(activeTrackId);
  const facingBackRef = useRef<{ joe: boolean; jora: boolean }>(facingBack);
  const isPositionsSwappedRef = useRef<boolean>(isPositionsSwapped);
  const customBackgroundUrlRef = useRef<string | null>(customBackgroundUrl);
  const solidBackgroundColorRef = useRef<string | null>(solidBackgroundColor);
  const applyStageBackgroundRef = useRef<((url: string) => void) | null>(null);
  const applySolidBackgroundRef = useRef<((hex: string | null) => void) | null>(null);
  const onRobotClickRef = useRef(onRobotClick);
  const [webglFallback, setWebglFallback] = useState(false);
  const [rendererEpoch, setRendererEpoch] = useState(0);
  const recoveryAttemptsRef = useRef(0);

  useEffect(() => {
    robotStateRef.current = robotState;
  }, [robotState]);

  useEffect(() => {
    facialMoodRef.current = facialMood;
  }, [facialMood]);

  useEffect(() => {
    activeRobotsRef.current = activeRobots;
  }, [activeRobots]);

  useEffect(() => {
    speakingRobotRef.current = speakingRobot;
  }, [speakingRobot]);

  useEffect(() => {
    costumeModeRef.current = costumeMode;
  }, [costumeMode]);

  useEffect(() => {
    isSlideOpenRef.current = isSlideOpen;
  }, [isSlideOpen]);

  useEffect(() => {
    panelSideRef.current = panelSide;
  }, [panelSide]);

  useEffect(() => {
    isLiveRef.current = isLive;
  }, [isLive]);

  useEffect(() => {
    externalGestureSignalRef.current = cuteGestureSignal;
  }, [cuteGestureSignal]);

  useEffect(() => {
    isMusicDancingRef.current = isMusicDancing;
  }, [isMusicDancing]);

  useEffect(() => {
    isMusicListeningRef.current = isMusicListening;
  }, [isMusicListening]);

  useEffect(() => {
    musicBeatPropRef.current = musicBeatRef;
  }, [musicBeatRef]);

  useEffect(() => {
    danceStyleOffsetRef.current = danceStyleOffset;
  }, [danceStyleOffset]);

  useEffect(() => {
    activeTrackIdRef.current = activeTrackId;
  }, [activeTrackId]);

  useEffect(() => {
    facingBackRef.current = facingBack;
  }, [facingBack]);

  useEffect(() => {
    isPositionsSwappedRef.current = isPositionsSwapped;
  }, [isPositionsSwapped]);

  useEffect(() => {
    onRobotClickRef.current = onRobotClick;
  }, [onRobotClick]);

  useEffect(() => {
    customBackgroundUrlRef.current = customBackgroundUrl ?? null;
    if (!solidBackgroundColorRef.current) {
      applyStageBackgroundRef.current?.(customBackgroundUrl || SCHOOL_COURTYARD_IMAGE);
    }
  }, [customBackgroundUrl]);

  useEffect(() => {
    solidBackgroundColorRef.current = solidBackgroundColor ?? null;
    applySolidBackgroundRef.current?.(solidBackgroundColor ?? null);
  }, [solidBackgroundColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'default',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const gl = renderer.getContext();
        if (!gl || gl.isContextLost()) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const initW = Math.max(1, container.clientWidth || window.innerWidth || 1280);
    const initH = Math.max(1, container.clientHeight || window.innerHeight || 720);

    renderer.setClearColor(0x0c4a6e, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.opacity = '0';
    renderer.domElement.style.transition = 'opacity 180ms ease-out';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    let isDisposed = false;
    let isContextLost = false;
    let frameId = 0;
    let recoveryTimer: number | null = null;

    const scheduleContextRecovery = () => {
      if (isDisposed || recoveryTimer !== null) return;
      if (recoveryAttemptsRef.current < 3) {
        recoveryAttemptsRef.current += 1;
        recoveryTimer = window.setTimeout(() => {
          recoveryTimer = null;
          if (!isDisposed) {
            setRendererEpoch((n) => n + 1);
          }
        }, 650);
      } else {
        setWebglFallback(true);
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      scheduleContextRecovery();
    };
    const handleContextRestored = () => {
      isContextLost = false;
      if (recoveryTimer !== null) {
        window.clearTimeout(recoveryTimer);
        recoveryTimer = null;
      }
      if (!isDisposed) {
        setRendererEpoch((n) => n + 1);
      }
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();

    // Render Kota Buol panorama directly inside WebGL scene.background (exact object-fit: cover)
    // so background + 3D robots share ONE opaque framebuffer with zero alpha-compositing GPU glitches.
    let bgTexture: THREE.Texture | null = null;
    let bgImgWidth = 1919;
    let bgImgHeight = 1080;

    const updateBgCover = (viewW: number, viewH: number) => {
      if (!bgTexture || viewW <= 0 || viewH <= 0 || bgImgWidth <= 0 || bgImgHeight <= 0) return;
      const viewAspect = viewW / viewH;
      const imgAspect = bgImgWidth / bgImgHeight;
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

    const revealCanvas = () => {
      if (!isDisposed) {
        renderer.domElement.style.opacity = '1';
      }
    };
    const revealFallbackTimer = window.setTimeout(revealCanvas, 450);

    let bgLoadToken = 0;
    const applyStageBackground = (url: string) => {
      if (solidBackgroundColorRef.current) return;
      const token = ++bgLoadToken;
      const img = new Image();
      if (!url.startsWith('blob:') && !url.startsWith('data:')) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (isDisposed || token !== bgLoadToken || solidBackgroundColorRef.current) return;
        bgImgWidth = img.naturalWidth || 1919;
        bgImgHeight = img.naturalHeight || 1080;
        const prevTex = bgTexture;
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        const canUseNp2Mipmaps = renderer.capabilities.isWebGL2;
        tex.minFilter = canUseNp2Mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = canUseNp2Mipmaps;
        tex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
        bgTexture = tex;
        updateBgCover(
          Math.max(1, container.clientWidth || initW),
          Math.max(1, container.clientHeight || initH)
        );
        scene.background = tex;
        if (prevTex && prevTex !== tex) {
          prevTex.dispose();
        }
        window.clearTimeout(revealFallbackTimer);
        revealCanvas();
      };
      img.onerror = () => {
        if (isDisposed || token !== bgLoadToken || solidBackgroundColorRef.current) return;
        if (url !== SCHOOL_COURTYARD_IMAGE) {
          applyStageBackground(SCHOOL_COURTYARD_IMAGE);
          return;
        }
        window.clearTimeout(revealFallbackTimer);
        revealCanvas();
      };
      img.src = url;
    };

    const applySolidBackground = (hex: string | null) => {
      if (hex) {
        bgLoadToken += 1;
        const col = new THREE.Color(hex);
        scene.background = col;
        renderer.setClearColor(col, 1);
        window.clearTimeout(revealFallbackTimer);
        revealCanvas();
      } else {
        applyStageBackground(customBackgroundUrlRef.current || SCHOOL_COURTYARD_IMAGE);
      }
    };

    applyStageBackgroundRef.current = applyStageBackground;
    applySolidBackgroundRef.current = applySolidBackground;
    if (solidBackgroundColorRef.current) {
      applySolidBackground(solidBackgroundColorRef.current);
    } else {
      applyStageBackground(customBackgroundUrlRef.current || SCHOOL_COURTYARD_IMAGE);
    }

    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      if (!renderer.getContext().isContextLost()) {
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRT.texture;
        pmremGenerator.dispose();
      }
    } catch {
      envRT = null;
    }

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 60);
    camera.position.set(0, 1.56, 5.45);

    const computeSideOffset = () => {
      const dist = Math.max(3.2, camera.position.z);
      const visHalfH = dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const visHalfW = visHalfH * camera.aspect;
      // When Slide Materi or Presensi is centered between BOTH robots, step JOE left & JORA right to frame the board cleanly
      if (isSlideOpenRef.current && panelSideRef.current === 'center') {
        return THREE.MathUtils.clamp(
          Math.min(visHalfW * 0.78, visHalfW - 0.42),
          0.72,
          2.55
        );
      }
      // Keep JOE cleanly on the left road and JORA cleanly on the right road without covering the center Tugu Kota Buol
      return THREE.MathUtils.clamp(
        Math.min(visHalfW * 0.57, visHalfW - 0.5),
        0.54,
        1.78
      );
    };

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(_camTarget);
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.minDistance = 3.2;
    controls.maxDistance = 7.4;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.55;
    controls.minAzimuthAngle = -Math.PI * 0.38;
    controls.maxAzimuthAngle = Math.PI * 0.38;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.update();

    // Warm golden-hour sunset 3-point lighting harmonizing with Kota Buol panorama
    const hemiLight = new THREE.HemisphereLight(0xfff1e0, 0x334155, 1.12);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff2dc, 2.2);
    keyLight.position.set(3.2, 5.4, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rimLight.position.set(-3.0, 3.2, -3.0);
    scene.add(rimLight);

    const rimPinkLight = new THREE.DirectionalLight(0xf472b6, 1.05);
    rimPinkLight.position.set(3.0, 3.0, -2.8);
    scene.add(rimPinkLight);

    // ==================== MATERIAL FACTORY ====================
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const makeGlossyMaterial = (opts: {
      color: number;
      metalness: number;
      roughness: number;
      clearcoat?: number;
      clearcoatRoughness?: number;
      emissive?: number;
      emissiveIntensity?: number;
      sheen?: number;
      sheenColor?: number;
    }): THREE.Material => {
      // Fast, universal MeshStandardMaterial compiles cleanly on every GPU without
      // triggering Windows/Android shader watchdog timeouts while keeping a glossy finish.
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
    };

    const contactShadowTexture = createContactShadowTexture();
    const sharedTorsoGeo = createRoundedTorsoGeometry();

    // Shared Kabupaten Buol Traditional Attire Textures & PBR Materials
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
      clearcoat: 0.65,
    });

    const buolGoldPearlMat = makeGlossyMaterial({
      color: 0xfef08a,
      emissive: 0xd97706,
      emissiveIntensity: 0.28,
      metalness: 0.9,
      roughness: 0.11,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const buolRubyGemMat = makeGlossyMaterial({
      color: 0xe11d48,
      emissive: 0x9f1239,
      emissiveIntensity: 0.35,
      metalness: 0.25,
      roughness: 0.12,
      clearcoat: 1.0,
    });

    const visorGlassOuterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.07,
      roughness: 0.06,
      metalness: 0.05,
      depthWrite: false,
    });

    const createMaterialsForCharacter = (charId: RobotCharacterId): RobotUnitMaterials => {
      const isJora = charId === 'jora';
      return {
        primary: makeGlossyMaterial({
          color: isJora ? 0xdb2777 : 0x133688, // Glossy Rose-Pink vs Royal Cobalt
          metalness: isJora ? 0.34 : 0.46,
          roughness: isJora ? 0.16 : 0.17,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        }),
        secondary: makeGlossyMaterial({
          color: isJora ? 0xf472b6 : 0x2563eb, // Sakura Pink vs Vibrant Sapphire
          metalness: isJora ? 0.28 : 0.38,
          roughness: 0.19,
          clearcoat: 0.92,
          clearcoatRoughness: 0.11,
        }),
        pearl: makeGlossyMaterial({
          color: isJora ? 0xfff1f5 : 0xe6eef9, // Warm Pearl-Blush vs Pearl-White
          metalness: 0.15,
          roughness: 0.18,
          clearcoat: 0.95,
          clearcoatRoughness: 0.1,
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
          clearcoat: 0.6,
        }),
      };
    };

    // ==================== COMPLETE ROBOT UNIT FACTORY (JOE & JORA — GROUNDED DIRECTLY ON ROAD) ====================
    const buildRobotUnit = (charId: RobotCharacterId): RobotUnit => {
      const isJora = charId === 'jora';
      const mats = createMaterialsForCharacter(charId);
      const glowHex = isJora ? 0xf472b6 : 0x38bdf8;
      const glowLightHex = isJora ? 0xf472b6 : 0x22d3ee;

      const stageGroup = new THREE.Group();
      scene.add(stageGroup);

      // Subtle light active ONLY during the brief cinematic arrival beam-in
      const teleportGlowLight = new THREE.PointLight(glowLightHex, 0, 4.0);
      teleportGlowLight.position.set(0, 0.85, 0.65);
      stageGroup.add(teleportGlowLight);

      // Soft, natural dark ground contact shadow directly under the boots (blends naturally into Kota Buol road)
      const shadowPlaneMat = new THREE.MeshBasicMaterial({
        map: contactShadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      });
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.18, 0.86),
        shadowPlaneMat
      );
      shadowPlane.rotation.x = -Math.PI * 0.5;
      shadowPlane.position.y = 0.004;
      stageGroup.add(shadowPlane);

      // Cinematic Arrival & Exit Hologram Teleport Column, Twin Counter-Rotating Rings & Rising Sparkles
      const teleportBeamMat = new THREE.MeshBasicMaterial({
        color: glowHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const teleportBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.78, 2.6, 36, 1, true),
        teleportBeamMat
      );
      teleportBeam.position.y = 1.3;
      teleportBeam.visible = false;
      stageGroup.add(teleportBeam);

      const teleportRingMat = new THREE.MeshBasicMaterial({
        color: isJora ? 0xfbcfe8 : 0xbae6fd,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const teleportRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.74, 0.024, 12, 48),
        teleportRingMat
      );
      teleportRing.rotation.x = Math.PI * 0.5;
      teleportRing.position.y = 0.12;
      teleportRing.visible = false;
      stageGroup.add(teleportRing);

      const teleportRingSecondaryMat = new THREE.MeshBasicMaterial({
        color: isJora ? 0xf472b6 : 0x38bdf8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const teleportRingSecondary = new THREE.Mesh(
        new THREE.TorusGeometry(0.58, 0.014, 10, 44),
        teleportRingSecondaryMat
      );
      teleportRingSecondary.rotation.x = Math.PI * 0.5;
      teleportRingSecondary.position.y = 0.25;
      teleportRingSecondary.visible = false;
      stageGroup.add(teleportRingSecondary);

      // Pre-allocated holographic sparkle motes (zero per-frame allocations)
      const TELEPORT_PARTICLE_COUNT = 36;
      const teleportParticlePositions = new Float32Array(TELEPORT_PARTICLE_COUNT * 3);
      const teleportParticleSeeds = new Float32Array(TELEPORT_PARTICLE_COUNT * 3);
      for (let i = 0; i < TELEPORT_PARTICLE_COUNT; i++) {
        // [angleOffset, radiusFactor, phaseOffset]
        teleportParticleSeeds[i * 3] = (i / TELEPORT_PARTICLE_COUNT) * Math.PI * 2 + (i % 5) * 0.27;
        teleportParticleSeeds[i * 3 + 1] = 0.42 + ((i * 37) % 100) / 100 * 0.42;
        teleportParticleSeeds[i * 3 + 2] = ((i * 53) % 100) / 100;
        teleportParticlePositions[i * 3] = 0;
        teleportParticlePositions[i * 3 + 1] = 0.5;
        teleportParticlePositions[i * 3 + 2] = 0;
      }
      const teleportParticleGeo = new THREE.BufferGeometry();
      teleportParticleGeo.setAttribute(
        'position',
        new THREE.BufferAttribute(teleportParticlePositions, 3)
      );
      const teleportParticlesMat = new THREE.PointsMaterial({
        color: isJora ? 0xfce7f3 : 0xe0f2fe,
        size: 0.068,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const teleportParticles = new THREE.Points(teleportParticleGeo, teleportParticlesMat);
      teleportParticles.visible = false;
      teleportParticles.frustumCulled = false;
      stageGroup.add(teleportParticles);

      // Robot Root resting directly on ground plane (y = 0, no podium!)
      const robotRoot = new THREE.Group();
      robotRoot.position.y = 0.0;
      stageGroup.add(robotRoot);

      // Legs
      const buildCuteLeg = (side: -1 | 1) => {
        const legGroup = new THREE.Group();
        legGroup.position.set(side * 0.165, 0.84, 0);

        const hip = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 16), mats.darkJoint);
        legGroup.add(hip);

        const thigh = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.088, 0.17, 12, 20),
          mats.pearl
        );
        thigh.position.set(0, -0.17, 0);
        thigh.castShadow = true;
        legGroup.add(thigh);

        const thighPad = new THREE.Mesh(
          new THREE.SphereGeometry(0.058, 16, 14),
          mats.secondary
        );
        thighPad.scale.set(0.45, 1.3, 0.85);
        thighPad.position.set(side * 0.075, -0.17, 0);
        legGroup.add(thighPad);

        const knee = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 16), mats.titanium);
        knee.position.set(0, -0.355, 0);
        legGroup.add(knee);

        const kneeCap = new THREE.Mesh(
          new THREE.SphereGeometry(0.052, 16, 14),
          mats.primary
        );
        kneeCap.scale.set(0.95, 0.95, 0.55);
        kneeCap.position.set(0, -0.355, 0.052);
        legGroup.add(kneeCap);

        const shin = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.085, 0.21, 12, 22),
          mats.primary
        );
        shin.position.set(0, -0.56, 0);
        shin.castShadow = true;
        legGroup.add(shin);

        const ankleRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.082, 0.01, 10, 26),
          mats.accentGlow
        );
        ankleRing.rotation.x = Math.PI * 0.5;
        ankleRing.position.set(0, -0.69, 0);
        legGroup.add(ankleRing);

        const bootUpper = new THREE.Mesh(
          new THREE.SphereGeometry(0.115, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
          mats.primary
        );
        bootUpper.scale.set(0.86, 0.95, 1.38);
        bootUpper.position.set(0, -0.815, 0.05);
        bootUpper.castShadow = true;
        legGroup.add(bootUpper);

        const bootSole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.102, 0.108, 0.032, 26),
          mats.pearl
        );
        bootSole.scale.set(0.92, 1, 1.38);
        bootSole.position.set(0, -0.824, 0.05);
        legGroup.add(bootSole);

        const bootToeGlow = new THREE.Mesh(
          new THREE.TorusGeometry(0.098, 0.008, 10, 28, Math.PI * 0.65),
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

      // Pelvis (+ cute subtle flared peplum skirt trim for JORA!)
      const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.225, 26, 18), mats.pearl);
      pelvis.scale.set(1.06, 0.62, 0.88);
      pelvis.position.set(0, 0.86, 0);
      pelvis.castShadow = true;
      robotRoot.add(pelvis);

      const buolCostumeParts: THREE.Object3D[] = [];
      const modernOnlyParts: THREE.Object3D[] = [];

      if (isJora) {
        const peplumGroup = new THREE.Group();
        const peplumSkirt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.305, 0.16, 36, 1, true),
          mats.secondary
        );
        peplumSkirt.position.set(0, 0.835, 0);
        peplumSkirt.castShadow = true;
        peplumGroup.add(peplumSkirt);

        const peplumHem = new THREE.Mesh(
          new THREE.TorusGeometry(0.305, 0.011, 10, 36),
          mats.pearl
        );
        peplumHem.rotation.x = Math.PI * 0.5;
        peplumHem.position.set(0, 0.758, 0);
        peplumGroup.add(peplumHem);
        robotRoot.add(peplumGroup);
        modernOnlyParts.push(peplumGroup);
      }

      const waistRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.205, 0.022, 12, 32),
        mats.primary
      );
      waistRing.rotation.x = Math.PI * 0.5;
      waistRing.position.set(0, 0.93, 0);
      robotRoot.add(waistRing);

      const beltGem = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 16, 14),
        mats.goldAccent
      );
      beltGem.scale.set(1.3, 0.85, 0.55);
      beltGem.position.set(0, 0.93, 0.21);
      robotRoot.add(beltGem);

      // Torso
      const torsoGroup = new THREE.Group();
      torsoGroup.position.set(0, 0.95, 0);
      robotRoot.add(torsoGroup);

      const chestShell = new THREE.Mesh(sharedTorsoGeo, mats.primary);
      chestShell.scale.set(1.04, 1.0, 0.86);
      chestShell.castShadow = true;
      torsoGroup.add(chestShell);

      const collarWrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.175, 0.034, 14, 36),
        mats.pearl
      );
      collarWrap.rotation.x = Math.PI * 0.45;
      collarWrap.position.set(0, 0.57, 0.02);
      torsoGroup.add(collarWrap);

      const collarAccentLine = new THREE.Mesh(
        new THREE.TorusGeometry(0.195, 0.008, 10, 36),
        mats.accentGlow
      );
      collarAccentLine.rotation.x = Math.PI * 0.45;
      collarAccentLine.position.set(0, 0.565, 0.025);
      torsoGroup.add(collarAccentLine);

      const backPod = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.135, 0.16, 12, 22),
        mats.pearl
      );
      backPod.scale.set(1.25, 1.0, 0.65);
      backPod.position.set(0, 0.34, -0.25);
      backPod.castShadow = true;
      torsoGroup.add(backPod);

      const backPodGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.012, 10, 28),
        mats.accentGlow
      );
      backPodGlow.position.set(0, 0.34, -0.34);
      torsoGroup.add(backPodGlow);

      const chestPlateController = new ChestNameplateController(maxAniso, charId);
      const emblemMat = new THREE.MeshBasicMaterial({
        map: chestPlateController.texture,
        toneMapped: false,
      });

      const emblemFrame = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.23, 0.1),
        mats.pearl
      );
      emblemFrame.position.set(0, 0.34, 0.27);
      torsoGroup.add(emblemFrame);

      const emblemPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.338, 0.208),
        emblemMat
      );
      emblemPlate.position.set(0, 0.34, 0.323);
      torsoGroup.add(emblemPlate);

      // Neck & Head
      const neck = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.082, 0.12, 20),
        mats.titanium
      );
      neck.position.set(0, 0.64, 0);
      torsoGroup.add(neck);

      const headGroup = new THREE.Group();
      headGroup.position.set(0, 0.72, 0);
      torsoGroup.add(headGroup);

      const helmetMain = new THREE.Mesh(
        new THREE.SphereGeometry(0.295, 36, 28),
        mats.primary
      );
      helmetMain.scale.set(1.08, 0.98, 0.9);
      helmetMain.position.set(0, 0.22, -0.045);
      helmetMain.castShadow = true;
      headGroup.add(helmetMain);

      const headArch = new THREE.Mesh(
        new THREE.TorusGeometry(0.305, 0.026, 14, 40, Math.PI * 1.05),
        mats.pearl
      );
      headArch.position.set(0, 0.225, -0.005);
      headArch.rotation.z = -0.08;
      headGroup.add(headArch);

      const headArchGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.312, 0.008, 10, 40, Math.PI * 0.92),
        mats.accentGlow
      );
      headArchGlow.position.set(0, 0.23, 0.01);
      headArchGlow.rotation.z = 0.12;
      headGroup.add(headArchGlow);

      // Twin Ear Pods + Antennas
      const antennaPivots: THREE.Group[] = [];
      for (const side of [-1, 1] as const) {
        const earPod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.065, 24),
          mats.pearl
        );
        earPod.rotation.z = Math.PI * 0.5;
        earPod.position.set(side * 0.31, 0.215, 0);
        headGroup.add(earPod);

        const earCenter = new THREE.Mesh(
          new THREE.SphereGeometry(0.056, 18, 14),
          mats.secondary
        );
        earCenter.scale.set(0.45, 1, 1);
        earCenter.position.set(side * 0.34, 0.215, 0);
        headGroup.add(earCenter);

        const earRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.074, 0.01, 12, 28),
          mats.accentGlow
        );
        earRing.rotation.y = Math.PI * 0.5;
        earRing.position.set(side * 0.345, 0.215, 0);
        headGroup.add(earRing);

        const antGroup = new THREE.Group();
        antGroup.position.set(side * 0.285, 0.31, -0.01);
        antGroup.rotation.z = -side * 0.28;

        const antStem = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.011, 0.11, 8, 12),
          mats.pearl
        );
        antStem.position.set(0, 0.065, 0);
        antGroup.add(antStem);

        const antTip = new THREE.Mesh(
          new THREE.SphereGeometry(0.026, 16, 14),
          mats.goldAccent
        );
        antTip.position.set(0, 0.135, 0);
        antGroup.add(antTip);

        const antHalo = new THREE.Mesh(
          new THREE.TorusGeometry(0.032, 0.005, 8, 20),
          mats.accentGlow
        );
        antHalo.rotation.x = Math.PI * 0.5;
        antHalo.position.set(0, 0.135, 0);
        antGroup.add(antHalo);

        headGroup.add(antGroup);
        antennaPivots.push(antGroup);
      }

      // Clean sleek forehead crest gem on both JOE and JORA (no ribbon bow)
      const foreheadSun = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 18, 16),
        mats.goldAccent
      );
      foreheadSun.scale.set(1.0, 1.0, 0.5);
      foreheadSun.position.set(0, 0.452, 0.19);
      headGroup.add(foreheadSun);

      const foreheadRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.044, 0.006, 8, 20),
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
        new THREE.CylinderGeometry(0.228, 0.238, 0.1, 48),
        mats.darkJoint
      );
      visorBacking.rotation.x = Math.PI * 0.5;
      visorBacking.scale.set(1.14, 1, 0.96);
      visorBacking.position.set(0, 0.222, 0.212);
      headGroup.add(visorBacking);

      const visorBezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.228, 0.025, 16, 48),
        mats.pearl
      );
      visorBezel.scale.set(1.14, 0.96, 0.55);
      visorBezel.position.set(0, 0.222, 0.264);
      headGroup.add(visorBezel);

      const visorScreen = new THREE.Mesh(new THREE.CircleGeometry(0.224, 48), visorMat);
      visorScreen.scale.set(1.13, 0.95, 1);
      visorScreen.position.set(0, 0.222, 0.27);
      headGroup.add(visorScreen);

      const visorGlass = new THREE.Mesh(
        new THREE.SphereGeometry(
          0.232,
          30,
          22,
          Math.PI * 0.12,
          Math.PI * 0.76,
          Math.PI * 0.18,
          Math.PI * 0.64
        ),
        visorGlassOuterMat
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
      const chinPod = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.036, 0.15, 10, 18),
        mats.darkJoint
      );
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

      // Arms
      const leftArm = buildModernCuteArm(-1, mats);
      leftArm.shoulder.position.set(-0.365, 0.47, 0);
      torsoGroup.add(leftArm.shoulder);

      const rightArm = buildModernCuteArm(1, mats);
      rightArm.shoulder.position.set(0.365, 0.47, 0);
      torsoGroup.add(rightArm.shoulder);

      // ==================== BUSANA ADAT DAERAH KABUPATEN BUOL ====================
      // Authentic traditional Buol royal black velvet, golden yellow silk & gold songket weave
      // Harmonizes with the traditional Buol figures atop the Tugu Kota Buol panorama!
      if (!isJora) {
        // ---- JOE: Busana Adat Putra Kabupaten Buol ----
        // 1. Songkok / Kopiah Adat Buol (tapered black velvet cap + woven gold songket band + royal crest)
        // JOE's traditional Buol Songkok Taud (black velvet with golden mustika & pearl accents)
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
          new THREE.LatheGeometry(songkokProfile, 36),
          buolBlackVelvetMat
        );
        songkokBody.scale.set(1.06, 1.0, 0.93);
        songkokBody.castShadow = true;
        songkokGroup.add(songkokBody);

        const songkokGoldBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.228, 0.239, 0.072, 36, 1, true),
          buolGoldSashMat
        );
        songkokGoldBand.scale.set(1.07, 1.0, 0.94);
        songkokGoldBand.position.y = 0.044;
        songkokGroup.add(songkokGoldBand);

        const songkokRimBottom = new THREE.Mesh(
          new THREE.TorusGeometry(0.242, 0.011, 10, 36),
          buolRoyalGoldMat
        );
        songkokRimBottom.rotation.x = Math.PI * 0.5;
        songkokRimBottom.scale.set(1.06, 0.93, 1.0);
        songkokRimBottom.position.y = 0.008;
        songkokGroup.add(songkokRimBottom);

        // Royal Buol Golden Mustika (Mustika Emas): keep front-most mustika elevated at center,
        // and lower all left, right, and surrounding mustika closer to the lower Songkok band
        const mustikaCount = 14;
        const frontMustikaY = 0.126;
        const frontMustikaRx = 0.242;
        const frontMustikaRz = 0.213;
        const sideMustikaY = 0.068;
        const sideMustikaRx = 0.253;
        const sideMustikaRz = 0.222;
        const mustikaGeo = new THREE.OctahedronGeometry(0.028, 0);
        const mustikaRingMesh = new THREE.InstancedMesh(
          mustikaGeo,
          buolRoyalGoldMat,
          mustikaCount
        );
        const mustikaBezelGeo = new THREE.TorusGeometry(0.0235, 0.0046, 8, 16);
        const mustikaBezelMesh = new THREE.InstancedMesh(
          mustikaBezelGeo,
          buolRoyalGoldMat,
          mustikaCount
        );
        const mustikaDummy = new THREE.Object3D();
        mustikaDummy.rotation.order = 'YXZ';

        for (let i = 0; i < mustikaCount; i++) {
          // Start at Math.PI * 0.5 so index 0 sits dead-center on the front (+Z) of the Songkok
          const theta = Math.PI * 0.5 + (i / mustikaCount) * Math.PI * 2;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const isFrontHero = i === 0;
          const posY = isFrontHero ? frontMustikaY : sideMustikaY;
          const rx = isFrontHero ? frontMustikaRx : sideMustikaRx;
          const rz = isFrontHero ? frontMustikaRz : sideMustikaRz;
          const tiltX = isFrontHero ? -0.18 : -0.12;
          const nx = cosT / rx;
          const nz = sinT / rz;
          const faceYaw = Math.atan2(nx, nz);
          const sizeMul = isFrontHero ? 1.18 : 0.98;

          // Faceted diamond-cut golden mustika gem seated flush along tapered songkok wall
          mustikaDummy.position.set(cosT * rx, posY, sinT * rz);
          mustikaDummy.rotation.set(tiltX, faceYaw, 0);
          mustikaDummy.scale.set(0.86 * sizeMul, 1.36 * sizeMul, 0.52 * sizeMul);
          mustikaDummy.updateMatrix();
          mustikaRingMesh.setMatrixAt(i, mustikaDummy.matrix);

          // Oval golden bezel frame hugging each mustika against the songkok wall
          mustikaDummy.position.set(
            cosT * (rx - 0.003),
            posY,
            sinT * (rz - 0.003)
          );
          mustikaDummy.rotation.set(tiltX, faceYaw, 0);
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

        // Gleaming Golden Pearls (Mutiara Emas) encircling the bottom rim and subtly accenting the lowered side mustika band
        const bottomPearlCount = 26;
        const midPearlCount = mustikaCount;
        const totalSongkokPearls = bottomPearlCount + midPearlCount;
        const songkokPearlGeo = new THREE.SphereGeometry(0.0155, 12, 10);
        const songkokPearls = new THREE.InstancedMesh(
          songkokPearlGeo,
          buolGoldPearlMat,
          totalSongkokPearls
        );
        const pearlDummy = new THREE.Object3D();
        let pIdx = 0;

        // Bottom rim full-circle golden pearl ring
        for (let i = 0; i < bottomPearlCount; i++) {
          const theta = (i / bottomPearlCount) * Math.PI * 2;
          pearlDummy.position.set(
            Math.cos(theta) * 0.258,
            0.014,
            Math.sin(theta) * 0.227
          );
          pearlDummy.scale.setScalar(1.0);
          pearlDummy.updateMatrix();
          songkokPearls.setMatrixAt(pIdx++, pearlDummy.matrix);
        }

        // Alternating golden pearl accents nestled between the lowered side mustika around the songkok
        for (let i = 0; i < midPearlCount; i++) {
          const theta = Math.PI * 0.5 + ((i + 0.5) / midPearlCount) * Math.PI * 2;
          pearlDummy.position.set(
            Math.cos(theta) * 0.252,
            sideMustikaY,
            Math.sin(theta) * 0.221
          );
          pearlDummy.scale.setScalar(0.82);
          pearlDummy.updateMatrix();
          songkokPearls.setMatrixAt(pIdx++, pearlDummy.matrix);
        }

        songkokPearls.instanceMatrix.needsUpdate = true;
        songkokPearls.computeBoundingSphere();
        songkokGroup.add(songkokPearls);

        headGroup.add(songkokGroup);
        buolCostumeParts.push(songkokGroup);

        // 2. Baju Adat Putra Buol (Black velvet ceremonial tunic + Mandarin gold collar + diagonal gold songket sash)
        const joeTunicGroup = new THREE.Group();

        const tunicShell = new THREE.Mesh(sharedTorsoGeo, buolBlackVelvetMat);
        tunicShell.scale.set(1.068, 1.015, 0.888);
        tunicShell.castShadow = true;
        joeTunicGroup.add(tunicShell);

        // High Mandarin collar with gold trim
        const mandarinCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.145, 0.168, 0.088, 32, 1, true),
          buolBlackVelvetMat
        );
        mandarinCollar.position.set(0, 0.61, 0.008);
        joeTunicGroup.add(mandarinCollar);

        const collarGoldRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.148, 0.01, 10, 32),
          buolRoyalGoldMat
        );
        collarGoldRim.rotation.x = Math.PI * 0.5;
        collarGoldRim.position.set(0, 0.65, 0.008);
        joeTunicGroup.add(collarGoldRim);

        // Gold ornamental trim bands along the lower tunic hem & flanking chest emblem
        const tunicHemGold = new THREE.Mesh(
          new THREE.TorusGeometry(0.246, 0.011, 10, 36),
          buolRoyalGoldMat
        );
        tunicHemGold.rotation.x = Math.PI * 0.5;
        tunicHemGold.scale.set(1.06, 0.88, 1);
        tunicHemGold.position.set(0, 0.055, 0);
        joeTunicGroup.add(tunicHemGold);

        for (const s of [-1, 1] as const) {
          const chestGoldStripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.018, 0.34, 0.018),
            buolRoyalGoldMat
          );
          chestGoldStripe.position.set(s * 0.215, 0.34, 0.255);
          chestGoldStripe.rotation.y = s * 0.32;
          joeTunicGroup.add(chestGoldStripe);
        }

        // Diagonal Golden Songket Selempang (Sash from left shoulder to right hip)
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
          new THREE.TubeGeometry(sashCurve, 56, 0.038, 10, true),
          buolGoldSashMat
        );
        sashMesh.scale.set(1.02, 1.0, 0.96);
        joeTunicGroup.add(sashMesh);

        // Ornate gold brooch pin on left shoulder holding the sash
        const shoulderBrooch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.014, 16),
          buolRoyalGoldMat
        );
        shoulderBrooch.rotation.x = Math.PI * 0.45;
        shoulderBrooch.position.set(-0.22, 0.52, 0.185);
        joeTunicGroup.add(shoulderBrooch);

        torsoGroup.add(joeTunicGroup);
        buolCostumeParts.push(joeTunicGroup);

        // 3. Arm traditional black-velvet sleeve accents & gold songket cuffs
        for (const [arm, side] of [
          [leftArm, -1],
          [rightArm, 1],
        ] as const) {
          const shoulderEp = new THREE.Mesh(
            new THREE.TorusGeometry(0.122, 0.013, 10, 28, Math.PI * 1.15),
            buolRoyalGoldMat
          );
          shoulderEp.position.set(side * 0.028, 0.034, 0);
          shoulderEp.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
          arm.shoulder.add(shoulderEp);
          buolCostumeParts.push(shoulderEp);

          const sleeveOverlay = new THREE.Mesh(
            new THREE.CylinderGeometry(0.078, 0.076, 0.16, 20),
            buolBlackVelvetMat
          );
          sleeveOverlay.position.set(side * 0.018, -0.155, 0);
          arm.shoulder.add(sleeveOverlay);
          buolCostumeParts.push(sleeveOverlay);

          const forearmSleeve = new THREE.Mesh(
            new THREE.CylinderGeometry(0.072, 0.068, 0.165, 20),
            buolBlackVelvetMat
          );
          forearmSleeve.position.set(0, -0.145, 0);
          arm.elbow.add(forearmSleeve);
          buolCostumeParts.push(forearmSleeve);

          const goldWristBand = new THREE.Mesh(
            new THREE.CylinderGeometry(0.071, 0.071, 0.042, 22),
            buolGoldSashMat
          );
          goldWristBand.position.set(0, -0.218, 0);
          arm.elbow.add(goldWristBand);
          buolCostumeParts.push(goldWristBand);
        }

        // 4. Kain Sampot / Sarung Lipat Kuning Emas Buol + Pending Emas at Waist (robotRoot)
        const joeWaistGroup = new THREE.Group();
        const sampotProfile: THREE.Vector2[] = [
          new THREE.Vector2(0.242, 0.94),
          new THREE.Vector2(0.268, 0.84),
          new THREE.Vector2(0.285, 0.68),
          new THREE.Vector2(0.296, 0.56),
        ];
        const sampotSarung = new THREE.Mesh(
          new THREE.LatheGeometry(sampotProfile, 36),
          buolYellowSilkMat
        );
        sampotSarung.scale.set(1.06, 1.0, 0.9);
        sampotSarung.castShadow = true;
        joeWaistGroup.add(sampotSarung);

        // Royal Golden Waist Belt (Pending Emas)
        const pendingBelt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.248, 0.252, 0.058, 36),
          buolRoyalGoldMat
        );
        pendingBelt.scale.set(1.05, 1.0, 0.9);
        pendingBelt.position.set(0, 0.935, 0);
        joeWaistGroup.add(pendingBelt);

        const pendingBuckle = new THREE.Mesh(
          new THREE.SphereGeometry(0.056, 18, 16),
          buolRoyalGoldMat
        );
        pendingBuckle.scale.set(1.35, 0.85, 0.45);
        pendingBuckle.position.set(0, 0.935, 0.232);
        joeWaistGroup.add(pendingBuckle);

        const buckleCenterGem = new THREE.Mesh(
          new THREE.SphereGeometry(0.022, 14, 12),
          buolRubyGemMat
        );
        buckleCenterGem.scale.set(1.2, 0.85, 0.5);
        buckleCenterGem.position.set(0, 0.935, 0.255);
        joeWaistGroup.add(buckleCenterGem);

        // Ceremonial black-velvet trouser overlays & gold ankle borders on lower legs
        for (const side of [-1, 1] as const) {
          const trouserShin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.092, 0.089, 0.34, 20),
            buolBlackVelvetMat
          );
          trouserShin.position.set(side * 0.165, 0.33, 0);
          joeWaistGroup.add(trouserShin);

          const ankleGoldTrim = new THREE.Mesh(
            new THREE.CylinderGeometry(0.092, 0.092, 0.044, 22),
            buolGoldSashMat
          );
          ankleGoldTrim.position.set(side * 0.165, 0.168, 0);
          joeWaistGroup.add(ankleGoldTrim);
        }

        robotRoot.add(joeWaistGroup);
        buolCostumeParts.push(joeWaistGroup);
      } else {
        // ---- JORA: Busana Adat Putri Kabupaten Buol (Matching Tugu Kota Buol Putri!) ----
        // 1. Kerudung / Selendang Adat Buol Hitam Berenda Emas + Hiasan Mahkota Emas (NO ribbon bow!)
        // JORA's traditional Buol Haruas (black velvet draped head-shawl with golden embroidered border)
        const kerudungGroup = new THREE.Group();

        // Outer black velvet hood curving neatly around back, crown & sides while leaving visor 100% clear
        const hoodShell = new THREE.Mesh(
          new THREE.SphereGeometry(
            0.318,
            36,
            26,
            Math.PI * 0.14,
            Math.PI * 1.72,
            0.05,
            Math.PI * 0.78
          ),
          buolBlackVelvetMat
        );
        hoodShell.scale.set(1.1, 1.02, 0.96);
        hoodShell.rotation.y = Math.PI * 0.5;
        hoodShell.position.set(0, 0.228, -0.055);
        hoodShell.castShadow = true;
        kerudungGroup.add(hoodShell);

        // Longer flowing side-drape panels of JORA's black velvet kerudung framing her cheeks & neck
        for (const side of [-1, 1] as const) {
          const veilSide = new THREE.Mesh(
            new THREE.CylinderGeometry(0.082, 0.115, 0.52, 18, 1, true, 0, Math.PI * 1.25),
            buolBlackVelvetMat
          );
          veilSide.position.set(side * 0.28, -0.02, -0.025);
          veilSide.rotation.y = side > 0 ? -Math.PI * 0.35 : Math.PI * 0.15;
          veilSide.rotation.z = side * 0.11;
          kerudungGroup.add(veilSide);

          // Shimmering vertical gold embroidery trim along each upper veil drape edge
          const veilGoldBorder = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 0.5, 10),
            buolRoyalGoldMat
          );
          veilGoldBorder.position.set(side * 0.285, -0.015, 0.088);
          veilGoldBorder.rotation.z = side * 0.1;
          kerudungGroup.add(veilGoldBorder);
        }

        // Upper back veil drape transitioning smoothly into the long torso kerudung cape
        const backVeil = new THREE.Mesh(
          new THREE.CylinderGeometry(0.255, 0.325, 0.48, 24, 1, true, Math.PI * 0.55, Math.PI * 0.9),
          buolBlackVelvetMat
        );
        backVeil.position.set(0, -0.03, -0.105);
        kerudungGroup.add(backVeil);

        // Long graceful lower Kerudung / Selendang Adat Buol draped down to waist/hip level (attached to torsoGroup so arms & head move freely!)
        const joraLongKerudungGroup = new THREE.Group();

        // Long flowing back veil cape from shoulders down past the waist (y = 0.64 -> -0.14)
        const longBackProfile: THREE.Vector2[] = [
          new THREE.Vector2(0.295, 0.65),
          new THREE.Vector2(0.355, 0.42),
          new THREE.Vector2(0.388, 0.15),
          new THREE.Vector2(0.415, -0.14),
        ];
        const longBackCape = new THREE.Mesh(
          new THREE.LatheGeometry(longBackProfile, 30, Math.PI * 0.58, Math.PI * 0.84),
          buolBlackVelvetMat
        );
        longBackCape.position.set(0, 0, -0.055);
        longBackCape.castShadow = true;
        joraLongKerudungGroup.add(longBackCape);

        // Rich gold songket lower hem border along the long back veil edge
        const longBackGoldHem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.412, 0.418, 0.048, 28, 1, true, Math.PI * 0.58, Math.PI * 0.84),
          buolGoldSashMat
        );
        longBackGoldHem.position.set(0, -0.118, -0.055);
        joraLongKerudungGroup.add(longBackGoldHem);

        // Long graceful front-side kerudung panels draping elegantly down past JORA's shoulders to her waist
        for (const side of [-1, 1] as const) {
          const longSideCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.255, 0.62, 0.06),
            new THREE.Vector3(side * 0.292, 0.44, 0.145),
            new THREE.Vector3(side * 0.302, 0.22, 0.168),
            new THREE.Vector3(side * 0.295, -0.04, 0.145),
          ]);
          const longSidePanel = new THREE.Mesh(
            new THREE.TubeGeometry(longSideCurve, 28, 0.062, 10, false),
            buolBlackVelvetMat
          );
          longSidePanel.scale.set(0.95, 1.0, 0.34);
          longSidePanel.castShadow = true;
          joraLongKerudungGroup.add(longSidePanel);

          // Continuous golden embroidery border edging the inner side of the long kerudung drape
          const longGoldEdgeCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.215, 0.61, 0.11),
            new THREE.Vector3(side * 0.244, 0.43, 0.195),
            new THREE.Vector3(side * 0.252, 0.21, 0.215),
            new THREE.Vector3(side * 0.246, -0.045, 0.192),
          ]);
          const longGoldEdge = new THREE.Mesh(
            new THREE.TubeGeometry(longGoldEdgeCurve, 24, 0.012, 8, false),
            buolRoyalGoldMat
          );
          joraLongKerudungGroup.add(longGoldEdge);

          // Decorative golden hem band & pearl tassel at the bottom tip of each long kerudung drape
          const tipGoldBand = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, 0.03, 0.028),
            buolGoldSashMat
          );
          tipGoldBand.position.set(side * 0.285, -0.042, 0.155);
          tipGoldBand.rotation.y = side * 0.32;
          joraLongKerudungGroup.add(tipGoldBand);

          for (let g = -1; g <= 1; g++) {
            const tipPearl = new THREE.Mesh(
              new THREE.SphereGeometry(0.013, 10, 8),
              buolGoldPearlMat
            );
            tipPearl.position.set(side * 0.285 + g * 0.032, -0.064, 0.162);
            joraLongKerudungGroup.add(tipPearl);
          }
        }

        torsoGroup.add(joraLongKerudungGroup);
        buolCostumeParts.push(joraLongKerudungGroup);

        // Iconic golden embroidered arch bordering the front of the Buol kerudung
        const kerudungGoldArch = new THREE.Mesh(
          new THREE.TorusGeometry(0.312, 0.017, 12, 42, Math.PI * 1.12),
          buolRoyalGoldMat
        );
        kerudungGoldArch.position.set(0, 0.22, 0.145);
        kerudungGoldArch.rotation.z = -0.18;
        kerudungGroup.add(kerudungGoldArch);

        // Delicate beaded gold sigar pearls along the upper kerudung arch
        for (let b = -3; b <= 3; b++) {
          const angle = Math.PI * 0.5 + b * 0.22;
          const bead = new THREE.Mesh(
            new THREE.SphereGeometry(0.017, 12, 10),
            b === 0 ? buolRubyGemMat : buolRoyalGoldMat
          );
          bead.position.set(
            Math.cos(angle) * 0.305,
            0.22 + Math.sin(angle) * 0.305,
            0.168
          );
          kerudungGroup.add(bead);
        }

        // Royal Buol golden forehead crown ornament (dignified traditional crest)
        const crownCrest = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.038, 0),
          buolRoyalGoldMat
        );
        crownCrest.scale.set(0.9, 1.3, 0.42);
        crownCrest.position.set(0, 0.542, 0.142);
        kerudungGroup.add(crownCrest);

        headGroup.add(kerudungGroup);
        buolCostumeParts.push(kerudungGroup);

        // 2. Baju Adat Putri Buol (Radiant Golden Yellow silk blouse + layered golden necklace)
        const joraBlouseGroup = new THREE.Group();

        const blouseShell = new THREE.Mesh(sharedTorsoGeo, buolYellowSilkMat);
        blouseShell.scale.set(1.068, 1.015, 0.888);
        blouseShell.castShadow = true;
        joraBlouseGroup.add(blouseShell);

        // Layered Traditional Buol Gold Necklace (Kalung Susun Emas)
        const necklaceTier1 = new THREE.Mesh(
          new THREE.TorusGeometry(0.192, 0.013, 10, 34, Math.PI * 1.1),
          buolRoyalGoldMat
        );
        necklaceTier1.rotation.set(Math.PI * 0.42, 0, Math.PI * 0.95);
        necklaceTier1.position.set(0, 0.552, 0.035);
        joraBlouseGroup.add(necklaceTier1);

        const necklaceTier2 = new THREE.Mesh(
          new THREE.TorusGeometry(0.225, 0.011, 10, 36, Math.PI * 0.95),
          buolRoyalGoldMat
        );
        necklaceTier2.rotation.set(Math.PI * 0.36, 0, Math.PI * 1.02);
        necklaceTier2.position.set(0, 0.515, 0.055);
        joraBlouseGroup.add(necklaceTier2);

        // Hanging golden necklace pendant medallions
        for (let p = -2; p <= 2; p++) {
          const ang = p * 0.28;
          const pendant = new THREE.Mesh(
            new THREE.OctahedronGeometry(p === 0 ? 0.022 : 0.015, 0),
            p === 0 ? buolRubyGemMat : buolRoyalGoldMat
          );
          pendant.position.set(
            Math.sin(ang) * 0.18,
            0.495 - Math.abs(p) * 0.008,
            0.22 + Math.cos(ang) * 0.045
          );
          joraBlouseGroup.add(pendant);
        }

        // Golden decorative blouse border at the waist hem
        const blouseGoldBorder = new THREE.Mesh(
          new THREE.TorusGeometry(0.242, 0.011, 10, 36),
          buolRoyalGoldMat
        );
        blouseGoldBorder.rotation.x = Math.PI * 0.5;
        blouseGoldBorder.scale.set(1.06, 0.88, 1);
        blouseGoldBorder.position.set(0, 0.035, 0);
        joraBlouseGroup.add(blouseGoldBorder);

        torsoGroup.add(joraBlouseGroup);
        buolCostumeParts.push(joraBlouseGroup);

        // 3. Golden Yellow Silk Sleeves & Ornate Buol Gold Bangles on JORA's arms
        for (const [arm, side] of [
          [leftArm, -1],
          [rightArm, 1],
        ] as const) {
          const sleeveUpper = new THREE.Mesh(
            new THREE.CylinderGeometry(0.082, 0.078, 0.165, 20),
            buolYellowSilkMat
          );
          sleeveUpper.position.set(side * 0.018, -0.155, 0);
          arm.shoulder.add(sleeveUpper);
          buolCostumeParts.push(sleeveUpper);

          const shoulderGoldTrim = new THREE.Mesh(
            new THREE.TorusGeometry(0.122, 0.012, 10, 28, Math.PI * 1.15),
            buolRoyalGoldMat
          );
          shoulderGoldTrim.position.set(side * 0.028, 0.03, 0);
          shoulderGoldTrim.rotation.set(Math.PI * 0.5, 0, -side * 0.42);
          arm.shoulder.add(shoulderGoldTrim);
          buolCostumeParts.push(shoulderGoldTrim);

          const sleeveForearm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.072, 0.068, 0.16, 20),
            buolYellowSilkMat
          );
          sleeveForearm.position.set(0, -0.145, 0);
          arm.elbow.add(sleeveForearm);
          buolCostumeParts.push(sleeveForearm);

          // Twin traditional Buol golden wrist bangles (Gelang Emas)
          for (const dy of [-0.21, -0.236]) {
            const bangle = new THREE.Mesh(
              new THREE.TorusGeometry(0.067, 0.0095, 10, 26),
              buolRoyalGoldMat
            );
            bangle.rotation.x = Math.PI * 0.5;
            bangle.position.set(0, dy, 0);
            arm.elbow.add(bangle);
            buolCostumeParts.push(bangle);
          }
        }

        // 4. Sarung Tenun Adat Buol Hitam-Emas + Pending Emas at Waist (robotRoot)
        const joraSarungGroup = new THREE.Group();

        const sarungProfile: THREE.Vector2[] = [
          new THREE.Vector2(0.238, 0.93),
          new THREE.Vector2(0.275, 0.8),
          new THREE.Vector2(0.305, 0.56),
          new THREE.Vector2(0.325, 0.32),
          new THREE.Vector2(0.342, 0.145),
        ];
        const sarungMesh = new THREE.Mesh(
          new THREE.LatheGeometry(sarungProfile, 40),
          buolBlackGoldSarungMat
        );
        sarungMesh.scale.set(1.05, 1.0, 0.9);
        sarungMesh.castShadow = true;
        joraSarungGroup.add(sarungMesh);

        // Burnished gold bottom hem piping on the Sarung
        const sarungHemGold = new THREE.Mesh(
          new THREE.TorusGeometry(0.343, 0.011, 10, 40),
          buolRoyalGoldMat
        );
        sarungHemGold.rotation.x = Math.PI * 0.5;
        sarungHemGold.scale.set(1.05, 0.9, 1);
        sarungHemGold.position.set(0, 0.148, 0);
        joraSarungGroup.add(sarungHemGold);

        // Royal Golden Waist Belt (Pending Emas Putri Buol) with ruby-pink jewel
        const joraPendingBelt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.244, 0.248, 0.056, 36),
          buolRoyalGoldMat
        );
        joraPendingBelt.scale.set(1.05, 1.0, 0.9);
        joraPendingBelt.position.set(0, 0.932, 0);
        joraSarungGroup.add(joraPendingBelt);

        const joraBuckle = new THREE.Mesh(
          new THREE.SphereGeometry(0.054, 18, 16),
          buolRoyalGoldMat
        );
        joraBuckle.scale.set(1.32, 0.85, 0.45);
        joraBuckle.position.set(0, 0.932, 0.228);
        joraSarungGroup.add(joraBuckle);

        const joraBuckleGem = new THREE.Mesh(
          new THREE.SphereGeometry(0.023, 14, 12),
          buolRubyGemMat
        );
        joraBuckleGem.scale.set(1.2, 0.88, 0.52);
        joraBuckleGem.position.set(0, 0.932, 0.25);
        joraSarungGroup.add(joraBuckleGem);

        robotRoot.add(joraSarungGroup);
        buolCostumeParts.push(joraSarungGroup);
      }

      // Apply initial costume mode visibility cleanly
      const startWithBuol = costumeModeRef.current === 'adat_buol';
      for (const part of buolCostumeParts) {
        part.visible = startWithBuol;
      }
      for (const part of modernOnlyParts) {
        part.visible = !startWithBuol;
      }

      const initiallyWanted =
        activeRobotsRef.current === 'both' || activeRobotsRef.current === charId;
      stageGroup.visible = initiallyWanted;
      const initialOffset = computeSideOffset();
      const startOnLeft = isPositionsSwappedRef.current ? charId === 'jora' : charId === 'joe';
      const startX = startOnLeft ? -initialOffset : initialOffset;
      const startFrontRotY = startOnLeft ? 0.2 : -0.2;
      const startRotY = facingBackRef.current[charId]
        ? startFrontRotY + (charId === 'jora' ? -Math.PI : Math.PI)
        : startFrontRotY;
      stageGroup.position.set(startX, initiallyWanted ? 0 : 0.72, initiallyWanted ? 0 : -0.34);
      stageGroup.rotation.y = startRotY;
      stageGroup.scale.setScalar(initiallyWanted ? 0.92 : 0.001);
      shadowPlaneMat.opacity = initiallyWanted ? 0.52 : 0;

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
        teleportBeam,
        teleportBeamMat,
        teleportRing,
        teleportRingMat,
        teleportRingSecondary,
        teleportRingSecondaryMat,
        teleportParticles,
        teleportParticlesMat,
        teleportParticlePositions,
        teleportParticleSeeds,
        teleportGlowLight,
        visorController,
        chestPlateController,
        buolCostumeParts,
        modernOnlyParts,
        presence: initiallyWanted ? 1 : 0,
        wasWanted: initiallyWanted,
        transitionPhase: initiallyWanted ? 'visible' : 'hidden',
        entranceProgress: initiallyWanted ? 1 : 0,
        baseRotY: startRotY,
        smoothPosY: initiallyWanted ? 0 : 0.72,
        smoothPosZ: initiallyWanted ? 0 : -0.34,
        smoothScaleX: initiallyWanted ? 0.92 : 0.001,
        smoothScaleY: initiallyWanted ? 0.92 : 0.001,
        smoothScaleZ: initiallyWanted ? 0.92 : 0.001,
        smoothFxIntensity: 0,
        targetX: startX,
        targetRotY: startRotY,
        nextBlinkTime: isJora ? 2.7 : 2.2,
        blinkProgress: 0,
        isBlinking: false,
        smoothMouth: 0,
        lastVisorRenderTime: -1,
        activeGesture: null,
        gestureStartTime: 0,
        gestureDuration: 3.2,
        nextGestureTime: isJora ? 3.2 : 2.4,
        lastGestureIndex: -1,
        phaseOffset: isJora ? 1.45 : 0,
      };
    };

    const joeUnit = buildRobotUnit('joe');
    const joraUnit = buildRobotUnit('jora');
    const robotUnits: RobotUnit[] = [joeUnit, joraUnit];

    // ==================== 3D DANCE CELEBRATION FX: INSTANCED CONFETTI & HAPPY EMOJIS ====================
    const CONFETTI_COUNT = 104;
    const confettiGeo = new THREE.PlaneGeometry(0.068, 0.036);
    const confettiMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    });
    const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, CONFETTI_COUNT);
    confettiMesh.frustumCulled = false;
    confettiMesh.renderOrder = 6;
    const CONFETTI_PALETTE = [
      0xfbbf24, // amber gold
      0xf472b6, // joyful pink
      0x38bdf8, // sky blue
      0x34d399, // emerald
      0xa78bfa, // violet
      0xfb7185, // coral rose
      0xfde047, // bright yellow
    ];
    const _confettiColor = new THREE.Color();
    const _confettiDummy = new THREE.Object3D();
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      _confettiColor.setHex(CONFETTI_PALETTE[i % CONFETTI_PALETTE.length]);
      confettiMesh.setColorAt(i, _confettiColor);
      _confettiDummy.position.set(0, -20, 0);
      _confettiDummy.scale.setScalar(0);
      _confettiDummy.updateMatrix();
      confettiMesh.setMatrixAt(i, _confettiDummy.matrix);
    }
    if (confettiMesh.instanceColor) {
      confettiMesh.instanceColor.needsUpdate = true;
    }
    confettiMesh.instanceMatrix.needsUpdate = true;
    scene.add(confettiMesh);

    const cPosX = new Float32Array(CONFETTI_COUNT);
    const cPosY = new Float32Array(CONFETTI_COUNT);
    const cPosZ = new Float32Array(CONFETTI_COUNT);
    const cVelX = new Float32Array(CONFETTI_COUNT);
    const cVelY = new Float32Array(CONFETTI_COUNT);
    const cVelZ = new Float32Array(CONFETTI_COUNT);
    const cRotX = new Float32Array(CONFETTI_COUNT);
    const cRotY = new Float32Array(CONFETTI_COUNT);
    const cRotZ = new Float32Array(CONFETTI_COUNT);
    const cVRotX = new Float32Array(CONFETTI_COUNT);
    const cVRotY = new Float32Array(CONFETTI_COUNT);
    const cVRotZ = new Float32Array(CONFETTI_COUNT);
    const cLife = new Float32Array(CONFETTI_COUNT);
    const cMaxLife = new Float32Array(CONFETTI_COUNT);
    const cBaseScale = new Float32Array(CONFETTI_COUNT);
    let confettiCursor = 0;

    // Procedural 2D CanvasTexture happy emoji sprites (zero external asset dependencies)
    const HAPPY_EMOJIS = ['🥳', '😄', '🎉', '🤩', '✨', '🎵', '💃'];
    const emojiTextures: THREE.CanvasTexture[] = HAPPY_EMOJIS.map((glyph, idx) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (ctx) {
        const glowGrad = ctx.createRadialGradient(64, 64, 12, 64, 64, 60);
        const tint =
          idx % 3 === 0
            ? 'rgba(251, 191, 36, 0.42)'
            : idx % 3 === 1
            ? 'rgba(244, 114, 182, 0.38)'
            : 'rgba(56, 189, 248, 0.38)';
        glowGrad.addColorStop(0, tint);
        glowGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0.08)');
        glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(64, 64, 60, 0, Math.PI * 2);
        ctx.fill();

        ctx.font =
          '72px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(glyph, 64, 68);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    });

    interface EmojiParticle {
      sprite: THREE.Sprite;
      mat: THREE.SpriteMaterial;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      swayPhase: number;
      swayFreq: number;
      life: number;
      maxLife: number;
      baseScale: number;
    }

    const EMOJI_POOL_SIZE = 16;
    const emojiParticles: EmojiParticle[] = [];
    for (let i = 0; i < EMOJI_POOL_SIZE; i++) {
      const mat = new THREE.SpriteMaterial({
        map: emojiTextures[i % emojiTextures.length],
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 7;
      scene.add(sprite);
      emojiParticles.push({
        sprite,
        mat,
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 2.5 + Math.random() * 2.0,
        life: 0,
        maxLife: 1,
        baseScale: 0.34,
      });
    }
    let emojiCursor = 0;

    const triggerDanceCelebrationBurst = (
      originX: number,
      originY: number,
      originZ: number,
      confettiAmount = 26,
      emojiAmount = 4
    ) => {
      for (let k = 0; k < confettiAmount; k++) {
        const idx = confettiCursor;
        confettiCursor = (confettiCursor + 1) % CONFETTI_COUNT;
        const angle = Math.random() * Math.PI * 2;
        const radialSpeed = 0.55 + Math.random() * 1.45;
        cPosX[idx] = originX + (Math.random() - 0.5) * 0.42;
        cPosY[idx] = originY + (Math.random() - 0.3) * 0.32;
        cPosZ[idx] = originZ + (Math.random() - 0.5) * 0.35;
        cVelX[idx] = Math.cos(angle) * radialSpeed;
        cVelY[idx] = 1.65 + Math.random() * 1.85;
        cVelZ[idx] = Math.sin(angle) * radialSpeed * 0.65;
        cRotX[idx] = Math.random() * Math.PI * 2;
        cRotY[idx] = Math.random() * Math.PI * 2;
        cRotZ[idx] = Math.random() * Math.PI * 2;
        cVRotX[idx] = (Math.random() - 0.5) * 11;
        cVRotY[idx] = (Math.random() - 0.5) * 11;
        cVRotZ[idx] = (Math.random() - 0.5) * 9;
        cMaxLife[idx] = 1.85 + Math.random() * 1.25;
        cLife[idx] = cMaxLife[idx];
        cBaseScale[idx] = 0.78 + Math.random() * 0.65;
      }

      for (let e = 0; e < emojiAmount; e++) {
        const ep = emojiParticles[emojiCursor];
        emojiCursor = (emojiCursor + 1) % EMOJI_POOL_SIZE;
        ep.mat.map = emojiTextures[Math.floor(Math.random() * emojiTextures.length)];
        ep.mat.needsUpdate = true;
        const spread = (e - (emojiAmount - 1) / 2) * 0.32 + (Math.random() - 0.5) * 0.14;
        ep.x = originX + spread;
        ep.y = originY + 0.1 + Math.random() * 0.28;
        ep.z = originZ + 0.18 + Math.random() * 0.18;
        ep.vx = spread * 0.45 + (Math.random() - 0.5) * 0.25;
        ep.vy = 0.72 + Math.random() * 0.42;
        ep.vz = (Math.random() - 0.5) * 0.16;
        ep.swayPhase = Math.random() * Math.PI * 2;
        ep.swayFreq = 2.8 + Math.random() * 1.6;
        ep.maxLife = 2.1 + Math.random() * 0.85;
        ep.life = ep.maxLife;
        ep.baseScale = 0.3 + Math.random() * 0.14;
        ep.sprite.visible = true;
      }
    };

    const updateDanceCelebrationFx = (dt: number, globalT: number) => {
      let confettiDirty = false;
      for (let i = 0; i < CONFETTI_COUNT; i++) {
        const rem = cLife[i];
        if (rem <= 0) continue;
        confettiDirty = true;
        const nextRem = rem - dt;
        cLife[i] = nextRem;
        if (nextRem <= 0) {
          _confettiDummy.position.set(0, -20, 0);
          _confettiDummy.scale.setScalar(0);
          _confettiDummy.updateMatrix();
          confettiMesh.setMatrixAt(i, _confettiDummy.matrix);
          continue;
        }
        const progress = 1 - nextRem / cMaxLife[i];
        const drag = Math.exp(-1.45 * dt);
        cVelX[i] *= drag;
        cVelZ[i] *= drag;
        cVelY[i] = (cVelY[i] - 2.35 * dt) * Math.exp(-0.55 * dt);

        cPosX[i] += cVelX[i] * dt + Math.sin(globalT * 6.5 + i) * 0.18 * dt;
        cPosY[i] += cVelY[i] * dt;
        cPosZ[i] += cVelZ[i] * dt;

        cRotX[i] += cVRotX[i] * dt;
        cRotY[i] += cVRotY[i] * dt;
        cRotZ[i] += cVRotZ[i] * dt;

        const fadeScale =
          progress < 0.12
            ? progress / 0.12
            : progress > 0.72
            ? Math.max(0, (1 - progress) / 0.28)
            : 1;

        _confettiDummy.position.set(cPosX[i], cPosY[i], cPosZ[i]);
        _confettiDummy.rotation.set(cRotX[i], cRotY[i], cRotZ[i]);
        _confettiDummy.scale.setScalar(cBaseScale[i] * fadeScale);
        _confettiDummy.updateMatrix();
        confettiMesh.setMatrixAt(i, _confettiDummy.matrix);
      }
      if (confettiDirty) {
        confettiMesh.instanceMatrix.needsUpdate = true;
      }

      for (let i = 0; i < EMOJI_POOL_SIZE; i++) {
        const ep = emojiParticles[i];
        if (ep.life <= 0) continue;
        ep.life -= dt;
        if (ep.life <= 0) {
          ep.sprite.visible = false;
          ep.mat.opacity = 0;
          continue;
        }
        const p = 1 - ep.life / ep.maxLife;
        ep.x += ep.vx * dt;
        ep.y += ep.vy * dt;
        ep.z += ep.vz * dt;
        ep.vy *= Math.exp(-0.45 * dt);
        const swayX = Math.sin(globalT * ep.swayFreq + ep.swayPhase) * 0.11;
        ep.sprite.position.set(ep.x + swayX, ep.y, ep.z);

        const pop =
          p < 0.16
            ? Math.sin((p / 0.16) * (Math.PI * 0.5)) * 1.18
            : p < 0.3
            ? 1.18 - ((p - 0.16) / 0.14) * 0.18
            : 1;
        const opacity = p < 0.12 ? p / 0.12 : p > 0.68 ? Math.max(0, (1 - p) / 0.32) : 1;
        ep.sprite.scale.setScalar(ep.baseScale * pop);
        ep.mat.opacity = opacity;
      }
    };

    const lastDanceSlotByRobot: Record<'joe' | 'jora', number> = { joe: -1, jora: -1 };
    const spinBurstDoneByRobot: Record<'joe' | 'jora', boolean> = { joe: false, jora: false };

    // ==================== ANIMATION LOOP ====================
    const clock = new THREE.Clock();
    let lastHandledSignal = externalGestureSignalRef.current;
    let wasMusicDancingGlobal = isMusicDancingRef.current;
    let musicDanceStartTime = -99;

    const pickNextCuteGesture = (unit: RobotUnit): CuteGestureId => {
      let nextIdx = Math.floor(Math.random() * CUTE_GESTURES.length);
      if (nextIdx === unit.lastGestureIndex) {
        nextIdx =
          (nextIdx + 1 + Math.floor(Math.random() * (CUTE_GESTURES.length - 1))) %
          CUTE_GESTURES.length;
      }
      unit.lastGestureIndex = nextIdx;
      return CUTE_GESTURES[nextIdx];
    };

    const handleResize = () => {
      if (isDisposed || !container) return;
      const w = Math.max(1, container.clientWidth || window.innerWidth || 1280);
      const h = Math.max(1, container.clientHeight || window.innerHeight || 720);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      updateBgCover(w, h);
    };

    // Raycasting against visible robots (clicking JOE or JORA toggles active/inactive)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number; time: number } | null = null;
    let isPointerDown = false;

    const hitTestRobot = (clientX: number, clientY: number): RobotCharacterId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      for (const unit of robotUnits) {
        if (unit.stageGroup.visible && unit.presence > 0.25) {
          if (raycaster.intersectObject(unit.robotRoot, true).length > 0) {
            return unit.id;
          }
        }
      }
      return null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isPointerDown = true;
      pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isPointerDown || e.pointerType !== 'mouse') return;
      renderer.domElement.style.cursor = hitTestRobot(e.clientX, e.clientY)
        ? 'pointer'
        : 'grab';
    };

    const handlePointerUp = (e: PointerEvent) => {
      isPointerDown = false;
      if (!pointerDownPos) return;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      const elapsed = performance.now() - pointerDownPos.time;
      pointerDownPos = null;

      if (Math.hypot(dx, dy) <= 9 && elapsed <= 450) {
        const hitBot = hitTestRobot(e.clientX, e.clientY);
        if (hitBot) {
          onRobotClickRef.current?.(hitBot);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    const afterDraw = (cb: () => void) => {
      if (isDisposed || isContextLost) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const animateRobotUnit = (
      unit: RobotUnit,
      dt: number,
      globalT: number,
      castMode: RobotCastMode,
      globalMode: RobotAnimationState,
      speaker: RobotCastMode,
      rawSpeechAmp: number,
      bands: number[],
      triggeredExternalGesture: boolean
    ) => {
      const wanted = castMode === 'both' || castMode === unit.id;

      // Smooth state machine transitions so mid-transition reversals never snap
      if (wanted && !unit.wasWanted) {
        unit.wasWanted = true;
        unit.transitionPhase = 'entering';
        // Preserve current progress if reversing mid-exit for zero pop
        unit.entranceProgress = Math.max(0, Math.min(0.95, unit.entranceProgress));
        unit.activeGesture = 'wave_cheerful';
        unit.gestureStartTime = globalT + 0.48;
        unit.gestureDuration = 3.0;
      } else if (!wanted && unit.wasWanted) {
        unit.wasWanted = false;
        unit.transitionPhase = 'exiting';
        unit.entranceProgress = Math.max(0.05, Math.min(1, unit.entranceProgress));
      }

      // Advance normalized transition timeline smoothly (~1.18s enter, ~0.88s exit)
      if (wanted) {
        if (unit.entranceProgress < 1) {
          unit.entranceProgress = Math.min(1, unit.entranceProgress + dt * 0.85);
        }
        if (unit.entranceProgress >= 1) {
          unit.transitionPhase = 'visible';
        }
      } else {
        if (unit.entranceProgress > 0) {
          unit.entranceProgress = Math.max(0, unit.entranceProgress - dt * 1.14);
        }
      }

      const targetPresence = wanted ? 1 : 0;
      unit.presence = THREE.MathUtils.damp(
        unit.presence,
        targetPresence,
        wanted ? 6.2 : 5.4,
        dt
      );

      if (!wanted && unit.entranceProgress <= 0.002 && unit.presence < 0.012 && unit.smoothScaleY < 0.015) {
        unit.transitionPhase = 'hidden';
        unit.stageGroup.visible = false;
        unit.teleportBeam.visible = false;
        unit.teleportRing.visible = false;
        unit.teleportRingSecondary.visible = false;
        unit.teleportParticles.visible = false;
        unit.teleportGlowLight.intensity = 0;
        unit.shadowPlaneMat.opacity = 0;
        unit.smoothFxIntensity = 0;
        return;
      }
      unit.stageGroup.visible = true;

      // Position JOE & JORA cleanly flanking Tugu Kota Buol, supporting live position swaps,
      // automatic 5-second position-swap choreography during music dance, & 180-degree back turns
      const sideOffset = computeSideOffset();
      const isActivelyDancing =
        isMusicDancingRef.current &&
        !isMusicListeningRef.current &&
        activeRobotsRef.current === 'both';
      const danceElapsedForSwap = isActivelyDancing
        ? Math.max(0, globalT - musicDanceStartTime - 2.55)
        : 0;
      // Every 15 seconds while dancing: 10s in base spots, then swap places for 5s, then return to original spots
      const danceAutoSwap =
        isActivelyDancing &&
        globalT - musicDanceStartTime >= 2.55 &&
        danceElapsedForSwap % 15.0 >= 10.0;
      const effectiveSwapped = isPositionsSwappedRef.current !== danceAutoSwap;
      const isOnLeft = effectiveSwapped ? unit.id === 'jora' : unit.id === 'joe';
      const isFacingBack = Boolean(facingBackRef.current[unit.id]);
      const frontRotY = isOnLeft ? 0.2 : -0.2;
      unit.targetX = isOnLeft ? -sideOffset : sideOffset;
      unit.targetRotY = isFacingBack
        ? frontRotY + (unit.id === 'jora' ? -Math.PI : Math.PI)
        : frontRotY;

      const ep = unit.entranceProgress; // 0 = hidden, 1 = fully landed
      const spinDir = unit.id === 'jora' ? -1 : 1;
      const BASE_SCALE = 0.92;

      // Measure horizontal swap glide progress & turn-around progress for lively curved choreography
      const deltaXToTarget = unit.targetX - unit.stageGroup.position.x;
      const swapTravel =
        wanted && ep > 0.88
          ? Math.min(1, Math.abs(deltaXToTarget) / Math.max(0.65, sideOffset * 1.45))
          : 0;
      const turnDelta = wanted && ep > 0.88 ? Math.abs(unit.targetRotY - unit.baseRotY) : 0;
      const turnHop =
        turnDelta > 0.08 ? Math.sin(Math.min(1, turnDelta / Math.PI) * Math.PI) * 0.055 : 0;

      // Compute physically weighted target transform depending on entering vs exiting
      let targetPosY = 0;
      let targetPosZ = 0;
      let targetScaleX = BASE_SCALE;
      let targetScaleY = BASE_SCALE;
      let targetScaleZ = BASE_SCALE;
      let spinOffset = 0;
      let rawFxIntensity = 0;

      if (wanted) {
        // Silky quintic ease-out descent + soft elastic landing cushion near touchdown
        const inv = 1 - ep;
        const easeOutQuint = 1 - inv * inv * inv * inv * inv;
        const easeOutCubic = 1 - inv * inv * inv;

        // Gentle spring-like micro settle on scale (~2.8% soft bloom) without harsh snapping
        const settleWave = ep > 0.55 ? Math.sin(((ep - 0.55) / 0.45) * Math.PI) * 0.032 * (1 - ep * 0.35) : 0;
        const squashWave = ep > 0.62 ? Math.sin(((ep - 0.62) / 0.38) * Math.PI) * 0.036 : 0;

        // Curved Z-arc pass-by when JOE & JORA swap sides so they glide smoothly past each other
        const swapArcZ =
          swapTravel > 0.02
            ? Math.sin(swapTravel * Math.PI) * (unit.id === 'joe' ? 0.46 : -0.46)
            : 0;

        targetPosY = (1 - easeOutQuint) * 0.74 + Math.sin(ep * Math.PI) * 0.04 + turnHop;
        targetPosZ = -(1 - easeOutCubic) * 0.36 + swapArcZ;

        const baseGrow = 0.02 + 0.98 * easeOutCubic;
        const uniformScale = BASE_SCALE * (baseGrow + settleWave);
        // Subtle vertical elongation mid-air -> soft cushioned squash upon landing
        const stretchFactor = (1 - easeOutCubic) * 0.14 - squashWave;
        targetScaleX = Math.max(0.002, uniformScale * (1 - stretchFactor * 0.45));
        targetScaleY = Math.max(0.002, uniformScale * (1 + stretchFactor));
        targetScaleZ = Math.max(0.002, uniformScale * (1 - stretchFactor * 0.45));

        spinOffset = (1 - easeOutQuint) * Math.PI * 1.15 * spinDir;
        rawFxIntensity = ep < 0.995 ? Math.pow(Math.sin(ep * Math.PI), 0.85) : 0;
      } else {
        // Graceful ascending holographic beam-out (lifts smoothly upward instead of sinking into floor)
        const exitT = 1 - ep; // 0 = start exit, 1 = fully vanished
        const easeInOutCubic =
          exitT < 0.5
            ? 4 * exitT * exitT * exitT
            : 1 - Math.pow(-2 * exitT + 2, 3) / 2;
        const easeInQuad = exitT * exitT;

        targetPosY = easeInOutCubic * 0.64;
        targetPosZ = -easeInOutCubic * 0.28;

        const shrink = Math.max(0.001, 1 - easeInOutCubic);
        // Gentle vertical light-beam stretch as robot dissolves upward
        const beamStretch = Math.sin(exitT * Math.PI) * 0.22;
        targetScaleX = Math.max(0.001, BASE_SCALE * shrink * (1 - beamStretch * 0.55));
        targetScaleY = Math.max(0.001, BASE_SCALE * shrink * (1 + beamStretch));
        targetScaleZ = Math.max(0.001, BASE_SCALE * shrink * (1 - beamStretch * 0.55));

        spinOffset = -easeInQuad * Math.PI * 0.9 * spinDir;
        rawFxIntensity = exitT > 0.005 && exitT < 0.995 ? Math.pow(Math.sin(exitT * Math.PI), 0.75) * 0.95 : 0;
      }

      // Frame-rate independent secondary damping removes any residual micro-step between frames
      const posSmooth = wanted ? 11.5 : 10.5;
      const scaleSmooth = wanted ? 13.0 : 11.5;
      const horizSmooth = swapTravel > 0.04 ? 3.8 : 6.4;

      unit.stageGroup.position.x = THREE.MathUtils.damp(
        unit.stageGroup.position.x,
        unit.targetX,
        horizSmooth,
        dt
      );
      unit.smoothPosY = THREE.MathUtils.damp(unit.smoothPosY, targetPosY, posSmooth, dt);
      unit.smoothPosZ = THREE.MathUtils.damp(unit.smoothPosZ, targetPosZ, posSmooth, dt);
      unit.stageGroup.position.y = unit.smoothPosY;
      unit.stageGroup.position.z = unit.smoothPosZ;

      unit.smoothScaleX = THREE.MathUtils.damp(unit.smoothScaleX, targetScaleX, scaleSmooth, dt);
      unit.smoothScaleY = THREE.MathUtils.damp(unit.smoothScaleY, targetScaleY, scaleSmooth, dt);
      unit.smoothScaleZ = THREE.MathUtils.damp(unit.smoothScaleZ, targetScaleZ, scaleSmooth, dt);
      unit.stageGroup.scale.set(
        Math.max(0.001, unit.smoothScaleX),
        Math.max(0.001, unit.smoothScaleY),
        Math.max(0.001, unit.smoothScaleZ)
      );

      // Decoupled yaw damping so spinOffset never compounds across frames (smooth 180-deg turn)
      unit.baseRotY = THREE.MathUtils.damp(unit.baseRotY, unit.targetRotY, 5.2, dt);
      unit.stageGroup.rotation.y = unit.baseRotY + spinOffset;

      // Ground contact shadow smoothly couples to height & presence
      const heightShadowFactor = Math.max(0.15, 1 - unit.smoothPosY * 0.85);
      const shadowVisibility = Math.max(0, Math.min(1, unit.smoothScaleX / BASE_SCALE));
      unit.shadowPlaneMat.opacity = 0.52 * shadowVisibility * heightShadowFactor;
      const shadowScale = 0.65 + 0.35 * heightShadowFactor;
      unit.shadowPlane.scale.set(shadowScale, shadowScale, 1);

      // Smoothly damped Holographic Beam, Twin Counter-Rotating Rings & Rising Sparkles
      unit.smoothFxIntensity = THREE.MathUtils.damp(
        unit.smoothFxIntensity,
        rawFxIntensity,
        10.5,
        dt
      );
      const fxIntensity = unit.smoothFxIntensity;

      if (fxIntensity > 0.008) {
        unit.teleportBeam.visible = true;
        unit.teleportRing.visible = true;
        unit.teleportRingSecondary.visible = true;
        unit.teleportParticles.visible = true;

        // Soft holographic light column with smooth radial breathing
        unit.teleportBeamMat.opacity = fxIntensity * 0.28;
        unit.teleportBeam.rotation.y = globalT * 2.4 * spinDir;
        const beamRadiusScale = 0.72 + fxIntensity * 0.32;
        unit.teleportBeam.scale.set(beamRadiusScale, 0.85 + fxIntensity * 0.22, beamRadiusScale);

        // Primary energy ring sweeps smoothly across the silhouette
        unit.teleportRingMat.opacity = fxIntensity * 0.82;
        unit.teleportRing.position.y = 0.12 + ep * 2.12;
        unit.teleportRing.rotation.z = globalT * 3.1 * spinDir;
        const ringScale = 0.78 + (1 - fxIntensity) * 0.42;
        unit.teleportRing.scale.set(ringScale, ringScale, 1);

        // Secondary finer ring counter-rotates with graceful phase lag
        const secondaryEp = Math.max(0, Math.min(1, wanted ? ep * 1.18 - 0.14 : ep * 0.88 + 0.08));
        unit.teleportRingSecondaryMat.opacity = fxIntensity * 0.62;
        unit.teleportRingSecondary.position.y = 0.16 + (1 - secondaryEp) * 1.98;
        unit.teleportRingSecondary.rotation.z = -globalT * 4.2 * spinDir;
        const secondaryScale = 0.66 + fxIntensity * 0.38;
        unit.teleportRingSecondary.scale.set(secondaryScale, secondaryScale, 1);

        // Update pre-allocated rising hologram sparkles in-place (zero allocations)
        const pPos = unit.teleportParticlePositions;
        const pSeeds = unit.teleportParticleSeeds;
        const pCount = pPos.length / 3;
        const swirlSpeed = wanted ? 2.1 : 3.2;
        for (let i = 0; i < pCount; i++) {
          const baseAngle = pSeeds[i * 3];
          const baseRadius = pSeeds[i * 3 + 1];
          const phase = pSeeds[i * 3 + 2];
          const travel = (phase + globalT * (wanted ? 0.75 : 1.15)) % 1;
          const angle = baseAngle + globalT * swirlSpeed * spinDir + travel * 1.6 * spinDir;
          const radius = baseRadius * (0.65 + (1 - travel * 0.35) * 0.45);
          pPos[i * 3] = Math.cos(angle) * radius;
          pPos[i * 3 + 1] = 0.08 + travel * 2.45;
          pPos[i * 3 + 2] = Math.sin(angle) * radius;
        }
        const posAttr = unit.teleportParticles.geometry.getAttribute('position') as THREE.BufferAttribute;
        posAttr.needsUpdate = true;
        unit.teleportParticlesMat.opacity = fxIntensity * 0.88;
      } else {
        unit.teleportBeam.visible = false;
        unit.teleportRing.visible = false;
        unit.teleportRingSecondary.visible = false;
        unit.teleportParticles.visible = false;
      }

      unit.teleportGlowLight.intensity = fxIntensity * 2.15;

      // Determine this specific unit's mode (speaking vs listening vs standby)
      const isThisUnitSpeaking =
        globalMode === 'speaking' && (speaker === 'both' || speaker === unit.id);
      const unitMode: RobotAnimationState = isThisUnitSpeaking
        ? 'speaking'
        : globalMode === 'speaking'
        ? 'listening'
        : globalMode;

      const t = globalT + unit.phaseOffset;
      const musicDancing =
        isMusicDancingRef.current && !isMusicListeningRef.current && unitMode !== 'speaking';
      const rawMusicBeat = Math.max(0, Math.min(1, musicBeatPropRef.current?.current ?? 0));
      const musicEnergy = musicDancing
        ? Math.max(rawMusicBeat, 0.32 + 0.44 * Math.pow(Math.abs(Math.sin(globalT * 2.85)), 1.5))
        : 0;
      const cuteSingingAmp = musicDancing
        ? Math.min(
            0.9,
            (0.16 + musicEnergy * 0.72) *
              (0.42 + 0.58 * Math.abs(Math.sin(t * 5.4 + Math.sin(t * 2.2))))
          )
        : 0;
      const speechAmp = isThisUnitSpeaking ? rawSpeechAmp : cuteSingingAmp;
      unit.smoothMouth = THREE.MathUtils.damp(unit.smoothMouth, speechAmp, 18, dt);

      // Natural blinking
      if (!unit.isBlinking && globalT >= unit.nextBlinkTime) {
        unit.isBlinking = true;
        unit.blinkProgress = 0;
      }
      let blinkAmount = 0;
      if (unit.isBlinking) {
        unit.blinkProgress += dt * 7.5;
        if (unit.blinkProgress >= Math.PI) {
          unit.isBlinking = false;
          blinkAmount = 0;
          unit.nextBlinkTime = globalT + 2.4 + Math.random() * 2.5;
        } else {
          blinkAmount = Math.sin(unit.blinkProgress);
        }
      }

      if (triggeredExternalGesture && wanted && !musicDancing) {
        unit.activeGesture = pickNextCuteGesture(unit);
        unit.gestureStartTime = globalT;
        unit.gestureDuration = 3.2;
        unit.nextGestureTime = globalT + 7.2;
      }

      if (musicDancing) {
        unit.activeGesture = null;
      } else if (unitMode === 'standby') {
        if (!unit.activeGesture && globalT >= unit.nextGestureTime) {
          unit.activeGesture =
            unit.lastGestureIndex === -1 ? 'wave_cheerful' : pickNextCuteGesture(unit);
          if (unit.lastGestureIndex === -1) unit.lastGestureIndex = 0;
          unit.gestureStartTime = globalT;
          unit.gestureDuration = 3.0 + Math.random() * 0.7;
        }
      } else if (unit.activeGesture && globalT - unit.gestureStartTime > unit.gestureDuration) {
        unit.activeGesture = null;
      }

      let gestureProgress = 0;
      let gestureEnv = 0;
      if (unit.activeGesture && globalT >= unit.gestureStartTime) {
        gestureProgress = (globalT - unit.gestureStartTime) / unit.gestureDuration;
        if (gestureProgress >= 1) {
          unit.activeGesture = null;
          unit.nextGestureTime = globalT + 4.8 + Math.random() * 3.0;
        } else {
          gestureEnv = Math.sin(Math.PI * gestureProgress);
        }
      }

      // 7-Bar LED Equalizer
      for (let i = 0; i < 7; i++) {
        const bandVal =
          unitMode === 'speaking'
            ? Math.max(0.22, (bands[i] ?? unit.smoothMouth) * 1.2)
            : musicDancing
            ? 0.28 + (0.36 + musicEnergy * 0.75) * Math.abs(Math.sin(t * 6.8 + i * 0.85))
            : unitMode === 'listening'
            ? 0.28 + 0.2 * Math.sin(t * 4.8 + i * 0.7)
            : unit.activeGesture
            ? 0.28 + 0.25 * Math.abs(Math.sin(t * 6.5 + i * 0.6)) * gestureEnv
            : 0.2 + 0.08 * Math.sin(t * 2.4 + i * 0.55);

        unit.eqBarMeshes[i].scale.y = THREE.MathUtils.damp(
          unit.eqBarMeshes[i].scale.y,
          bandVal,
          16,
          dt
        );
        unit.eqBarMaterials[i].emissiveIntensity =
          unitMode === 'speaking' || musicDancing
            ? 1.45 + bandVal * 1.9
            : 1.0 + bandVal * 0.85;
      }

      // Gentle breathing & kinematics (feet grounded directly at y = 0)
      const breath = Math.sin(t * 2.25) * 0.018;
      const speakBounce =
        unitMode === 'speaking'
          ? Math.abs(Math.sin(t * 3.8)) * 0.016 * (0.4 + unit.smoothMouth)
          : 0;

      let targetRootX = 0.0;
      let targetRootY = 0.0;
      let targetRootRotY = 0;
      let targetLeftLegX = 0;
      let targetRightLegX = 0;
      let targetTorsoRotY = Math.sin(t * 0.65) * 0.055;
      let targetTorsoRotX = Math.sin(t * 1.1) * 0.018;
      let targetTorsoRotZ = 0;
      let targetHeadRotY = Math.sin(t * 0.85) * 0.11;
      let targetHeadRotX = Math.sin(t * 1.35) * 0.045;
      let targetHeadRotZ = Math.sin(t * 0.75) * 0.05;

      let targetAntLeftWiggle = Math.sin(t * 2.2) * 0.06;
      let targetAntRightWiggle = Math.sin(t * 2.2) * 0.06;

      let lShX = -0.16;
      let lShZ = -0.15;
      let lElX = -0.38;
      let lWrZ = 0.1;

      let rShX = -0.18;
      let rShZ = 0.15;
      let rElX = -0.4;
      let rWrZ = -0.1;

      let fingerCurl = 0.16;
      let expression: VisorExpression = 'normal';
      let gazeX = Math.sin(t * 0.7) * 0.25;
      let gazeY = Math.sin(t * 0.5) * 0.12;

      const mood = facialMoodRef.current;

      if (unitMode === 'speaking') {
        expression =
          mood === 'smile'
            ? 'smile'
            : mood === 'serious'
            ? 'serious'
            : mood === 'thinking'
            ? 'thinking'
            : 'speaking';
        const boardDir =
          panelSideRef.current === 'center'
            ? unit.id === 'joe'
              ? 1
              : -1
            : panelSideRef.current === 'left'
            ? -1
            : 1;
        gazeX = (isSlideOpenRef.current ? 0.28 * boardDir : 0) + Math.sin(t * 1.5) * 0.25;
        gazeY = Math.sin(t * 2.1) * 0.12;

        const energy = 0.5 + unit.smoothMouth * 0.85;
        targetTorsoRotY = Math.sin(t * 1.4) * 0.095 * energy;
        targetTorsoRotX = -0.025 + Math.sin(t * 2.4) * 0.03;

        targetHeadRotY = (isSlideOpenRef.current ? 0.09 * boardDir : 0) + Math.sin(t * 1.6) * 0.14;
        targetHeadRotX = Math.sin(t * 3.4) * 0.075 * energy;
        targetHeadRotZ = Math.cos(t * 1.9) * 0.065;
        targetAntLeftWiggle = Math.sin(t * 6.0) * 0.14 * energy;
        targetAntRightWiggle = targetAntLeftWiggle;

        const waveA = Math.sin(t * 2.5);
        const waveB = Math.cos(t * 2.0);
        const gestureRightBoard = isSlideOpenRef.current && boardDir === 1;
        const gestureLeftBoard = isSlideOpenRef.current && boardDir === -1;

        rShX = -0.62 - waveA * 0.25 * energy;
        rShZ = (gestureRightBoard ? 0.36 : 0.24) + waveB * 0.13;
        rElX = -0.84 - waveB * 0.28 * energy;
        rWrZ = -0.24 + waveA * 0.2;

        lShX = -0.46 + waveB * 0.22 * energy;
        lShZ = (gestureLeftBoard ? -0.36 : -0.2) - waveA * 0.11;
        lElX = -0.76 + waveA * 0.25 * energy;
        lWrZ = 0.2 - waveB * 0.16;

        fingerCurl = 0.08 + Math.abs(waveA) * 0.12;

        if (mood === 'smile') {
          // Warm cheerful energy: perkier nod, playful tilt & livelier antennas
          targetHeadRotX += Math.sin(t * 4.2) * 0.035;
          targetHeadRotZ = Math.cos(t * 2.3) * 0.085;
          targetAntLeftWiggle = Math.sin(t * 7.2) * 0.19 * energy;
          targetAntRightWiggle = -targetAntLeftWiggle * 0.85;
        } else if (mood === 'serious') {
          // Earnest, authoritative civic posture: upright torso, centered gaze, calm antennas, measured hands
          gazeX *= 0.35;
          gazeY = 0;
          targetTorsoRotX = -0.035;
          targetTorsoRotY *= 0.45;
          targetHeadRotX = Math.sin(t * 2.4) * 0.045 * energy;
          targetHeadRotZ *= 0.32;
          targetAntLeftWiggle = Math.sin(t * 3.0) * 0.04;
          targetAntRightWiggle = targetAntLeftWiggle;
          rShX = -0.58 - Math.sin(t * 1.9) * 0.14 * energy;
          rElX = -0.82 - Math.cos(t * 1.8) * 0.14 * energy;
          lShX = -0.44 + Math.cos(t * 1.7) * 0.12 * energy;
          lElX = -0.74 + Math.sin(t * 1.7) * 0.12 * energy;
          fingerCurl = 0.16;
        } else if (mood === 'thinking') {
          // Reflective & analytical pose: head tilted, eyes gazing upward-right, right hand gently near chin
          gazeX = 0.52;
          gazeY = -0.42;
          targetTorsoRotX = 0.025;
          targetHeadRotY = Math.sin(t * 0.8) * 0.07;
          targetHeadRotX = -0.065 + Math.sin(t * 1.8) * 0.025;
          targetHeadRotZ = unit.id === 'jora' ? -0.13 : 0.13;
          targetAntLeftWiggle = 0.14 + Math.sin(t * 2.8) * 0.04;
          targetAntRightWiggle = -0.05;
          rShX = -1.04;
          rShZ = 0.08;
          rElX = -1.42;
          rWrZ = -0.18;
          lShX = -0.34;
          lShZ = -0.16;
          lElX = -0.78;
          lWrZ = 0.12;
          fingerCurl = 0.24;
        }
      } else if (unitMode === 'listening') {
        const companionSpeaking = castMode === 'both' && globalMode === 'speaking';
        if (companionSpeaking) {
          // Empathetic non-speaking companion reacts subtly to the active speaker's mood
          expression =
            mood === 'smile' ? 'smile' : mood === 'serious' ? 'serious' : 'listening';
        } else if (mood === 'thinking') {
          expression = 'thinking';
        } else if (mood === 'smile') {
          expression = 'smile';
        } else if (mood === 'serious') {
          expression = 'serious';
        } else {
          expression = 'listening';
        }

        gazeX = companionSpeaking ? (unit.id === 'joe' ? 0.45 : -0.45) : 0;
        gazeY = -0.04;
        targetTorsoRotX = 0.055;
        targetHeadRotX = 0.05 + Math.sin(t * 2.2) * 0.035;
        targetHeadRotZ = unit.id === 'jora' ? -0.09 : 0.09;
        targetHeadRotY = companionSpeaking
          ? unit.id === 'joe'
            ? 0.22
            : -0.22
          : Math.sin(t * 0.9) * 0.06;
        targetAntLeftWiggle = 0.08 + Math.sin(t * 3.5) * 0.06;
        targetAntRightWiggle = targetAntLeftWiggle;

        lShX = -0.28;
        lShZ = -0.14;
        lElX = -0.58;
        rShX = -0.3;
        rShZ = 0.14;
        rElX = -0.6;
        fingerCurl = 0.18;

        if (!companionSpeaking && mood === 'thinking') {
          // Pondering Pak Guru's question before responding
          gazeX = 0.52;
          gazeY = -0.42;
          targetHeadRotX = -0.055;
          targetHeadRotZ = unit.id === 'jora' ? -0.13 : 0.13;
          targetAntLeftWiggle = 0.14;
          targetAntRightWiggle = -0.05;
          rShX = -1.02;
          rShZ = 0.08;
          rElX = -1.4;
          rWrZ = -0.18;
          fingerCurl = 0.24;
        } else if (mood === 'serious') {
          targetTorsoRotX = -0.02;
          targetHeadRotZ *= 0.35;
          targetAntLeftWiggle = 0.02;
          targetAntRightWiggle = 0.02;
        }
      } else {
        lShX = -0.15 + Math.sin(t * 1.2) * 0.05;
        lShZ = -0.15 - breath * 2.0;
        lElX = -0.4 + Math.cos(t * 1.0) * 0.06;

        rShX = -0.24 + Math.cos(t * 1.15) * 0.06;
        rShZ = 0.17 + breath * 2.0;
        rElX = -0.52 + Math.sin(t * 0.95) * 0.08;
        fingerCurl = 0.2 + Math.sin(t * 1.5) * 0.04;
      }

      // Rhythmic Buol Music Surprise Reaction -> 17-Style Dance & Cute Duet Singing Choreography
      if (musicDancing) {
        const musicElapsed = Math.max(0, globalT - musicDanceStartTime);
        const mirror = unit.id === 'jora' ? -1 : 1;
        const isWearingBuolSarung = costumeModeRef.current === 'adat_buol';
        const legScale = isWearingBuolSarung ? 0.52 : 1.0;
        const beatWave = Math.sin(globalT * 5.7);
        const halfWave = Math.sin(globalT * 2.85);
        const quarterWave = Math.sin(globalT * 1.425);
        const bounce = Math.abs(Math.sin(globalT * 5.7));
        const groove = 0.65 + musicEnergy * 0.65;

        if (musicElapsed < 1.35) {
          // 0. Comical startled jump when music suddenly kicks in! ("Waduh kaget!")
          const p = musicElapsed / 1.35;
          const jumpArc = Math.sin(Math.min(1, p * 1.45) * Math.PI);
          const shiver = Math.sin(globalT * 26) * (1 - p);
          expression = 'surprised';
          gazeX = shiver * 0.45;
          gazeY = -0.18;
          targetRootY = jumpArc * 0.19;
          targetRootRotY = shiver * 0.16;
          targetTorsoRotX = -0.1 * jumpArc;
          targetTorsoRotZ = shiver * 0.1 * mirror;
          targetHeadRotX = -0.14 * jumpArc;
          targetHeadRotZ = shiver * 0.16 * mirror;
          // Both hands fly up in hilarious cartoon shock near cheeks!
          lShX = -2.18;
          lShZ = -0.52 - jumpArc * 0.22;
          lElX = -1.22;
          lWrZ = 0.32 + shiver * 0.28;
          rShX = -2.18;
          rShZ = 0.52 + jumpArc * 0.22;
          rElX = -1.22;
          rWrZ = -0.32 - shiver * 0.28;
          fingerCurl = 0.01;
          targetAntLeftWiggle = 0.36 + shiver * 0.25;
          targetAntRightWiggle = 0.36 - shiver * 0.25;
        } else if (musicElapsed < 2.55) {
          // 0b. Cheeky giggle & playful shoulder shimmy ("Hehe ternyata lagu favorit kita!")
          const shimmy = Math.sin(globalT * 11.5);
          expression = Math.sin(globalT * 4.5) > 0 ? 'wink' : 'happy';
          gazeX = shimmy * 0.38;
          gazeY = -0.05;
          targetRootY = Math.abs(shimmy) * 0.06;
          targetRootRotY = shimmy * 0.14 * mirror;
          targetTorsoRotZ = shimmy * 0.13 * mirror;
          targetHeadRotZ = -shimmy * 0.2 * mirror;
          targetHeadRotY = shimmy * 0.15;
          lShX = -1.15 + shimmy * 0.35;
          lShZ = -0.36;
          lElX = -1.05;
          lWrZ = shimmy * 0.45;
          rShX = -1.15 - shimmy * 0.35;
          rShZ = 0.36;
          rElX = -1.05;
          rWrZ = -shimmy * 0.45;
          fingerCurl = 0.04;
          targetAntLeftWiggle = shimmy * 0.3;
          targetAntRightWiggle = -shimmy * 0.3;
        } else {
          const totalStyles = ROBOT_DANCE_STYLE_NAMES.length;
          const danceTime = musicElapsed - 2.55;
          const slotDuration = 4.6;
          const trackBaseOffset =
            activeTrackIdRef.current === 'morindo'
              ? 10
              : activeTrackIdRef.current === 'gigile'
              ? 4
              : 0;
          const manualOffset = danceStyleOffsetRef.current;
          const danceSlot =
            (Math.floor(danceTime / slotDuration) + trackBaseOffset + manualOffset) % totalStyles;
          const slotPhase = (danceTime % slotDuration) / slotDuration;

          // Trigger joyful 3D confetti & floating happy emojis whenever JOE or JORA nails a new dance move!
          if (wanted && unit.presence > 0.6) {
            if (lastDanceSlotByRobot[unit.id] !== danceSlot) {
              lastDanceSlotByRobot[unit.id] = danceSlot;
              spinBurstDoneByRobot[unit.id] = false;
              triggerDanceCelebrationBurst(
                unit.stageGroup.position.x + unit.robotRoot.position.x,
                1.78,
                unit.stageGroup.position.z + 0.15,
                28,
                4
              );
            } else if (
              (danceSlot === 5 || danceSlot === 15 || danceSlot === 16) &&
              slotPhase >= 0.65 &&
              !spinBurstDoneByRobot[unit.id]
            ) {
              // Extra golden celebration burst right when the 360-degree Gasing Spin, Grand Star Pose, or Stage Swap Duet lands!
              spinBurstDoneByRobot[unit.id] = true;
              triggerDanceCelebrationBurst(
                unit.stageGroup.position.x + unit.robotRoot.position.x,
                1.92,
                unit.stageGroup.position.z + 0.2,
                34,
                5
              );
            }
          }

          if (danceSlot === 0) {
            // 1. Joget Ayun Ceria Nusantara
            expression = 'happy';
            gazeX = halfWave * 0.35 * mirror;
            gazeY = -0.06;
            targetRootX = halfWave * 0.09 * mirror;
            targetRootY = bounce * (0.048 + musicEnergy * 0.055);
            targetRootRotY = halfWave * 0.16 * mirror;
            targetLeftLegX = beatWave * 0.14 * legScale;
            targetRightLegX = -beatWave * 0.14 * legScale;
            targetTorsoRotZ = halfWave * 0.13 * mirror * groove;
            targetTorsoRotY = beatWave * 0.11;
            targetTorsoRotX = -0.02 + bounce * 0.04;
            targetHeadRotZ = -halfWave * 0.19 * mirror;
            targetHeadRotY = halfWave * 0.16 * mirror;
            targetHeadRotX = -0.04 + bounce * 0.08;
            lShX = -1.45 + beatWave * 0.45 * groove;
            lShZ = -0.45 - bounce * 0.15;
            lElX = -0.78 + beatWave * 0.25;
            lWrZ = beatWave * 0.38;
            rShX = -1.45 - beatWave * 0.45 * groove;
            rShZ = 0.45 + bounce * 0.15;
            rElX = -0.78 - beatWave * 0.25;
            rWrZ = -beatWave * 0.38;
            fingerCurl = 0.04;
            targetAntLeftWiggle = beatWave * 0.28 * groove;
            targetAntRightWiggle = -beatWave * 0.28 * groove;
          } else if (danceSlot === 1) {
            // 2. Goyang Robot Patah-Patah Kocak (Hilarious Staccato Robot Pop-Lock!)
            const snap = Math.round(Math.sin(globalT * 6.2) * 2) / 2;
            const snapAlt = Math.round(Math.cos(globalT * 6.2) * 2) / 2;
            expression = snap > 0 ? 'curious' : 'wink';
            gazeX = snap * 0.72 * mirror;
            gazeY = snapAlt * 0.24;
            targetRootX = snap * 0.07 * mirror;
            targetRootY = Math.abs(snap) * 0.045;
            targetRootRotY = snap * 0.22 * mirror;
            targetLeftLegX = snap * 0.16 * legScale;
            targetRightLegX = -snap * 0.16 * legScale;
            targetTorsoRotZ = snap * 0.14 * mirror;
            targetTorsoRotY = snapAlt * 0.18;
            targetHeadRotY = -snap * 0.32 * mirror;
            targetHeadRotZ = snapAlt * 0.22;
            targetHeadRotX = snap * 0.12;
            lShX = -1.2 + snap * 0.65;
            lShZ = -0.48 - Math.abs(snapAlt) * 0.24;
            lElX = -1.48 + snapAlt * 0.4;
            lWrZ = snap * 0.55;
            rShX = -1.2 - snap * 0.65;
            rShZ = 0.48 + Math.abs(snapAlt) * 0.24;
            rElX = -1.48 - snapAlt * 0.4;
            rWrZ = -snap * 0.55;
            fingerCurl = 0.02;
            targetAntLeftWiggle = snap * 0.34;
            targetAntRightWiggle = -snapAlt * 0.34;
          } else if (danceSlot === 2) {
            // 3. Bernyanyi Lucu Duet (holds imaginary mic + expressive melody hand!)
            expression = Math.sin(t * 1.4) > 0.72 ? 'wink' : 'smile';
            gazeX = Math.sin(t * 1.6) * 0.38;
            gazeY = -0.08 + Math.sin(t * 2.8) * 0.06;
            targetRootX = halfWave * 0.06 * mirror;
            targetRootY = bounce * (0.032 + musicEnergy * 0.04);
            targetRootRotY = halfWave * 0.12 * mirror;
            targetLeftLegX = halfWave * 0.08 * legScale;
            targetRightLegX = -halfWave * 0.08 * legScale;
            targetTorsoRotZ = halfWave * 0.09 * mirror;
            targetTorsoRotX = -0.035 + Math.sin(t * 2.85) * 0.035;
            targetHeadRotZ = -halfWave * 0.16 * mirror;
            targetHeadRotY = Math.sin(t * 2.2) * 0.18;
            targetHeadRotX = -0.06 + unit.smoothMouth * 0.09;
            rShX = -1.22 + halfWave * 0.08;
            rShZ = 0.14;
            rElX = -1.52;
            rWrZ = -0.22 + beatWave * 0.1;
            lShX = -0.82 + halfWave * 0.48 * groove;
            lShZ = -0.48 - bounce * 0.2;
            lElX = -0.62 + beatWave * 0.28;
            lWrZ = halfWave * 0.46;
            fingerCurl = 0.1;
            targetAntLeftWiggle = Math.sin(t * 6.4) * 0.24;
            targetAntRightWiggle = Math.cos(t * 6.4) * 0.24;
          } else if (danceSlot === 3) {
            // 4. Goyang Dayung Perahu Buol (Comedic Boat-Rowing Groove!)
            const row = Math.sin(globalT * 3.8);
            const rowCos = Math.cos(globalT * 3.8);
            expression = 'happy';
            gazeX = row * 0.36 * mirror;
            gazeY = -0.04;
            targetRootY = Math.abs(row) * 0.045;
            targetRootRotY = row * 0.18 * mirror;
            targetTorsoRotX = 0.06 + row * 0.14;
            targetTorsoRotZ = rowCos * 0.14 * mirror;
            targetHeadRotX = -row * 0.1;
            targetHeadRotZ = -rowCos * 0.16 * mirror;
            lShX = -0.95 + row * 0.58;
            lShZ = -0.34 - Math.abs(rowCos) * 0.18;
            lElX = -0.95 - rowCos * 0.45;
            lWrZ = row * 0.42;
            rShX = -0.95 + row * 0.58;
            rShZ = 0.34 + Math.abs(rowCos) * 0.18;
            rElX = -0.95 - rowCos * 0.45;
            rWrZ = -row * 0.42;
            fingerCurl = 0.24;
            targetAntLeftWiggle = row * 0.28;
            targetAntRightWiggle = row * 0.28;
          } else if (danceSlot === 4) {
            // 5. Tepuk & Lompat Bahagia
            expression = 'happy';
            gazeX = 0;
            gazeY = -0.08;
            targetRootY = bounce * (0.065 + musicEnergy * 0.065);
            targetRootRotY = beatWave * 0.12 * mirror;
            targetLeftLegX = beatWave * 0.16 * legScale;
            targetRightLegX = -beatWave * 0.16 * legScale;
            targetTorsoRotZ = beatWave * 0.09 * mirror;
            targetHeadRotX = -0.06 + bounce * 0.09;
            targetHeadRotZ = -beatWave * 0.14 * mirror;
            lShX = -2.05 + beatWave * 0.36;
            lShZ = -0.48 - bounce * 0.16;
            lElX = -0.42 - bounce * 0.24;
            lWrZ = beatWave * 0.42;
            rShX = -2.05 - beatWave * 0.36;
            rShZ = 0.48 + bounce * 0.16;
            rElX = -0.42 - bounce * 0.24;
            rWrZ = -beatWave * 0.42;
            fingerCurl = 0.02;
            targetAntLeftWiggle = 0.26 * bounce;
            targetAntRightWiggle = 0.26 * bounce;
          } else if (danceSlot === 5) {
            // 6. Goyang Putar Gasing 360° & Shimmy Kocak!
            const rawSpin = THREE.MathUtils.clamp((slotPhase - 0.22) / 0.48, 0, 1);
            const smoothSpin = rawSpin * rawSpin * (3 - 2 * rawSpin);
            const fastShimmy = Math.sin(globalT * 12.0);
            expression = rawSpin > 0.05 && rawSpin < 0.95 ? 'happy' : 'wink';
            gazeX = fastShimmy * 0.4;
            gazeY = -0.08;
            targetRootY = bounce * 0.06 + Math.sin(smoothSpin * Math.PI) * 0.09;
            targetRootRotY = smoothSpin * Math.PI * 2 * mirror;
            targetTorsoRotZ = fastShimmy * 0.11 * mirror;
            targetHeadRotZ = -fastShimmy * 0.15 * mirror;
            // Arms spread wide joyfully during spin like soaring wings!
            lShX = -1.25;
            lShZ = -0.78 - Math.sin(smoothSpin * Math.PI) * 0.32;
            lElX = -0.32;
            lWrZ = fastShimmy * 0.35;
            rShX = -1.25;
            rShZ = 0.78 + Math.sin(smoothSpin * Math.PI) * 0.32;
            rElX = -0.32;
            rWrZ = -fastShimmy * 0.35;
            fingerCurl = 0.01;
            targetAntLeftWiggle = 0.32 * fastShimmy;
            targetAntRightWiggle = -0.32 * fastShimmy;
          } else if (danceSlot === 6) {
            // 7. Tari Anggun Daerah Buol (graceful sweeping regional dance sway)
            expression = 'smile';
            gazeX = halfWave * 0.45;
            gazeY = -0.04;
            targetRootX = halfWave * 0.08 * mirror;
            targetRootY = bounce * (0.035 + musicEnergy * 0.035);
            targetRootRotY = halfWave * 0.2 * mirror;
            targetTorsoRotZ = halfWave * 0.11 * mirror;
            targetTorsoRotY = halfWave * 0.14;
            targetHeadRotY = -halfWave * 0.12;
            targetHeadRotZ = -halfWave * 0.14 * mirror;
            lShX = -0.98 + halfWave * 0.38;
            lShZ = -0.62 + halfWave * 0.24;
            lElX = -0.68 - Math.abs(halfWave) * 0.28;
            lWrZ = halfWave * 0.56;
            rShX = -0.98 - halfWave * 0.38;
            rShZ = 0.62 + halfWave * 0.24;
            rElX = -0.68 - Math.abs(halfWave) * 0.28;
            rWrZ = halfWave * 0.56;
            fingerCurl = 0.03;
            targetAntLeftWiggle = halfWave * 0.22;
            targetAntRightWiggle = -halfWave * 0.22;
          } else if (danceSlot === 7) {
            // 8. Goyang Kepak Sayap & Angguk Disko Kocak! (Funky Chicken Wing-Flap!)
            const flap = Math.abs(Math.sin(globalT * 7.6));
            const bob = Math.sin(globalT * 7.6);
            expression = flap > 0.72 ? 'surprised' : 'happy';
            gazeX = halfWave * 0.5 * mirror;
            gazeY = -0.1 * flap;
            targetRootX = halfWave * 0.07 * mirror;
            targetRootY = flap * (0.068 + musicEnergy * 0.05);
            targetRootRotY = halfWave * 0.2 * mirror;
            targetLeftLegX = bob * 0.15 * legScale;
            targetRightLegX = -bob * 0.15 * legScale;
            targetTorsoRotX = 0.05 + bob * 0.07;
            targetTorsoRotZ = halfWave * 0.14 * mirror;
            targetHeadRotX = bob * 0.22;
            targetHeadRotZ = -halfWave * 0.18 * mirror;
            // Tucked elbows flapping humorously like joyful wings!
            lShX = -0.58;
            lShZ = -0.36 - flap * 0.62;
            lElX = -1.78;
            lWrZ = bob * 0.48;
            rShX = -0.58;
            rShZ = 0.36 + flap * 0.62;
            rElX = -1.78;
            rWrZ = -bob * 0.48;
            fingerCurl = 0.18;
            targetAntLeftWiggle = flap * 0.34;
            targetAntRightWiggle = flap * 0.34;
          } else if (danceSlot === 8) {
            // 9. Disko Tunjuk Langit (Saturday Night Fever Point & Groove!)
            const discoPhase = Math.sin(globalT * 3.6);
            const pointRightUp = discoPhase * mirror >= 0;
            const pulse = Math.abs(Math.sin(globalT * 7.2));
            expression = pulse > 0.6 ? 'wink' : 'happy';
            gazeX = (pointRightUp ? 0.48 : -0.48);
            gazeY = -0.16;
            targetRootX = discoPhase * 0.13 * mirror;
            targetRootY = pulse * (0.055 + musicEnergy * 0.045);
            targetRootRotY = discoPhase * 0.26 * mirror;
            targetLeftLegX = discoPhase * 0.18 * legScale;
            targetRightLegX = -discoPhase * 0.18 * legScale;
            targetTorsoRotZ = (pointRightUp ? -0.15 : 0.15) * groove;
            targetTorsoRotY = discoPhase * 0.22 * mirror;
            targetHeadRotZ = pointRightUp ? 0.14 : -0.14;
            targetHeadRotX = -0.08 + pulse * 0.09;
            if (pointRightUp) {
              rShX = -2.32 - pulse * 0.18;
              rShZ = 0.56 + pulse * 0.16;
              rElX = -0.2;
              rWrZ = -0.24;
              lShX = -0.35 + pulse * 0.16;
              lShZ = -0.18;
              lElX = -1.18;
              lWrZ = 0.32;
            } else {
              lShX = -2.32 - pulse * 0.18;
              lShZ = -0.56 - pulse * 0.16;
              lElX = -0.2;
              lWrZ = 0.24;
              rShX = -0.35 + pulse * 0.16;
              rShZ = 0.18;
              rElX = -1.18;
              rWrZ = -0.32;
            }
            fingerCurl = 0.06;
            targetAntLeftWiggle = discoPhase * 0.3;
            targetAntRightWiggle = -discoPhase * 0.3;
          } else if (danceSlot === 9) {
            // 10. Ombak Tangan Gelombang (Hypnotic Liquid Arm-Wave Cascade!)
            const w = globalT * 5.2 * mirror;
            const waveLWr = Math.sin(w);
            const waveLEl = Math.sin(w - 0.65);
            const waveLSh = Math.sin(w - 1.3);
            const waveTorso = Math.sin(w - 1.95);
            const waveRSh = Math.sin(w - 2.6);
            const waveREl = Math.sin(w - 3.25);
            const waveRWr = Math.sin(w - 3.9);
            expression = 'curious';
            gazeX = waveTorso * 0.55;
            gazeY = Math.cos(w) * 0.14;
            targetRootX = waveTorso * 0.08;
            targetRootY = 0.02 + Math.abs(waveTorso) * 0.04;
            targetRootRotY = waveTorso * 0.14;
            targetTorsoRotZ = waveTorso * 0.14;
            targetTorsoRotY = Math.cos(w - 1.95) * 0.14;
            targetHeadRotZ = -waveTorso * 0.18;
            targetHeadRotY = waveTorso * 0.16;
            lShX = -1.18 + waveLSh * 0.42;
            lShZ = -0.78 + waveLSh * 0.28;
            lElX = -0.72 + waveLEl * 0.58;
            lWrZ = waveLWr * 0.62;
            rShX = -1.18 + waveRSh * 0.42;
            rShZ = 0.78 - waveRSh * 0.28;
            rElX = -0.72 + waveREl * 0.58;
            rWrZ = -waveRWr * 0.62;
            fingerCurl = 0.02;
            targetAntLeftWiggle = waveLSh * 0.3;
            targetAntRightWiggle = waveRSh * 0.3;
          } else if (danceSlot === 10) {
            // 11. Petik Gitar Akustik Ceria (Air-Guitar Serenade — super cocok untuk Morindo!)
            const strum = Math.sin(globalT * 10.5);
            const sway = Math.sin(globalT * 2.2);
            const chordShift = Math.sin(globalT * 1.35);
            expression = Math.sin(globalT * 1.9) > 0.5 ? 'wink' : 'smile';
            gazeX = sway * 0.42;
            gazeY = 0.06 + Math.abs(strum) * 0.05;
            targetRootX = sway * 0.1 * mirror;
            targetRootY = Math.abs(sway) * 0.038 + musicEnergy * 0.025;
            targetRootRotY = -0.18 + sway * 0.16;
            targetLeftLegX = sway * 0.12 * legScale;
            targetRightLegX = -sway * 0.12 * legScale;
            targetTorsoRotZ = sway * 0.11;
            targetTorsoRotX = 0.04 + Math.abs(sway) * 0.04;
            targetHeadRotZ = -sway * 0.18;
            targetHeadRotY = sway * 0.18;
            targetHeadRotX = 0.04 + Math.sin(globalT * 4.4) * 0.07;
            // Left arm extended to hold imaginary acoustic guitar neck, right arm strumming over chest!
            lShX = -1.08 + chordShift * 0.22;
            lShZ = -0.44 - chordShift * 0.14;
            lElX = -0.82 + chordShift * 0.18;
            lWrZ = 0.36 + chordShift * 0.18;
            rShX = -0.74 + strum * 0.24 * groove;
            rShZ = 0.08 + Math.abs(strum) * 0.12;
            rElX = -1.42 + strum * 0.34 * groove;
            rWrZ = -0.25 + strum * 0.42;
            fingerCurl = 0.16;
            targetAntLeftWiggle = sway * 0.24;
            targetAntRightWiggle = strum * 0.22;
          } else if (danceSlot === 11) {
            // 12. Tari Selendang & Kipas Buol (Lyrical Figure-8 Scarf Flourish — anggun & merdu!)
            const flow = Math.sin(globalT * 2.3);
            const flow2 = Math.cos(globalT * 2.3);
            const fig8 = Math.sin(globalT * 4.6);
            expression = 'smile';
            gazeX = flow * 0.48 * mirror;
            gazeY = -0.06 + flow2 * 0.06;
            targetRootX = flow * 0.12 * mirror;
            targetRootY = (0.5 + 0.5 * flow2) * (0.04 + musicEnergy * 0.03);
            targetRootRotY = flow * 0.24 * mirror;
            targetLeftLegX = flow * 0.1 * legScale;
            targetRightLegX = -flow * 0.1 * legScale;
            targetTorsoRotZ = flow * 0.13 * mirror;
            targetTorsoRotY = flow2 * 0.16 * mirror;
            targetTorsoRotX = -0.02 + fig8 * 0.03;
            targetHeadRotY = -flow * 0.18 * mirror;
            targetHeadRotZ = -flow * 0.15 * mirror;
            targetHeadRotX = -0.04 + flow2 * 0.06;
            lShX = -1.35 + flow * 0.55;
            lShZ = -0.68 - Math.abs(flow2) * 0.28;
            lElX = -0.54 - Math.abs(fig8) * 0.38;
            lWrZ = flow * 0.65 + fig8 * 0.22;
            rShX = -1.35 - flow * 0.55;
            rShZ = 0.68 + Math.abs(flow2) * 0.28;
            rElX = -0.54 - Math.abs(fig8) * 0.38;
            rWrZ = -flow * 0.65 - fig8 * 0.22;
            fingerCurl = 0.02;
            targetAntLeftWiggle = flow * 0.22;
            targetAntRightWiggle = -flow * 0.22;
          } else if (danceSlot === 12) {
            // 13. Goyang Kereta Pacu Jalur (Rhythmic Choo-Choo Pumping Groove & March!)
            const chug = Math.sin(globalT * 6.8);
            const chugCos = Math.cos(globalT * 6.8);
            expression = 'happy';
            gazeX = quarterWave * 0.42 * mirror;
            gazeY = -0.04;
            targetRootX = halfWave * 0.1 * mirror;
            targetRootY = Math.abs(chug) * (0.055 + musicEnergy * 0.045);
            targetRootRotY = halfWave * 0.18 * mirror;
            targetLeftLegX = chug * 0.22 * legScale;
            targetRightLegX = -chug * 0.22 * legScale;
            targetTorsoRotX = 0.05 + Math.abs(chug) * 0.05;
            targetTorsoRotY = chug * 0.16;
            targetTorsoRotZ = halfWave * 0.1 * mirror;
            targetHeadRotX = chug * 0.14;
            targetHeadRotZ = -halfWave * 0.12 * mirror;
            // Alternating forward-backward locomotive piston elbows!
            lShX = -0.68 + chug * 0.56;
            lShZ = -0.26;
            lElX = -1.48 - chugCos * 0.32;
            lWrZ = chug * 0.28;
            rShX = -0.68 - chug * 0.56;
            rShZ = 0.26;
            rElX = -1.48 + chugCos * 0.32;
            rWrZ = -chug * 0.28;
            fingerCurl = 0.26;
            targetAntLeftWiggle = chug * 0.32;
            targetAntRightWiggle = -chug * 0.32;
          } else if (danceSlot === 13) {
            // 14. Hip-Hop Silang Tangan (Cross-Chest Snap Open & Swagger Bounce!)
            const hipPhase = Math.sin(globalT * 4.4);
            const openSnap = hipPhase > 0 ? 1 : 0;
            const nod = Math.abs(Math.sin(globalT * 8.8));
            expression = openSnap ? 'happy' : 'wink';
            gazeX = hipPhase * 0.4 * mirror;
            gazeY = -0.05;
            targetRootX = Math.sin(globalT * 2.2) * 0.12 * mirror;
            targetRootY = nod * (0.058 + musicEnergy * 0.05);
            targetRootRotY = hipPhase * 0.22 * mirror;
            targetLeftLegX = hipPhase * 0.18 * legScale;
            targetRightLegX = -hipPhase * 0.18 * legScale;
            targetTorsoRotX = openSnap ? -0.06 : 0.09;
            targetTorsoRotZ = hipPhase * 0.13 * mirror;
            targetHeadRotX = nod * 0.18 - 0.05;
            targetHeadRotZ = -hipPhase * 0.16 * mirror;
            // Alternate between crossing forearms over chest & snapping wide out!
            lShX = openSnap ? -1.35 : -0.92;
            lShZ = openSnap ? -0.82 - nod * 0.15 : 0.14;
            lElX = openSnap ? -0.35 : -1.55;
            lWrZ = openSnap ? 0.35 : -0.25;
            rShX = openSnap ? -1.35 : -0.92;
            rShZ = openSnap ? 0.82 + nod * 0.15 : -0.14;
            rElX = openSnap ? -0.35 : -1.55;
            rWrZ = openSnap ? -0.35 : 0.25;
            fingerCurl = openSnap ? 0.02 : 0.24;
            targetAntLeftWiggle = (openSnap ? 0.34 : -0.16) * groove;
            targetAntRightWiggle = (openSnap ? 0.34 : -0.16) * groove;
          } else if (danceSlot === 14) {
            // 15. Zumba Tinju Langit Ceria (Energetic Diagonal Sky-Punch & Side Groove!)
            const punch = Math.sin(globalT * 6.0);
            const leftUp = punch > 0;
            const hop = Math.abs(punch);
            expression = 'happy';
            gazeX = punch * 0.42;
            gazeY = -0.12;
            targetRootX = Math.sin(globalT * 3.0) * 0.14 * mirror;
            targetRootY = hop * (0.068 + musicEnergy * 0.055);
            targetRootRotY = punch * 0.2;
            targetLeftLegX = punch * 0.2 * legScale;
            targetRightLegX = -punch * 0.2 * legScale;
            targetTorsoRotZ = -punch * 0.15;
            targetTorsoRotY = punch * 0.18;
            targetHeadRotZ = punch * 0.15;
            targetHeadRotX = -0.06 + hop * 0.1;
            lShX = leftUp ? -2.28 - hop * 0.16 : -0.62;
            lShZ = leftUp ? -0.42 - hop * 0.14 : -0.22;
            lElX = leftUp ? -0.22 : -1.42;
            lWrZ = leftUp ? 0.24 : -0.12;
            rShX = !leftUp ? -2.28 - hop * 0.16 : -0.62;
            rShZ = !leftUp ? 0.42 + hop * 0.14 : 0.22;
            rElX = !leftUp ? -0.22 : -1.42;
            rWrZ = !leftUp ? -0.24 : 0.12;
            fingerCurl = 0.22;
            targetAntLeftWiggle = punch * 0.34;
            targetAntRightWiggle = -punch * 0.34;
          } else if (danceSlot === 15) {
            // 16. Selebrasi Bintang Panggung (Grand Finale Star-Burst, Double Hop & Joyful Wave!)
            const starHop = Math.abs(Math.sin(globalT * 6.6));
            const starWave = Math.sin(globalT * 10.2);
            expression = starHop > 0.55 ? 'happy' : 'wink';
            gazeX = halfWave * 0.32 * mirror;
            gazeY = -0.14;
            targetRootX = halfWave * 0.08 * mirror;
            targetRootY = starHop * (0.085 + musicEnergy * 0.065);
            targetRootRotY = halfWave * 0.24 * mirror;
            targetLeftLegX = starHop * 0.16 * legScale;
            targetRightLegX = -starHop * 0.16 * legScale;
            targetTorsoRotX = -0.06 - starHop * 0.05;
            targetTorsoRotZ = halfWave * 0.11 * mirror;
            targetHeadRotX = -0.1 + starHop * 0.08;
            targetHeadRotZ = -halfWave * 0.15 * mirror;
            // Both arms high in joyful V-star celebration waving excitedly!
            lShX = -2.36 + starWave * 0.14;
            lShZ = -0.68 - starHop * 0.22;
            lElX = -0.28 + Math.abs(starWave) * 0.16;
            lWrZ = starWave * 0.52;
            rShX = -2.36 - starWave * 0.14;
            rShZ = 0.68 + starHop * 0.22;
            rElX = -0.28 + Math.abs(starWave) * 0.16;
            rWrZ = -starWave * 0.52;
            fingerCurl = 0.01;
            targetAntLeftWiggle = 0.36 * starHop;
            targetAntRightWiggle = 0.36 * starHop;
          } else {
            // 17. Tukar Posisi Duet Panggung (Cheerful Cross-Stage Duet Wave, Groove Step & High-Five Flourish!)
            const duetGroove = Math.sin(globalT * 6.2);
            const duetHop = Math.abs(Math.sin(globalT * 6.2));
            const isPartnerOnRight = isOnLeft;
            expression = duetHop > 0.5 ? 'happy' : 'wink';
            gazeX = isPartnerOnRight ? 0.42 : -0.42;
            gazeY = -0.08;
            targetRootX = duetGroove * 0.07 * mirror;
            targetRootY = duetHop * (0.072 + musicEnergy * 0.05);
            targetRootRotY = (isPartnerOnRight ? 0.16 : -0.16) + duetGroove * 0.18;
            targetLeftLegX = duetGroove * 0.22 * legScale;
            targetRightLegX = -duetGroove * 0.22 * legScale;
            targetTorsoRotX = -0.04;
            targetTorsoRotZ = duetGroove * 0.1 * mirror;
            targetHeadRotY = isPartnerOnRight ? 0.18 : -0.18;
            targetHeadRotZ = -duetGroove * 0.14 * mirror;
            // Inner arm reaches up in a cheerful partner high-five wave while outer arm grooves rhythmically
            if (isPartnerOnRight) {
              rShX = -2.18 + Math.sin(globalT * 9.5) * 0.18;
              rShZ = 0.56 + duetHop * 0.16;
              rElX = -0.42;
              rWrZ = Math.sin(globalT * 10.5) * 0.48;
              lShX = -0.95 + duetGroove * 0.32;
              lShZ = -0.36;
              lElX = -1.08;
              lWrZ = -duetGroove * 0.24;
            } else {
              lShX = -2.18 + Math.sin(globalT * 9.5) * 0.18;
              lShZ = -0.56 - duetHop * 0.16;
              lElX = -0.42;
              lWrZ = -Math.sin(globalT * 10.5) * 0.48;
              rShX = -0.95 - duetGroove * 0.32;
              rShZ = 0.36;
              rElX = -1.08;
              rWrZ = duetGroove * 0.24;
            }
            fingerCurl = 0.02;
            targetAntLeftWiggle = 0.32 * duetGroove;
            targetAntRightWiggle = -0.32 * duetGroove;
          }
        }
      }

      if (unit.activeGesture && gestureEnv > 0.001) {
        const g = gestureProgress;
        const e = gestureEnv;

        if (unit.activeGesture === 'wave_cheerful') {
          expression = 'happy';
          const waveSwing = Math.sin(g * Math.PI * 6);
          targetHeadRotZ = -0.18 * e;
          targetHeadRotY = 0.12 * e;
          targetTorsoRotZ = -0.05 * e;
          rShX = THREE.MathUtils.lerp(rShX, -2.15, e);
          rShZ = THREE.MathUtils.lerp(rShZ, 0.55 + waveSwing * 0.28, e);
          rElX = THREE.MathUtils.lerp(rElX, -0.55, e);
          rWrZ = waveSwing * 0.45 * e;
          lShZ = THREE.MathUtils.lerp(lShZ, -0.28, e);
          lElX = THREE.MathUtils.lerp(lElX, -0.65, e);
          fingerCurl = THREE.MathUtils.lerp(fingerCurl, 0.02, e);
          targetAntLeftWiggle = 0.22 * waveSwing * e;
          targetAntRightWiggle = -0.22 * waveSwing * e;
        } else if (unit.activeGesture === 'happy_bounce') {
          expression = 'happy';
          const hop = Math.abs(Math.sin(g * Math.PI * 3));
          targetRootY = hop * 0.13 * e;
          targetHeadRotX = -0.08 * hop * e;
          targetTorsoRotY = Math.sin(g * Math.PI * 3) * 0.12 * e;
          rShX = THREE.MathUtils.lerp(rShX, -2.35, e);
          rShZ = THREE.MathUtils.lerp(rShZ, 0.48 + hop * 0.18, e);
          rElX = THREE.MathUtils.lerp(rElX, -0.35, e);
          lShX = THREE.MathUtils.lerp(lShX, -2.35, e);
          lShZ = THREE.MathUtils.lerp(lShZ, -0.48 - hop * 0.18, e);
          lElX = THREE.MathUtils.lerp(lElX, -0.35, e);
          fingerCurl = 0.02;
          targetAntLeftWiggle = 0.25 * hop * e;
          targetAntRightWiggle = 0.25 * hop * e;
        } else if (unit.activeGesture === 'curious_peek') {
          expression = 'curious';
          const lookWave = Math.sin(g * Math.PI * 2);
          gazeX = lookWave * 0.85;
          gazeY = -0.15;
          targetTorsoRotX = 0.14 * e;
          targetHeadRotY = lookWave * 0.36 * e;
          targetHeadRotZ = -lookWave * 0.22 * e;
          lShX = THREE.MathUtils.lerp(lShX, -0.78, e);
          lShZ = THREE.MathUtils.lerp(lShZ, -0.06, e);
          lElX = THREE.MathUtils.lerp(lElX, -1.18, e);
          rShX = THREE.MathUtils.lerp(rShX, -0.78, e);
          rShZ = THREE.MathUtils.lerp(rShZ, 0.06, e);
          rElX = THREE.MathUtils.lerp(rElX, -1.18, e);
          targetAntLeftWiggle = lookWave * 0.28 * e;
          targetAntRightWiggle = -lookWave * 0.28 * e;
        } else if (unit.activeGesture === 'salute_wink') {
          expression = 'wink';
          targetHeadRotZ = 0.09 * e;
          targetTorsoRotX = -0.05 * e;
          rShX = THREE.MathUtils.lerp(rShX, -1.75, e);
          rShZ = THREE.MathUtils.lerp(rShZ, 0.38, e);
          rElX = THREE.MathUtils.lerp(rElX, -1.65, e);
          rWrZ = -0.25 * e;
          lShX = THREE.MathUtils.lerp(lShX, -0.12, e);
          lShZ = THREE.MathUtils.lerp(lShZ, -0.32, e);
          lElX = THREE.MathUtils.lerp(lElX, -0.85, e);
          fingerCurl = 0.04;
          targetAntRightWiggle = 0.22 * e;
        } else if (unit.activeGesture === 'shy_shimmy') {
          expression = 'happy';
          const shimmy = Math.sin(g * Math.PI * 6);
          targetRootRotY = shimmy * 0.14 * e;
          targetTorsoRotZ = shimmy * 0.11 * e;
          targetHeadRotZ = -shimmy * 0.18 * e;
          lShX = THREE.MathUtils.lerp(lShX, -0.58 + shimmy * 0.24, e);
          lShZ = THREE.MathUtils.lerp(lShZ, -0.28, e);
          lElX = THREE.MathUtils.lerp(lElX, -1.05, e);
          rShX = THREE.MathUtils.lerp(rShX, -0.58 - shimmy * 0.24, e);
          rShZ = THREE.MathUtils.lerp(rShZ, 0.28, e);
          rElX = THREE.MathUtils.lerp(rElX, -1.05, e);
          targetAntLeftWiggle = -shimmy * 0.26 * e;
          targetAntRightWiggle = shimmy * 0.26 * e;
        } else if (unit.activeGesture === 'heart_welcome') {
          expression = 'happy';
          targetHeadRotX = -0.05 * e;
          targetTorsoRotX = -0.04 * e;
          lShX = THREE.MathUtils.lerp(lShX, -1.15, e);
          lShZ = THREE.MathUtils.lerp(lShZ, -0.58, e);
          lElX = THREE.MathUtils.lerp(lElX, -0.65, e);
          rShX = THREE.MathUtils.lerp(rShX, -1.15, e);
          rShZ = THREE.MathUtils.lerp(rShZ, 0.58, e);
          rElX = THREE.MathUtils.lerp(rElX, -0.65, e);
          fingerCurl = 0.03;
          targetAntLeftWiggle = 0.18 * e;
          targetAntRightWiggle = 0.18 * e;
        }
      }

      // Add joyful walking stride & subtle torso lean while swapping positions across the stage
      if (swapTravel > 0.03) {
        const moveSign = Math.sign(deltaXToTarget) || 1;
        const walkStride = Math.sin(globalT * 11.5) * 0.34 * swapTravel;
        const legMult = costumeModeRef.current === 'adat_buol' ? 0.52 : 1.0;
        targetLeftLegX += walkStride * legMult;
        targetRightLegX -= walkStride * legMult;
        targetRootY += Math.abs(Math.sin(globalT * 11.5)) * 0.055 * swapTravel;
        targetTorsoRotZ += -moveSign * 0.1 * swapTravel;
        lShX -= walkStride * 0.65;
        rShX += walkStride * 0.65;
      }

      // Smooth damped joint updates
      unit.robotRoot.position.x = THREE.MathUtils.damp(
        unit.robotRoot.position.x,
        targetRootX,
        8,
        dt
      );
      unit.shadowPlane.position.x = unit.robotRoot.position.x;
      unit.robotRoot.position.y = THREE.MathUtils.damp(
        unit.robotRoot.position.y,
        targetRootY,
        10,
        dt
      );
      unit.robotRoot.rotation.y = THREE.MathUtils.damp(
        unit.robotRoot.rotation.y,
        targetRootRotY,
        8,
        dt
      );
      unit.leftLeg.rotation.x = THREE.MathUtils.damp(
        unit.leftLeg.rotation.x,
        targetLeftLegX,
        9,
        dt
      );
      unit.rightLeg.rotation.x = THREE.MathUtils.damp(
        unit.rightLeg.rotation.x,
        targetRightLegX,
        9,
        dt
      );
      unit.torsoGroup.position.y = 0.95 + breath + speakBounce;
      unit.torsoGroup.rotation.y = THREE.MathUtils.damp(
        unit.torsoGroup.rotation.y,
        targetTorsoRotY,
        7,
        dt
      );
      unit.torsoGroup.rotation.x = THREE.MathUtils.damp(
        unit.torsoGroup.rotation.x,
        targetTorsoRotX,
        7,
        dt
      );
      unit.torsoGroup.rotation.z = THREE.MathUtils.damp(
        unit.torsoGroup.rotation.z,
        targetTorsoRotZ,
        7,
        dt
      );

      unit.headGroup.rotation.y = THREE.MathUtils.damp(
        unit.headGroup.rotation.y,
        targetHeadRotY,
        9,
        dt
      );
      unit.headGroup.rotation.x = THREE.MathUtils.damp(
        unit.headGroup.rotation.x,
        targetHeadRotX,
        9,
        dt
      );
      unit.headGroup.rotation.z = THREE.MathUtils.damp(
        unit.headGroup.rotation.z,
        targetHeadRotZ,
        9,
        dt
      );

      // Playful twin antenna wiggle
      if (unit.antennaPivots.length === 2) {
        unit.antennaPivots[0].rotation.z = THREE.MathUtils.damp(
          unit.antennaPivots[0].rotation.z,
          0.28 + targetAntLeftWiggle,
          10,
          dt
        );
        unit.antennaPivots[1].rotation.z = THREE.MathUtils.damp(
          unit.antennaPivots[1].rotation.z,
          -0.28 - targetAntRightWiggle,
          10,
          dt
        );
      }

      // Arms & hands
      unit.leftArm.shoulder.rotation.x = THREE.MathUtils.damp(
        unit.leftArm.shoulder.rotation.x,
        lShX,
        9,
        dt
      );
      unit.leftArm.shoulder.rotation.z = THREE.MathUtils.damp(
        unit.leftArm.shoulder.rotation.z,
        lShZ,
        9,
        dt
      );
      unit.leftArm.elbow.rotation.x = THREE.MathUtils.damp(
        unit.leftArm.elbow.rotation.x,
        lElX,
        9,
        dt
      );
      unit.leftArm.hand.wrist.rotation.z = THREE.MathUtils.damp(
        unit.leftArm.hand.wrist.rotation.z,
        lWrZ,
        10,
        dt
      );

      unit.rightArm.shoulder.rotation.x = THREE.MathUtils.damp(
        unit.rightArm.shoulder.rotation.x,
        rShX,
        9,
        dt
      );
      unit.rightArm.shoulder.rotation.z = THREE.MathUtils.damp(
        unit.rightArm.shoulder.rotation.z,
        rShZ,
        9,
        dt
      );
      unit.rightArm.elbow.rotation.x = THREE.MathUtils.damp(
        unit.rightArm.elbow.rotation.x,
        rElX,
        9,
        dt
      );
      unit.rightArm.hand.wrist.rotation.z = THREE.MathUtils.damp(
        unit.rightArm.hand.wrist.rotation.z,
        rWrZ,
        10,
        dt
      );

      for (let f = 1; f < unit.leftArm.hand.fingers.length; f++) {
        unit.leftArm.hand.fingers[f].rotation.x = THREE.MathUtils.damp(
          unit.leftArm.hand.fingers[f].rotation.x,
          fingerCurl + f * 0.04,
          11,
          dt
        );
        unit.rightArm.hand.fingers[f].rotation.x = THREE.MathUtils.damp(
          unit.rightArm.hand.fingers[f].rotation.x,
          fingerCurl + f * 0.04,
          11,
          dt
        );
      }

      // Update OLED Visor Face Canvas (~30fps)
      if (globalT - unit.lastVisorRenderTime > 0.032) {
        unit.lastVisorRenderTime = globalT;
        unit.visorController.render(
          unit.smoothMouth,
          blinkAmount,
          t,
          expression,
          gazeX,
          gazeY
        );
      }

      // Update 3D Chest Nameplate Data Bar (shows active/speaking indicator right under JOE or JORA's name)
      const isUnitSelectedSpeaker =
        isLiveRef.current &&
        globalMode !== 'standby' &&
        (speaker === 'both' || speaker === unit.id);
      const chestMode: ChestNameplateMode = isThisUnitSpeaking
        ? 'speaking'
        : isUnitSelectedSpeaker
        ? 'active'
        : 'idle';
      unit.chestPlateController.render(chestMode, unit.smoothMouth, globalT);
    };

    const tick = () => {
      if (isDisposed || isContextLost) return;
      if (document.hidden) {
        frameId = window.setTimeout(tick, 400);
        return;
      }
      if (renderer.getContext().isContextLost()) {
        isContextLost = true;
        scheduleContextRecovery();
        return;
      }

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const castMode = activeRobotsRef.current;
      const globalMode = robotStateRef.current;
      const speaker = speakingRobotRef.current;
      const showBuolAttire = costumeModeRef.current === 'adat_buol';
      const rawSpeechAmp = Math.max(0, Math.min(1, speechLevelRef.current));
      const bands = eqBandsRef.current;

      let triggeredGesture = false;
      if (externalGestureSignalRef.current !== lastHandledSignal) {
        lastHandledSignal = externalGestureSignalRef.current;
        triggeredGesture = true;
      }

      const nowMusicDancing = isMusicDancingRef.current;
      if (nowMusicDancing && !wasMusicDancingGlobal) {
        musicDanceStartTime = t;
      }
      wasMusicDancingGlobal = nowMusicDancing;

      for (const unit of robotUnits) {
        for (const part of unit.buolCostumeParts) {
          if (part.visible !== showBuolAttire) part.visible = showBuolAttire;
        }
        for (const part of unit.modernOnlyParts) {
          if (part.visible === showBuolAttire) part.visible = !showBuolAttire;
        }
        animateRobotUnit(
          unit,
          dt,
          t,
          castMode,
          globalMode,
          speaker,
          rawSpeechAmp,
          bands,
          triggeredGesture
        );
      }

      if (!isMusicDancingRef.current) {
        lastDanceSlotByRobot.joe = -1;
        lastDanceSlotByRobot.jora = -1;
        spinBurstDoneByRobot.joe = false;
        spinBurstDoneByRobot.jora = false;
      }
      updateDanceCelebrationFx(dt, t);

      controls.update();
      try {
        renderer.render(scene, camera);
      } catch {
        isContextLost = true;
        scheduleContextRecovery();
        return;
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (isDisposed || isContextLost || document.hidden) return;
      clock.getDelta();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      frameId = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    tick();

    return () => {
      isDisposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearTimeout(revealFallbackTimer);
      if (recoveryTimer !== null) {
        window.clearTimeout(recoveryTimer);
        recoveryTimer = null;
      }
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      for (const unit of robotUnits) {
        unit.visorController.dispose();
        unit.chestPlateController.dispose();
        unit.teleportParticles.geometry.dispose();
        unit.teleportParticlesMat.dispose();
      }
      confettiGeo.dispose();
      confettiMat.dispose();
      for (const tex of emojiTextures) {
        tex.dispose();
      }
      for (const ep of emojiParticles) {
        ep.mat.dispose();
      }
      contactShadowTexture.dispose();
      buolYellowTunicTex.dispose();
      buolBlackSarungTex.dispose();
      buolGoldSashTex.dispose();
      sharedTorsoGeo.dispose();
      bgTexture?.dispose();
      envRT?.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });
      applyStageBackgroundRef.current = null;
      applySolidBackgroundRef.current = null;
      renderer.dispose();
    };
  }, [rendererEpoch]);

  return (
    <div
      className={`relative isolate w-full h-full overflow-hidden select-none transition-colors duration-500 ${
        solidBackgroundColor ? '' : isDay ? 'bg-sky-200' : 'bg-slate-950'
      }`}
      style={solidBackgroundColor ? { backgroundColor: solidBackgroundColor } : undefined}
    >
      {!solidBackgroundColor && (
        <>
          {/* Vibrant Stage Panorama Background (Daylight Bright vs Evening Twilight) */}
          <img
            src={customBackgroundUrl || SCHOOL_COURTYARD_IMAGE}
            alt="Latar panggung 3D JOE dan JORA"
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="sync"
            draggable={false}
            className={`absolute inset-0 z-0 w-full h-full object-cover object-center pointer-events-none transition-all duration-500 ${
              isDay
                ? 'brightness-110 saturate-110 contrast-[1.02]'
                : 'brightness-[0.68] saturate-[1.08] contrast-[1.08]'
            }`}
          />

          {/* Atmospheric Day / Night Scrim */}
          <div
            className="absolute inset-0 z-[1] pointer-events-none transition-all duration-500"
            style={{
              background: isDay
                ? 'linear-gradient(180deg, rgba(254,249,195,0.22) 0%, rgba(186,230,253,0.08) 28%, rgba(255,255,255,0.02) 72%, rgba(15,23,42,0.16) 100%)'
                : 'linear-gradient(180deg, rgba(15,23,42,0.52) 0%, rgba(30,27,75,0.26) 35%, rgba(15,23,42,0.18) 74%, rgba(2,6,23,0.58) 100%)',
            }}
          />
        </>
      )}

      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 z-10 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {webglFallback && (
        <div className="absolute inset-0 z-20 flex items-center justify-center p-6">
          <button
            type="button"
            onClick={() => onRobotClick?.()}
            className="max-w-sm rounded-2xl bg-slate-900/90 hover:bg-slate-800/95 border border-sky-400/30 p-6 text-center text-white shadow-2xl cursor-pointer transition-colors"
          >
            <h2 className="text-xl font-bold mb-2">
              {activeRobots === 'jora'
                ? 'JORA · Pak Guru Asari'
                : activeRobots === 'both'
                ? 'JOE & JORA · Pak Guru Asari'
                : 'JOE · Pak Guru Asari'}
            </h2>
            <p className="text-sm text-slate-300">
              Mode pratinjau 2D aktif karena perangkat belum mendukung WebGL 3D. Klik kartu ini untuk mengaktifkan atau menonaktifkan asisten robot.
            </p>
          </button>
        </div>
      )}
    </div>
  );
};
