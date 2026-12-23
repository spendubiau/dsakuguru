import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import arenaBackdropUrl from '../assets/images/schoolyard_arena_smpn2biau_1797322782600.jpg';
import type { RobotCostumeMode } from './RobotStage3D';
import type { VisorExpression } from '../lib/robotTextures';
import {
  buildExactTugRobotRig,
  createSharedRobotFactoryResources,
  type TugRobotRig,
} from '../lib/robotModelFactory';

export type TugMatchPhase = 'setup' | 'playing' | 'paused' | 'finished';
export type TugReaction = 'pulling' | 'cheer' | 'slip';

interface TugOfWarStage3DProps {
  phase: TugMatchPhase;
  /** -92 (Tim Biru / JOE leading left) .. 0 (center) .. +92 (Tim Merah / JORA leading right) */
  ropePosition: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

// Pre-allocated scratch math helpers (zero per-frame GC allocations)
const _vJoeLeft = new THREE.Vector3();
const _vJoeRight = new THREE.Vector3();
const _vJoraLeft = new THREE.Vector3();
const _vJoraRight = new THREE.Vector3();
const _vJoeBack = new THREE.Vector3();
const _vJoeFront = new THREE.Vector3();
const _vJoraFront = new THREE.Vector3();
const _vJoraBack = new THREE.Vector3();
const _vTailLeft = new THREE.Vector3();
const _vTailRight = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vDir = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();

/**
 * Generates a procedural 3D braided hemp tug-of-war rope CanvasTexture (SRGBColorSpace).
 */
function createBraidedRopeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c89252';
  ctx.fillRect(0, 0, 256, 256);

  // Diagonal woven hemp strands
  for (let i = -256; i < 512; i += 24) {
    ctx.fillStyle = '#e5b878';
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 12, 0);
    ctx.lineTo(i + 140, 256);
    ctx.lineTo(i + 128, 256);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8b572a';
    ctx.beginPath();
    ctx.moveTo(i + 12, 0);
    ctx.lineTo(i + 18, 0);
    ctx.lineTo(i + 146, 256);
    ctx.lineTo(i + 140, 256);
    ctx.closePath();
    ctx.fill();
  }

  // Fine fibrous grain lines
  ctx.strokeStyle = 'rgba(72, 40, 14, 0.25)';
  ctx.lineWidth = 1.5;
  for (let y = 0; y < 256; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + 6);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 10);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Positions and orients a unit-height (length=1 along Y) cylinder mesh between point A and point B.
 */
function alignCylinderBetween(
  mesh: THREE.Mesh,
  a: THREE.Vector3,
  b: THREE.Vector3,
  radiusScale = 1
): void {
  _vDir.subVectors(b, a);
  const len = _vDir.length();
  if (len < 0.0001) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  _vDir.divideScalar(len);
  _quat.setFromUnitVectors(_vUp, _vDir);
  mesh.quaternion.copy(_quat);
  mesh.scale.set(radiusScale, len, radiusScale);
}

export const TugOfWarStage3D: React.FC<TugOfWarStage3DProps> = ({
  phase,
  ropePosition,
  blueReaction,
  redReaction,
  winnerSide = null,
  costumeMode = 'adat_buol',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<TugMatchPhase>(phase);
  const ropePosRef = useRef<number>(ropePosition);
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
    ropePosRef.current = ropePosition;
  }, [ropePosition]);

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

    // Detect software WebGL cleanly without touching user agent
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
    const initH = Math.max(180, container.clientHeight || 280);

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

    // Load sunny Indonesian schoolyard image directly into scene.background with exact cover UV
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

    // Studio Environment Map (RoomEnvironment) so metallic gold & glossy robot shells shine vividly
    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      envRT = null;
    }

    // Camera framed cleanly on the sunny schoolyard court
    const camera = new THREE.PerspectiveCamera(30, initW / initH, 0.1, 40);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.2, w / Math.max(1, h));
      camera.aspect = aspect;
      // Pull back slightly on narrower mobile widths so both JOE & JORA stay fully in view
      const targetZ = aspect < 2.1 ? THREE.MathUtils.lerp(7.2, 5.8, (aspect - 1.2) / 0.9) : 5.75;
      camera.position.set(0, 1.32, targetZ);
      camera.lookAt(0, 0.94, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Warm sunny Indonesian schoolyard 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xc2783e, 1.18);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff6e0, 2.35);
    sunKeyLight.position.set(2.8, 5.8, 4.6);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.near = 0.5;
    sunKeyLight.shadow.camera.far = 16;
    sunKeyLight.shadow.camera.left = -3.8;
    sunKeyLight.shadow.camera.right = 3.8;
    sunKeyLight.shadow.camera.top = 3.2;
    sunKeyLight.shadow.camera.bottom = -1.2;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const blueRimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    blueRimLight.position.set(-4.2, 2.8, -2.5);
    scene.add(blueRimLight);

    const pinkRimLight = new THREE.DirectionalLight(0xf472b6, 1.1);
    pinkRimLight.position.set(4.2, 2.8, -2.5);
    scene.add(pinkRimLight);

    // Invisible shadow-receiving ground plane aligned with the orange dirt court
    const GROUND_Y = -0.14;
    const groundShadowMat = new THREE.ShadowMaterial({ opacity: 0.24 });
    const groundShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 6),
      groundShadowMat
    );
    groundShadowPlane.rotation.x = -Math.PI * 0.5;
    groundShadowPlane.position.set(0, GROUND_Y, 0);
    groundShadowPlane.receiveShadow = !isSoftwareGl;
    scene.add(groundShadowPlane);

    // ==================== BUILD EXACT 3D JOE & JORA MODELS ====================
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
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

    const ROBOT_SCALE = 0.9;
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);
    joe.stageGroup.position.set(-1.52, GROUND_Y, 0);
    jora.stageGroup.position.set(1.52, GROUND_Y, 0);
    scene.add(joe.stageGroup);
    scene.add(jora.stageGroup);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== 3D BRAIDED TUG-OF-WAR ROPE + RED CENTER RIBBON ====================
    const ropeTex = createBraidedRopeTexture(maxAniso);
    const ropeMat = new THREE.MeshStandardMaterial({
      map: ropeTex,
      roughness: 0.84,
      metalness: 0.04,
    });
    const ropeUnitGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 14, 1);

    const ropeLeftTail = new THREE.Mesh(ropeUnitGeo, ropeMat);
    const ropeJoeSpan = new THREE.Mesh(ropeUnitGeo, ropeMat);
    const ropeCenterSpan = new THREE.Mesh(ropeUnitGeo, ropeMat);
    const ropeJoraSpan = new THREE.Mesh(ropeUnitGeo, ropeMat);
    const ropeRightTail = new THREE.Mesh(ropeUnitGeo, ropeMat);
    const ropeMeshes = [
      ropeLeftTail,
      ropeJoeSpan,
      ropeCenterSpan,
      ropeJoraSpan,
      ropeRightTail,
    ];
    for (const rm of ropeMeshes) {
      rm.castShadow = !isSoftwareGl;
      scene.add(rm);
    }

    // Frayed end knots at both ends of the rope
    const knotGeo = new THREE.SphereGeometry(0.056, 14, 12);
    const knotMat = new THREE.MeshStandardMaterial({
      color: 0xa46d34,
      roughness: 0.88,
      metalness: 0.03,
    });
    const leftEndKnot = new THREE.Mesh(knotGeo, knotMat);
    const rightEndKnot = new THREE.Mesh(knotGeo, knotMat);
    scene.add(leftEndKnot, rightEndKnot);

    // 3D Crimson Red Center Ribbon Flag tied at the exact midpoint of the rope
    const ribbonGroup = new THREE.Group();
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      emissive: 0x881337,
      emissiveIntensity: 0.22,
      roughness: 0.48,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    const ribbonBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.048, 0.018, 10, 20),
      ribbonMat
    );
    ribbonBand.rotation.y = Math.PI * 0.5;
    ribbonGroup.add(ribbonBand);

    const ribbonTailGeo = new THREE.BoxGeometry(0.052, 0.22, 0.012);
    const ribbonTailA = new THREE.Mesh(ribbonTailGeo, ribbonMat);
    ribbonTailA.position.set(-0.028, -0.12, 0.016);
    ribbonTailA.rotation.z = -0.18;
    ribbonGroup.add(ribbonTailA);

    const ribbonTailB = new THREE.Mesh(ribbonTailGeo, ribbonMat);
    ribbonTailB.position.set(0.028, -0.13, -0.014);
    ribbonTailB.rotation.z = 0.22;
    ribbonGroup.add(ribbonTailB);
    scene.add(ribbonGroup);

    // ==================== 3D GROUND DUST PARTICLES UNDER BRACED BOOTS ====================
    const DUST_COUNT = 26;
    const dustPositions = new Float32Array(DUST_COUNT * 3);
    const dustSeeds = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustSeeds[i * 3] = i < DUST_COUNT / 2 ? -1 : 1; // left (JOE) or right (JORA)
      dustSeeds[i * 3 + 1] = ((i * 37) % 100) / 100; // phase
      dustSeeds[i * 3 + 2] = (((i * 71) % 100) / 100 - 0.5) * 0.55; // z spread
      dustPositions[i * 3] = 0;
      dustPositions[i * 3 + 1] = GROUND_Y + 0.05;
      dustPositions[i * 3 + 2] = 0;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.09,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      sizeAttenuation: true,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    dustPoints.frustumCulled = false;
    scene.add(dustPoints);

    // Pre-warm shaders on hardware GPUs
    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // non-fatal
      }
    }

    // ==================== ANIMATION STATE ====================
    let smoothRopeShift = 0;
    let smoothJoeLean = 0;
    let smoothJoraLean = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.1;
    let nextBlinkJora = 3.4;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseTugRobot = (
      rig: TugRobotRig,
      side: -1 | 1, // -1 = JOE (left pulling left), +1 = JORA (right pulling right)
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      isWinner: boolean,
      isLoser: boolean,
      ropeShiftX: number
    ) => {
      const isBuol = costumeModeRef.current === 'adat_buol';
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';
      const legStrideMult = isBuol ? (rig.id === 'jora' ? 0.42 : 0.65) : 1.0;

      // Horizontal ground position following the rope cleanly
      const baseSpan = 1.46;
      const targetX = side * baseSpan + ropeShiftX;
      rig.stageGroup.position.x = targetX;

      // Face inward toward the rope while angled ~25° toward the audience so visor & chest stay visible!
      const tugYaw = -side * Math.PI * 0.34;
      const idleYaw = -side * Math.PI * 0.18;
      const finishYaw = -side * Math.PI * 0.08;
      const targetYaw = isFinished ? finishYaw : isPlaying ? tugYaw : idleYaw;
      rig.stageGroup.rotation.y = THREE.MathUtils.damp(
        rig.stageGroup.rotation.y,
        targetYaw,
        6,
        dt
      );

      // Rhythmic heave cycle during gameplay
      const phaseOffset = side < 0 ? 0 : 1.45;
      const heaveWave = Math.sin(t * 5.2 + phaseOffset);
      const heaveSharp = Math.max(0, heaveWave);

      if (isFinished) {
        if (isLoser) {
          // Losing robot sobbing & wiping tears near visor!
          const sobBounce = -0.05 + Math.abs(Math.sin(t * 9.5)) * 0.032;
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, sobBounce, 12, dt);
          rig.robotRoot.rotation.x = THREE.MathUtils.damp(rig.robotRoot.rotation.x, 0.12, 8, dt);
          rig.robotRoot.rotation.z = THREE.MathUtils.damp(
            rig.robotRoot.rotation.z,
            Math.sin(t * 10) * 0.05,
            10,
            dt
          );
          rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, 0.12, 8, dt);
          rig.torsoGroup.rotation.y = THREE.MathUtils.damp(rig.torsoGroup.rotation.y, 0, 8, dt);
          rig.headGroup.rotation.set(
            0.22 + Math.sin(t * 9.5) * 0.06,
            Math.sin(t * 6.5) * 0.1,
            Math.sin(t * 9.5) * 0.07
          );
          rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
          rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);

          // Both hands raised near cheeks/eyes rubbing away tears!
          const rub = Math.sin(t * 11) * 0.14;
          rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.42, 0.35);
          rig.rightArm.shoulder.rotation.set(-1.55 - rub, -0.42, -0.35);
          rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
          rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);

          for (const f of [...rig.leftArm.hand.fingers, ...rig.rightArm.hand.fingers]) {
            f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 0.55, 10, dt);
          }
          rig.shadowPlaneMat.opacity = 0.54;
          return;
        }

        // Victory celebration jump or sporty draw cheer
        const bounce = isWinner ? Math.abs(Math.sin(t * 6.8)) * 0.24 : Math.sin(t * 3.0) * 0.025;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, bounce, 12, dt);
        rig.robotRoot.rotation.x = THREE.MathUtils.damp(rig.robotRoot.rotation.x, 0, 8, dt);
        rig.robotRoot.rotation.z = THREE.MathUtils.damp(
          rig.robotRoot.rotation.z,
          isWinner ? Math.sin(t * 6.8) * 0.08 : 0,
          8,
          dt
        );
        rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, 0, 8, dt);
        rig.torsoGroup.rotation.y = THREE.MathUtils.damp(
          rig.torsoGroup.rotation.y,
          Math.sin(t * 3.2) * 0.08,
          8,
          dt
        );
        rig.headGroup.rotation.set(
          Math.sin(t * 4.5) * 0.06,
          Math.sin(t * 2.4) * 0.12,
          Math.sin(t * 3.5) * 0.06
        );

        rig.leftLeg.rotation.x = THREE.MathUtils.damp(
          rig.leftLeg.rotation.x,
          isWinner ? -bounce * 1.1 * legStrideMult : 0,
          10,
          dt
        );
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(
          rig.rightLeg.rotation.x,
          isWinner ? bounce * 0.9 * legStrideMult : 0,
          10,
          dt
        );

        if (isWinner) {
          // Both arms raised high cheering!
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.18, 0.1, -0.32);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.18, -0.1, 0.32);
          rig.leftArm.elbow.rotation.set(-0.25, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.25, 0, 0);
        } else {
          rig.leftArm.shoulder.rotation.set(-0.55, 0.35, 0.25);
          rig.rightArm.shoulder.rotation.set(-1.35 + Math.sin(t * 7) * 0.25, -0.2, 0.35);
          rig.leftArm.elbow.rotation.set(-0.9, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.6, 0, 0);
        }

        // Open fingers on celebration
        for (const f of [...rig.leftArm.hand.fingers, ...rig.rightArm.hand.fingers]) {
          f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 0.15, 10, dt);
        }
        rig.shadowPlaneMat.opacity = THREE.MathUtils.clamp(0.54 - bounce * 0.7, 0.24, 0.54);
        return;
      }

      // Compute target backward tug lean (-X pitch in local space leans backward since robot faces +Z toward center!)
      let targetBackLean = -0.14;
      let targetCrouchY = -0.02;
      if (isPlaying) {
        if (reaction === 'cheer') {
          // Strong backward heave surge!
          targetBackLean = -0.38 - Math.sin(t * 14) * 0.05;
          targetCrouchY = -0.055;
        } else if (reaction === 'slip') {
          // Brief stumble forward toward center line
          targetBackLean = 0.2;
          targetCrouchY = -0.015;
        } else {
          targetBackLean = -0.22 - heaveSharp * 0.14;
          targetCrouchY = -0.03 - heaveSharp * 0.025;
        }
      } else {
        // Ready idle stance gently breathing
        targetBackLean = -0.06 + Math.sin(t * 2.2 + phaseOffset) * 0.025;
        targetCrouchY = Math.sin(t * 2.2 + phaseOffset) * 0.012;
      }

      if (side < 0) {
        smoothJoeLean = THREE.MathUtils.damp(smoothJoeLean, targetBackLean, 9, dt);
      } else {
        smoothJoraLean = THREE.MathUtils.damp(smoothJoraLean, targetBackLean, 9, dt);
      }
      const curLean = side < 0 ? smoothJoeLean : smoothJoraLean;

      // Apply full-body athletic tug-of-war lean & grounded crouch
      rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, targetCrouchY, 10, dt);
      rig.robotRoot.rotation.x = curLean;
      rig.robotRoot.rotation.z = isPlaying ? Math.sin(t * 5.2 + phaseOffset) * 0.045 : 0;

      // Torso twist slightly so both arms align along the rope cleanly
      rig.torsoGroup.rotation.x = curLean * 0.35;
      rig.torsoGroup.rotation.y = side * 0.22 + (isPlaying ? heaveWave * 0.06 : 0);

      // Head keeps eyes focused forward/slightly toward the opponent and class
      rig.headGroup.rotation.x = -curLean * 0.55 + (reaction === 'slip' ? 0.16 : -0.04);
      rig.headGroup.rotation.y =
        -side * 0.18 + Math.sin(t * 1.8 + phaseOffset) * 0.06;
      rig.headGroup.rotation.z = isPlaying ? -side * heaveSharp * 0.05 : 0;

      // Braced tug-of-war legs (front leg braced forward against dirt, back leg anchored behind)
      const legBrace = isPlaying ? 0.42 + heaveSharp * 0.12 : 0.18;
      const frontLegAngle = -legBrace * legStrideMult;
      const backLegAngle = legBrace * 0.85 * legStrideMult;
      if (side < 0) {
        // JOE: right leg braced forward, left leg planted back
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, frontLegAngle, 9, dt);
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, backLegAngle, 9, dt);
      } else {
        // JORA: left leg braced forward, right leg planted back
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, frontLegAngle, 9, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, backLegAngle, 9, dt);
      }

      // Arms reaching forward (+Z) gripping the 3D rope with staggered front/back hands
      const armPump = isPlaying ? heaveSharp * 0.16 : 0;
      const cheerPull = reaction === 'cheer' ? 0.22 : reaction === 'slip' ? -0.25 : 0;

      // Front hand reaches closer to center, back hand grips closer to torso
      const frontShoulderX = -1.16 + armPump * 0.45 + cheerPull * 0.4;
      const backShoulderX = -0.82 + armPump * 0.75 + cheerPull * 0.5;
      const frontElbowX = -0.38 - armPump * 0.55 - cheerPull * 0.5;
      const backElbowX = -0.78 - armPump * 0.65 - cheerPull * 0.5;

      if (side < 0) {
        // JOE (left): right hand closer to center, left hand slightly behind
        rig.rightArm.shoulder.rotation.set(frontShoulderX, -0.32, -0.24);
        rig.rightArm.elbow.rotation.set(frontElbowX, 0.15, 0.12);
        rig.leftArm.shoulder.rotation.set(backShoulderX, 0.36, 0.2);
        rig.leftArm.elbow.rotation.set(backElbowX, -0.18, -0.14);
      } else {
        // JORA (right): left hand closer to center, right hand slightly behind
        rig.leftArm.shoulder.rotation.set(frontShoulderX, 0.32, 0.24);
        rig.leftArm.elbow.rotation.set(frontElbowX, -0.15, -0.12);
        rig.rightArm.shoulder.rotation.set(backShoulderX, -0.36, -0.2);
        rig.rightArm.elbow.rotation.set(backElbowX, 0.18, 0.14);
      }

      // Curl all 5 fingers firmly around the braided rope
      for (const f of [...rig.leftArm.hand.fingers, ...rig.rightArm.hand.fingers]) {
        f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 0.85, 12, dt);
      }

      // Antennas bounce dynamically with tug inertia
      rig.antennaPivots.forEach((ant, idx) => {
        const s = idx === 0 ? -1 : 1;
        ant.rotation.z = -s * 0.28 + Math.sin(t * 7.5 + phaseOffset + idx) * (isPlaying ? 0.12 : 0.04);
      });

      // Chin LED equalizer bars pulse excitedly during tug surges
      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const bar = rig.eqBarMeshes[i];
        const energy =
          reaction === 'cheer'
            ? 1.15 + Math.sin(t * 18 + i) * 0.5
            : isPlaying
            ? 0.65 + heaveSharp * 0.45 + Math.sin(t * 9 + i) * 0.18
            : 0.45 + Math.sin(t * 3 + i) * 0.1;
        bar.scale.y = THREE.MathUtils.clamp(energy, 0.35, 1.85);
      }

      // Shadow stays firmly grounded
      rig.shadowPlaneMat.opacity = 0.54;
    };

    const tick = () => {
      if (isDisposed || isContextLost) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const curPhase = phaseRef.current;
      const bReact = blueReactionRef.current;
      const rReact = redReactionRef.current;
      const winSide = winnerSideRef.current;

      // Smoothly damp rope pull shift (-92..+92 -> world X -0.82..+0.82)
      const targetShiftX = THREE.MathUtils.clamp(ropePosRef.current / 92, -1, 1) * 0.78;
      smoothRopeShift = THREE.MathUtils.damp(smoothRopeShift, targetShiftX, 6.5, dt);

      // Pose JOE (left, Tim Biru) and JORA (right, Tim Merah)
      poseTugRobot(
        joe,
        -1,
        t,
        dt,
        curPhase,
        bReact,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'),
        curPhase === 'finished' && winSide === 'red',
        smoothRopeShift
      );
      poseTugRobot(
        jora,
        1,
        t,
        dt,
        curPhase,
        rReact,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'),
        curPhase === 'finished' && winSide === 'blue',
        smoothRopeShift
      );

      // Update world matrices so we can lock the 3D rope EXACTLY through JOE & JORA's hands!
      joe.stageGroup.updateMatrixWorld(true);
      jora.stageGroup.updateMatrixWorld(true);

      const showRope = curPhase !== 'finished';
      for (const rm of ropeMeshes) rm.visible = showRope;
      leftEndKnot.visible = showRope;
      rightEndKnot.visible = showRope;
      ribbonGroup.visible = showRope;

      if (showRope) {
        joe.leftArm.hand.gripAnchor.getWorldPosition(_vJoeLeft);
        joe.rightArm.hand.gripAnchor.getWorldPosition(_vJoeRight);
        jora.leftArm.hand.gripAnchor.getWorldPosition(_vJoraLeft);
        jora.rightArm.hand.gripAnchor.getWorldPosition(_vJoraRight);

        // Order JOE's hands left-to-right (back -> front) and JORA's hands left-to-right (front -> back)
        if (_vJoeLeft.x <= _vJoeRight.x) {
          _vJoeBack.copy(_vJoeLeft);
          _vJoeFront.copy(_vJoeRight);
        } else {
          _vJoeBack.copy(_vJoeRight);
          _vJoeFront.copy(_vJoeLeft);
        }

        if (_vJoraLeft.x <= _vJoraRight.x) {
          _vJoraFront.copy(_vJoraLeft);
          _vJoraBack.copy(_vJoraRight);
        } else {
          _vJoraFront.copy(_vJoraRight);
          _vJoraBack.copy(_vJoraLeft);
        }

        // Subtle high-frequency rope tension quiver when actively pulling
        const tensionJitter = curPhase === 'playing' ? Math.sin(t * 28) * 0.008 : 0;
        _vJoeFront.y += tensionJitter;
        _vJoraFront.y -= tensionJitter;

        // Rope slack tails extending slightly behind each robot
        _vTailLeft.set(_vJoeBack.x - 0.56, _vJoeBack.y - 0.14, _vJoeBack.z - 0.06);
        _vTailRight.set(_vJoraBack.x + 0.56, _vJoraBack.y - 0.14, _vJoraBack.z - 0.06);

        alignCylinderBetween(ropeLeftTail, _vTailLeft, _vJoeBack);
        alignCylinderBetween(ropeJoeSpan, _vJoeBack, _vJoeFront);
        alignCylinderBetween(ropeCenterSpan, _vJoeFront, _vJoraFront);
        alignCylinderBetween(ropeJoraSpan, _vJoraFront, _vJoraBack);
        alignCylinderBetween(ropeRightTail, _vJoraBack, _vTailRight);

        leftEndKnot.position.copy(_vTailLeft);
        rightEndKnot.position.copy(_vTailRight);

        // Center crimson ribbon sits dead-center on the taut middle span & flutters dynamically
        _vMid.addVectors(_vJoeFront, _vJoraFront).multiplyScalar(0.5);
        ribbonGroup.position.copy(_vMid);
        ribbonTailA.rotation.z = -0.18 + Math.sin(t * 8.5) * 0.16;
        ribbonTailB.rotation.z = 0.22 + Math.cos(t * 9.2) * 0.18;
      }

      // Update 3D ground dust puffs under boots when actively pulling
      const dustPosAttr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
      const dustActive = curPhase === 'playing';
      dustPoints.visible = dustActive;
      if (dustActive) {
        for (let i = 0; i < DUST_COUNT; i++) {
          const side = dustSeeds[i * 3];
          const phaseSeed = dustSeeds[i * 3 + 1];
          const zOff = dustSeeds[i * 3 + 2];
          const life = (t * 1.35 + phaseSeed) % 1;
          const originX = (side < 0 ? joe.stageGroup.position.x : jora.stageGroup.position.x) - side * 0.12;
          dustPositions[i * 3] = originX + side * life * 0.42;
          dustPositions[i * 3 + 1] = GROUND_Y + 0.03 + Math.sin(life * Math.PI) * 0.24;
          dustPositions[i * 3 + 2] = zOff + Math.sin(t * 4 + i) * 0.08;
        }
        dustPosAttr.needsUpdate = true;
        dustMat.opacity = 0.48;
      }

      // Natural blinking & expressive OLED Visor / Chest Nameplate refresh (~15Hz)
      if (t >= nextBlinkJoe) {
        blinkJoe = 1;
        nextBlinkJoe = t + 2.6 + (t * 1.37 % 2.2);
      } else {
        blinkJoe = Math.max(0, blinkJoe - dt * 9);
      }
      if (t >= nextBlinkJora) {
        blinkJora = 1;
        nextBlinkJora = t + 2.9 + (t * 1.91 % 2.4);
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
          bReact === 'cheer' ? 0.65 : curPhase === 'playing' ? 0.28 : 0.08,
          blinkJoe,
          t,
          joeExpr,
          0.22,
          0
        );
        jora.visorController.render(
          rReact === 'cheer' ? 0.65 : curPhase === 'playing' ? 0.28 : 0.08,
          blinkJora,
          t,
          joraExpr,
          -0.22,
          0
        );

        joe.chestPlateController.render(
          bReact === 'cheer' || (curPhase === 'finished' && winSide === 'blue') ? 'speaking' : 'idle',
          bReact === 'cheer' ? 0.8 : 0.2,
          t
        );
        jora.chestPlateController.render(
          rReact === 'cheer' || (curPhase === 'finished' && winSide === 'red') ? 'speaking' : 'idle',
          rReact === 'cheer' ? 0.8 : 0.2,
          t
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        // Software WebGL safe pacing via fenceSync (never raw setTimeout after render)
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

    // Responsive ResizeObserver for both inline & fullscreen projector toggles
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
      ropeUnitGeo.dispose();
      ropeMat.dispose();
      ropeTex.dispose();
      knotGeo.dispose();
      knotMat.dispose();
      ribbonBand.geometry.dispose();
      ribbonTailGeo.dispose();
      ribbonMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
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
          alt="Lapangan Sekolah Tarik Tambang JOE vs JORA"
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
      aria-label="Arena 3D Tarik Tambang Robot JOE dan JORA"
    />
  );
};
