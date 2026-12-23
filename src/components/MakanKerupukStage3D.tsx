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

interface MakanKerupukStage3DProps {
  phase: TugMatchPhase;
  /** 0..1 eaten progress for JOE (Tim Biru, left) */
  blueProgress: number;
  /** 0..1 eaten progress for JORA (Tim Merah, right) */
  redProgress: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

/**
 * Procedural crispy Indonesian white-golden kerupuk texture (bubbly fried cassava cracker).
 */
function createKerupukTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 128);
  grad.addColorStop(0, '#fffdf4');
  grad.addColorStop(0.65, '#f9ebbf');
  grad.addColorStop(1, '#e8c474');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crispy fried air bubbles & wavy ridges
  for (let i = 0; i < 140; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 3 + (i % 7);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 159, 64, 0.28)' : 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wavy ruffled kerupuk lines
  ctx.strokeStyle = 'rgba(202, 138, 4, 0.25)';
  ctx.lineWidth = 3;
  for (let y = 24; y < 256; y += 28) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin(x * 0.08 + y) * 5;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface HangingKerupukRig {
  pivot: THREE.Group;
  kerupukGroup: THREE.Group;
  chunks: THREE.Mesh[];
  stringMesh: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds a realistic hanging Indonesian Kerupuk (10 edible crispy ruffle chunks on a swinging red-white string).
 */
function buildHangingKerupukRig(
  xPos: number,
  topY: number,
  stringLen: number,
  kerupukMat: THREE.MeshStandardMaterial,
  stringMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): HangingKerupukRig {
  const pivot = new THREE.Group();
  pivot.position.set(xPos, topY, 0.32);

  const localGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    localGeos.push(g);
    return g;
  };

  const stringGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, stringLen, 8));
  const stringMesh = new THREE.Mesh(stringGeo, stringMat);
  stringMesh.position.y = -stringLen * 0.5;
  pivot.add(stringMesh);

  const kerupukGroup = new THREE.Group();
  kerupukGroup.position.set(0, -stringLen - 0.1, 0);
  pivot.add(kerupukGroup);

  // 10 crispy ruffled chunks arranged in a classic circular Indonesian Kerupuk Warung rosette
  // Ordered bottom-to-top so biting eats naturally from the bottom rim upward!
  const chunkOffsets: Array<[number, number, number, number]> = [
    [0.0, -0.15, 0.02, 0.115],
    [-0.12, -0.11, -0.015, 0.11],
    [0.12, -0.11, 0.015, 0.11],
    [-0.16, -0.01, 0.02, 0.115],
    [0.16, -0.01, -0.02, 0.115],
    [0.0, -0.03, 0.03, 0.125],
    [-0.11, 0.09, -0.015, 0.11],
    [0.11, 0.09, 0.015, 0.11],
    [0.0, 0.06, -0.025, 0.115],
    [0.0, 0.14, 0.01, 0.11],
  ];

  const chunks: THREE.Mesh[] = [];
  const puffGeo = trackGeo(new THREE.TorusKnotGeometry(0.065, 0.032, 24, 6, 2, 3));

  chunkOffsets.forEach(([cx, cy, cz, scale], idx) => {
    const chunk = new THREE.Mesh(puffGeo, kerupukMat);
    chunk.position.set(cx, cy, cz);
    chunk.scale.set(scale / 0.09, scale / 0.09, (scale / 0.09) * 0.52);
    chunk.rotation.set(idx * 0.7, idx * 1.1, idx * 0.5);
    chunk.castShadow = castShadow;
    kerupukGroup.add(chunk);
    chunks.push(chunk);
  });

  return {
    pivot,
    kerupukGroup,
    chunks,
    stringMesh,
    dispose: () => {
      for (const g of localGeos) g.dispose();
    },
  };
}

export const MakanKerupukStage3D: React.FC<MakanKerupukStage3DProps> = ({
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
    const BEAM_Y = 2.48;
    const ROBOT_X = 1.28;

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 50);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.15, w / Math.max(1, h));
      camera.aspect = aspect;
      const camZ = aspect < 2.1 ? THREE.MathUtils.lerp(7.6, 6.2, (aspect - 1.15) / 0.95) : 6.0;
      camera.position.set(0, 1.38, camZ);
      camera.lookAt(0, 1.16, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Sunlit schoolyard lighting
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xc2783e, 1.25);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff6e0, 2.3);
    sunKeyLight.position.set(2.8, 6.2, 5.4);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -3.8;
    sunKeyLight.shadow.camera.right = 3.8;
    sunKeyLight.shadow.camera.top = 3.8;
    sunKeyLight.shadow.camera.bottom = -1.0;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const blueRim = new THREE.DirectionalLight(0x38bdf8, 1.1);
    blueRim.position.set(-4.2, 3.0, -2.5);
    scene.add(blueRim);

    const pinkRim = new THREE.DirectionalLight(0xf472b6, 1.1);
    pinkRim.position.set(4.2, 3.0, -2.5);
    scene.add(pinkRim);

    const groundShadowMat = new THREE.ShadowMaterial({ opacity: 0.24 });
    const groundShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), groundShadowMat);
    groundShadowPlane.rotation.x = -Math.PI * 0.5;
    groundShadowPlane.position.set(0, GROUND_Y, 0);
    groundShadowPlane.receiveShadow = !isSoftwareGl;
    scene.add(groundShadowPlane);

    // ==================== OVERHEAD BAMBOO FRAME & PENNANTS ====================
    const frameGroup = new THREE.Group();
    const bambooMat = new THREE.MeshStandardMaterial({
      color: 0xb68941,
      roughness: 0.52,
      metalness: 0.06,
    });
    const bambooKnotMat = new THREE.MeshStandardMaterial({
      color: 0x7c5319,
      roughness: 0.65,
      metalness: 0.05,
    });
    const postGeo = new THREE.CylinderGeometry(0.068, 0.082, 2.95, 14);
    const beamGeo = new THREE.CylinderGeometry(0.056, 0.056, 5.15, 14);
    const knotGeo = new THREE.TorusGeometry(0.068, 0.012, 8, 16);

    for (const s of [-1, 1] as const) {
      const post = new THREE.Mesh(postGeo, bambooMat);
      post.position.set(s * 2.45, GROUND_Y + 1.47, 0.26);
      post.castShadow = !isSoftwareGl;
      frameGroup.add(post);
      for (const ky of [0.35, 1.05, 1.75, 2.35]) {
        const knot = new THREE.Mesh(knotGeo, bambooKnotMat);
        knot.rotation.x = Math.PI * 0.5;
        knot.position.set(s * 2.45, GROUND_Y + ky, 0.26);
        frameGroup.add(knot);
      }
    }

    const crossbar = new THREE.Mesh(beamGeo, bambooMat);
    crossbar.rotation.z = Math.PI * 0.5;
    crossbar.position.set(0, BEAM_Y, 0.32);
    crossbar.castShadow = !isSoftwareGl;
    frameGroup.add(crossbar);

    // Red-white festive mini flags along crossbar
    const flagRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, side: THREE.DoubleSide });
    const flagWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide });
    const miniFlagGeo = new THREE.ConeGeometry(0.075, 0.16, 3);
    for (let i = 0; i < 15; i++) {
      const fx = -2.1 + (i / 14) * 4.2;
      const mf = new THREE.Mesh(miniFlagGeo, i % 2 === 0 ? flagRedMat : flagWhiteMat);
      mf.rotation.x = Math.PI;
      mf.position.set(fx, BEAM_Y - 0.11, 0.32);
      frameGroup.add(mf);
    }
    scene.add(frameGroup);

    // ==================== HANGING INDONESIAN KERUPUK RIGS ====================
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const kerupukTex = createKerupukTexture(maxAniso);
    const kerupukMat = new THREE.MeshStandardMaterial({
      map: kerupukTex,
      roughness: 0.72,
      metalness: 0.02,
    });
    const stringMat = new THREE.MeshStandardMaterial({
      color: 0xf87171,
      roughness: 0.75,
    });

    const leftKerupuk = buildHangingKerupukRig(-ROBOT_X, BEAM_Y, 0.96, kerupukMat, stringMat, !isSoftwareGl);
    const rightKerupuk = buildHangingKerupukRig(ROBOT_X, BEAM_Y, 0.96, kerupukMat, stringMat, !isSoftwareGl);
    scene.add(leftKerupuk.pivot, rightKerupuk.pivot);

    // ==================== EXACT 3D JOE & JORA MODELS ====================
    const sharedResources = createSharedRobotFactoryResources(maxAniso);
    const joe: TugRobotRig = buildExactTugRobotRig('joe', maxAniso, sharedResources, costumeModeRef.current);
    const jora: TugRobotRig = buildExactTugRobotRig('jora', maxAniso, sharedResources, costumeModeRef.current);

    const ROBOT_SCALE = 0.8;
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);
    joe.stageGroup.position.set(-ROBOT_X, GROUND_Y, 0.04);
    jora.stageGroup.position.set(ROBOT_X, GROUND_Y, 0.04);
    scene.add(joe.stageGroup, jora.stageGroup);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== CRISPY KERUPUK CRUMB BURST PARTICLES ====================
    const CRUMB_COUNT = 28;
    const crumbPos = new Float32Array(CRUMB_COUNT * 3);
    const crumbSeeds = new Float32Array(CRUMB_COUNT * 3);
    for (let i = 0; i < CRUMB_COUNT; i++) {
      crumbSeeds[i * 3] = i < CRUMB_COUNT / 2 ? -1 : 1;
      crumbSeeds[i * 3 + 1] = ((i * 53) % 100) / 100;
      crumbSeeds[i * 3 + 2] = ((i * 37) % 100) / 100;
    }
    const crumbGeo = new THREE.BufferGeometry();
    crumbGeo.setAttribute('position', new THREE.BufferAttribute(crumbPos, 3));
    const crumbMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.09,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const crumbPoints = new THREE.Points(crumbGeo, crumbMat);
    crumbPoints.frustumCulled = false;
    scene.add(crumbPoints);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // non-fatal
      }
    }

    // ==================== ANIMATION LOOP ====================
    let prevBlueProg = blueProgressRef.current;
    let prevRedProg = redProgressRef.current;
    let blueChompBurst = 0;
    let redChompBurst = 0;
    let blueSwingVel = 0;
    let redSwingVel = 0;
    let blueSwingAng = 0;
    let redSwingAng = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 3.0;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const updateKerupukBites = (rig: HangingKerupukRig, progress: number) => {
      const eatenCount = Math.min(rig.chunks.length, Math.round(progress * rig.chunks.length));
      rig.chunks.forEach((chunk, idx) => {
        chunk.visible = idx >= eatenCount;
      });
      const remainScale = Math.max(0.45, 1 - progress * 0.42);
      rig.kerupukGroup.scale.setScalar(remainScale);
    };

    const poseEater = (
      rig: TugRobotRig,
      side: -1 | 1,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      chompBurst: number,
      isWinner: boolean
    ) => {
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';

      // Slight inward 3/4 stance facing audience + kerupuk right in front of face
      const targetYaw = -side * 0.16;
      rig.stageGroup.rotation.y = THREE.MathUtils.damp(rig.stageGroup.rotation.y, targetYaw, 8, dt);

      if (isFinished) {
        const bounce = isWinner ? Math.abs(Math.sin(t * 7)) * 0.16 : Math.sin(t * 3) * 0.02;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, bounce, 10, dt);
        if (isWinner) {
          rig.robotRoot.rotation.set(0, 0, Math.sin(t * 7) * 0.06);
          rig.torsoGroup.rotation.set(0, 0, 0);
          rig.headGroup.rotation.set(-0.08, 0, Math.sin(t * 4.5) * 0.06);
          rig.leftLeg.rotation.set(0, 0, 0);
          rig.rightLeg.rotation.set(0, 0, 0);
          // Raise both arms in celebration once finished!
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.18, 0.1, -0.35);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.18, -0.1, 0.35);
          rig.leftArm.elbow.rotation.set(-0.25, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.25, 0, 0);
        } else {
          // Losing robot sobbing & wiping tears near visor!
          const sob = -0.04 + Math.abs(Math.sin(t * 9.5)) * 0.03;
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, sob, 12, dt);
          rig.robotRoot.rotation.set(0.12, 0, Math.sin(t * 10) * 0.05);
          rig.torsoGroup.rotation.set(0.1, 0, 0);
          rig.headGroup.rotation.set(0.22 + Math.sin(t * 9.5) * 0.06, Math.sin(t * 6.5) * 0.1, Math.sin(t * 9.5) * 0.07);
          rig.leftLeg.rotation.set(0, 0, 0);
          rig.rightLeg.rotation.set(0, 0, 0);
          const rub = Math.sin(t * 11) * 0.14;
          rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.42, 0.35);
          rig.rightArm.shoulder.rotation.set(-1.55 - rub, -0.42, -0.35);
          rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
          rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);
        }
        return;
      }

      // Authentic Makan Kerupuk rule: HANDS CLASPED BEHIND THE BACK during play!
      if (isPlaying) {
        rig.leftArm.shoulder.rotation.set(0.46, -0.25, -0.28);
        rig.rightArm.shoulder.rotation.set(0.46, 0.25, 0.28);
        rig.leftArm.elbow.rotation.set(-0.85, 0, 0.55);
        rig.rightArm.elbow.rotation.set(-0.85, 0, -0.55);
      } else {
        const breath = Math.sin(t * 2.5 + side);
        rig.leftArm.shoulder.rotation.set(0.28, -0.15, -0.22);
        rig.rightArm.shoulder.rotation.set(0.28, 0.15, 0.22);
        rig.leftArm.elbow.rotation.set(-0.65 + breath * 0.06, 0, 0.35);
        rig.rightArm.elbow.rotation.set(-0.65 - breath * 0.06, 0, -0.35);
      }

      if (chompBurst > 0.05) {
        // Energetic jump & chomp upward into the hanging kerupuk!
        const jumpArc = Math.sin(chompBurst * Math.PI) * 0.28;
        const chompNod = Math.sin(t * 24) * 0.16 * chompBurst;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, jumpArc, 16, dt);
        rig.robotRoot.rotation.set(-0.08 * chompBurst, 0, 0);
        rig.torsoGroup.rotation.set(0.08 * chompBurst, 0, 0);
        rig.headGroup.rotation.set(-0.32 + chompNod, 0, Math.sin(t * 18) * 0.06);
        rig.leftLeg.rotation.set(-0.22 * chompBurst, 0, -0.08);
        rig.rightLeg.rotation.set(-0.22 * chompBurst, 0, 0.08);
      } else if (reaction === 'slip' && isPlaying) {
        // Missed bite — neck stretches comically as kerupuk swings away!
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, 0.03, 10, dt);
        rig.robotRoot.rotation.set(0.06, 0, Math.sin(t * 16) * 0.09);
        rig.headGroup.rotation.set(-0.28, Math.sin(t * 14) * 0.22, 0);
        rig.leftLeg.rotation.set(0, 0, 0);
        rig.rightLeg.rotation.set(0, 0, 0);
      } else {
        // Eager tiptoe bobbing eyeing the hanging kerupuk
        const bob = isPlaying ? Math.abs(Math.sin(t * 5.2 + side)) * 0.05 : Math.sin(t * 2.5 + side) * 0.015;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, bob, 10, dt);
        rig.robotRoot.rotation.set(0, 0, 0);
        rig.torsoGroup.rotation.set(0, Math.sin(t * 2.4 + side) * 0.04, 0);
        rig.headGroup.rotation.set(-0.22 + Math.sin(t * 4.5 + side) * 0.05, Math.sin(t * 2.0) * 0.08, 0);
        rig.leftLeg.rotation.set(0, 0, 0);
        rig.rightLeg.rotation.set(0, 0, 0);
      }

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy = chompBurst > 0.1 ? 1.3 + Math.sin(t * 18 + i) * 0.45 : 0.65 + Math.sin(t * 7 + i) * 0.2;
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

      if (bProg > prevBlueProg + 0.001 || bReact === 'cheer') {
        blueChompBurst = Math.max(blueChompBurst, 1.0);
        blueSwingVel += 2.6;
      } else if (bReact === 'slip') {
        blueSwingVel -= 1.8 * dt;
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redChompBurst = Math.max(redChompBurst, 1.0);
        redSwingVel -= 2.6;
      } else if (rReact === 'slip') {
        redSwingVel += 1.8 * dt;
      }
      if (curPhase === 'setup') {
        blueChompBurst = 0;
        redChompBurst = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;

      blueChompBurst = Math.max(0, blueChompBurst - dt * 1.35);
      redChompBurst = Math.max(0, redChompBurst - dt * 1.35);

      // Spring-pendulum kerupuk string physics
      const kSpring = 18;
      const damp = 3.2;
      blueSwingVel += (-kSpring * blueSwingAng - damp * blueSwingVel) * dt;
      blueSwingAng = THREE.MathUtils.clamp(blueSwingAng + blueSwingVel * dt, -0.55, 0.55);
      redSwingVel += (-kSpring * redSwingAng - damp * redSwingVel) * dt;
      redSwingAng = THREE.MathUtils.clamp(redSwingAng + redSwingVel * dt, -0.55, 0.55);

      leftKerupuk.pivot.rotation.z = blueSwingAng + Math.sin(t * 2.1) * 0.04;
      leftKerupuk.pivot.rotation.x = Math.sin(t * 1.7) * 0.05 + blueChompBurst * 0.22;
      rightKerupuk.pivot.rotation.z = redSwingAng + Math.sin(t * 2.3 + 1.2) * 0.04;
      rightKerupuk.pivot.rotation.x = Math.sin(t * 1.9 + 0.8) * 0.05 + redChompBurst * 0.22;

      updateKerupukBites(leftKerupuk, bProg);
      updateKerupukBites(rightKerupuk, rProg);

      poseEater(joe, -1, t, dt, curPhase, bReact, blueChompBurst, curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'));
      poseEater(jora, 1, t, dt, curPhase, rReact, redChompBurst, curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'));

      // Flying crispy kerupuk crumbs on chomp!
      const showCrumbs = blueChompBurst > 0.05 || redChompBurst > 0.05;
      crumbPoints.visible = showCrumbs;
      if (showCrumbs) {
        const attr = crumbGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < CRUMB_COUNT; i++) {
          const s = crumbSeeds[i * 3];
          const burst = s < 0 ? blueChompBurst : redChompBurst;
          if (burst <= 0.05) {
            crumbPos[i * 3] = 0;
            crumbPos[i * 3 + 1] = -99;
            crumbPos[i * 3 + 2] = 0;
          } else {
            const life = 1 - burst;
            const ang = crumbSeeds[i * 3 + 1] * Math.PI * 2;
            const spd = 0.28 + crumbSeeds[i * 3 + 2] * 0.45;
            crumbPos[i * 3] = s * ROBOT_X + Math.cos(ang) * spd * life;
            crumbPos[i * 3 + 1] = 1.44 + Math.sin(life * Math.PI) * 0.26 - life * life * 0.5;
            crumbPos[i * 3 + 2] = 0.34 + Math.sin(ang) * spd * life * 0.5;
          }
        }
        attr.needsUpdate = true;
      }

      // Visor refresh
      if (t >= nextBlinkJoe) {
        blinkJoe = 1;
        nextBlinkJoe = t + 2.4 + ((t * 1.3) % 2.0);
      } else {
        blinkJoe = Math.max(0, blinkJoe - dt * 9);
      }
      if (t >= nextBlinkJora) {
        blinkJora = 1;
        nextBlinkJora = t + 2.7 + ((t * 1.6) % 2.1);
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
            : blueChompBurst > 0.1
            ? 'happy'
            : bReact === 'slip'
            ? 'surprised'
            : 'smile';
        const joraExpr: VisorExpression =
          curPhase === 'finished'
            ? winSide === 'blue'
              ? 'crying'
              : 'happy'
            : redChompBurst > 0.1
            ? 'happy'
            : rReact === 'slip'
            ? 'surprised'
            : 'smile';

        joe.visorController.render(blueChompBurst > 0.1 ? 0.95 : 0.2, blinkJoe, t, joeExpr, 0, -0.35);
        jora.visorController.render(redChompBurst > 0.1 ? 0.95 : 0.2, blinkJora, t, joraExpr, 0, -0.35);
        joe.chestPlateController.render(blueChompBurst > 0.1 ? 'speaking' : 'idle', blueChompBurst > 0.1 ? 0.9 : 0.25, t);
        jora.chestPlateController.render(redChompBurst > 0.1 ? 'speaking' : 'idle', redChompBurst > 0.1 ? 0.9 : 0.25, t);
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
      resizeObserver.disconnect();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      leftKerupuk.dispose();
      rightKerupuk.dispose();
      postGeo.dispose();
      beamGeo.dispose();
      knotGeo.dispose();
      miniFlagGeo.dispose();
      bambooMat.dispose();
      bambooKnotMat.dispose();
      flagRedMat.dispose();
      flagWhiteMat.dispose();
      kerupukTex.dispose();
      kerupukMat.dispose();
      stringMat.dispose();
      crumbGeo.dispose();
      crumbMat.dispose();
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
        Arena 3D Makan Kerupuk JOE &amp; JORA (WebGL tidak tersedia)
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full relative" />;
};
