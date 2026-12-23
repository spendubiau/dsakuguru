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

interface GebukBantalStage3DProps {
  phase: TugMatchPhase;
  /** -100 (JOE dominating, JORA about to fall) to +100 (JORA dominating, JOE about to fall) */
  balancePosition: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

/**
 * Procedural sparkling pool water texture with bright caustic ripples.
 */
function createWaterRippleTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#0ea5e9');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#06b6d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft caustic wave bands
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
  ctx.lineWidth = 4;
  for (let y = 16; y < 256; y += 32) {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      const wy = y + Math.sin((x / 256) * Math.PI * 4 + y * 0.1) * 7;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Sparkling highlights
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 42; i++) {
    const sx = (i * 61) % 248;
    const sy = (i * 97) % 248;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 8, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.8);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Procedural striped Indonesian cotton bolster pillow texture.
 */
function createPillowTexture(maxAniso: number, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = stripeHex;
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 12, 128);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(0, 56, 256, 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Attaches a plump 3D striped bolster pillow (Bantal Gebuk) to a robot's striking wrist.
 */
function attachPillowToHand(
  wristGroup: THREE.Group,
  pillowMat: THREE.MeshStandardMaterial,
  tieMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): { pillowGroup: THREE.Group; dispose: () => void } {
  const pillowGroup = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Plump bolster body extending forward out from the robot's grip
  const bodyGeo = track(new THREE.CapsuleGeometry(0.18, 0.56, 10, 20));
  const body = new THREE.Mesh(bodyGeo, pillowMat);
  body.position.set(0, -0.34, 0.08);
  body.scale.set(1.12, 1, 0.82);
  body.castShadow = castShadow;
  pillowGroup.add(body);

  // Grip tie collar near hand
  const tie = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.024, 8, 18)), tieMat);
  tie.rotation.x = Math.PI * 0.5;
  tie.position.set(0, -0.06, 0.06);
  pillowGroup.add(tie);

  // Ruffled tip puff at far end of pillow
  const puff = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 12, 10)), pillowMat);
  puff.position.set(0, -0.74, 0.08);
  puff.scale.set(1.05, 0.65, 0.85);
  pillowGroup.add(puff);

  wristGroup.add(pillowGroup);

  return {
    pillowGroup,
    dispose: () => {
      wristGroup.remove(pillowGroup);
      for (const g of geos) g.dispose();
    },
  };
}

export const GebukBantalStage3D: React.FC<GebukBantalStage3DProps> = ({
  phase,
  balancePosition,
  blueReaction,
  redReaction,
  winnerSide = null,
  costumeMode = 'adat_buol',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<TugMatchPhase>(phase);
  const balanceRef = useRef<number>(balancePosition);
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
    balanceRef.current = balancePosition;
  }, [balancePosition]);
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

    const WATER_Y = -0.22;
    const BAMBOO_Y = 0.88;
    const SEAT_Y = BAMBOO_Y - 0.14;
    const JOE_SEAT_X = -0.78;
    const JORA_SEAT_X = 0.78;

    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 50);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.15, w / Math.max(1, h));
      camera.aspect = aspect;
      const camZ = aspect < 2.1 ? THREE.MathUtils.lerp(7.9, 6.25, (aspect - 1.15) / 0.95) : 6.15;
      camera.position.set(0, 1.85, camZ);
      camera.lookAt(0, 0.88, 0);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Warm sunlit lighting + cool water bounce fill
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x0284c7, 1.28);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff6e0, 2.35);
    sunKeyLight.position.set(2.8, 6.5, 5.2);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -4.2;
    sunKeyLight.shadow.camera.right = 4.2;
    sunKeyLight.shadow.camera.top = 3.6;
    sunKeyLight.shadow.camera.bottom = -1.6;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const blueRim = new THREE.DirectionalLight(0x38bdf8, 1.05);
    blueRim.position.set(-4.5, 3.0, -2.5);
    scene.add(blueRim);

    const pinkRim = new THREE.DirectionalLight(0xf472b6, 1.05);
    pinkRim.position.set(4.5, 3.0, -2.5);
    scene.add(pinkRim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // ==================== 3D WATER POOL & HORIZONTAL BAMBOO LOG ====================
    const arenaGroup = new THREE.Group();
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

    // Deep pool bed
    const poolBedMat = tMat(new THREE.MeshStandardMaterial({ color: 0x075985, roughness: 0.7 }));
    const poolBed = new THREE.Mesh(tGeo(new THREE.BoxGeometry(6.1, 0.14, 2.75)), poolBedMat);
    poolBed.position.set(0, WATER_Y - 0.36, 0.05);
    arenaGroup.add(poolBed);

    // Shimmering translucent blue water surface
    const waterTex = createWaterRippleTexture(maxAniso);
    const waterMat = tMat(
      new THREE.MeshStandardMaterial({
        map: waterTex,
        color: 0x38bdf8,
        roughness: 0.14,
        metalness: 0.15,
        transparent: true,
        opacity: 0.86,
      })
    );
    const waterSurface = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(6.05, 2.68)), waterMat);
    waterSurface.rotation.x = -Math.PI * 0.5;
    waterSurface.position.set(0, WATER_Y, 0.05);
    waterSurface.receiveShadow = !isSoftwareGl;
    arenaGroup.add(waterSurface);

    // Wooden pool rim planks surrounding the water
    const woodMat = tMat(new THREE.MeshStandardMaterial({ color: 0x9a5b2c, roughness: 0.78 }));
    const rimDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 }));
    const frontRim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(6.35, 0.24, 0.18)), woodMat);
    frontRim.position.set(0, WATER_Y + 0.02, 1.44);
    const backRim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(6.35, 0.24, 0.18)), woodMat);
    backRim.position.set(0, WATER_Y + 0.02, -1.34);
    const leftRim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, 0.24, 2.96)), woodMat);
    leftRim.position.set(-3.12, WATER_Y + 0.02, 0.05);
    const rightRim = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.18, 0.24, 2.96)), woodMat);
    rightRim.position.set(3.12, WATER_Y + 0.02, 0.05);
    arenaGroup.add(frontRim, backRim, leftRim, rightRim);

    // Sturdy horizontal Bamboo Beam (Batang Bambu) across the pool
    const bambooMat = tMat(new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.42, metalness: 0.05 }));
    const bambooNodeMat = tMat(new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.55 }));
    const bambooLog = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.13, 0.135, 5.1, 20)), bambooMat);
    bambooLog.rotation.z = Math.PI * 0.5;
    bambooLog.position.set(0, BAMBOO_Y, 0);
    bambooLog.castShadow = !isSoftwareGl;
    bambooLog.receiveShadow = !isSoftwareGl;
    arenaGroup.add(bambooLog);

    const nodeGeo = tGeo(new THREE.TorusGeometry(0.136, 0.016, 8, 20));
    for (let nx = -2.1; nx <= 2.15; nx += 0.6) {
      const node = new THREE.Mesh(nodeGeo, bambooNodeMat);
      node.rotation.y = Math.PI * 0.5;
      node.position.set(nx, BAMBOO_Y, 0);
      arenaGroup.add(node);
    }

    // Center red tape mark on bamboo
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 }));
    const whiteMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    const centerMark = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.138, 0.138, 0.12, 18)), redMat);
    centerMark.rotation.z = Math.PI * 0.5;
    centerMark.position.set(0, BAMBOO_Y, 0);
    arenaGroup.add(centerMark);

    // Left & Right wooden X-frame trestles supporting the bamboo beam above the water
    const legGeo = tGeo(new THREE.CylinderGeometry(0.065, 0.072, 1.78, 12));
    const flagGeo = tGeo(new THREE.PlaneGeometry(0.32, 0.2));
    for (const sx of [-2.38, 2.38]) {
      for (const tilt of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(legGeo, rimDarkMat);
        leg.position.set(sx, BAMBOO_Y - 0.45, tilt * 0.52);
        leg.rotation.x = tilt;
        leg.castShadow = !isSoftwareGl;
        arenaGroup.add(leg);
      }
      // Lashing rope collar where bamboo meets X-trestle
      const lash = new THREE.Mesh(tGeo(new THREE.TorusGeometry(0.16, 0.032, 8, 18)), woodMat);
      lash.rotation.y = Math.PI * 0.5;
      lash.position.set(sx, BAMBOO_Y, 0);
      arenaGroup.add(lash);

      // Festive 17-Agustusan mini red-white flag on each trestle
      const flagPole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 8)), whiteMat);
      flagPole.position.set(sx, BAMBOO_Y + 0.52, -0.35);
      arenaGroup.add(flagPole);
      const redFlag = new THREE.Mesh(flagGeo, redMat);
      redFlag.position.set(sx + (sx < 0 ? 0.17 : -0.17), BAMBOO_Y + 0.82, -0.35);
      arenaGroup.add(redFlag);
    }

    // Expanding Water Splash Foam Rings (invisible until loser hits water!)
    const splashRingMat = tMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    const splashRings: THREE.Mesh[] = [];
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(tGeo(new THREE.RingGeometry(0.22, 0.34, 28)), splashRingMat.clone());
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.set(0, WATER_Y + 0.02 + r * 0.004, 0.15);
      ring.visible = false;
      localMats.push(ring.material as THREE.Material);
      arenaGroup.add(ring);
      splashRings.push(ring);
    }

    scene.add(arenaGroup);

    // ==================== BUILD EXACT 3D JOE & JORA WITH BOLSTER PILLOWS ====================
    const sharedResources = createSharedRobotFactoryResources(maxAniso);
    const joe: TugRobotRig = buildExactTugRobotRig('joe', maxAniso, sharedResources, costumeModeRef.current);
    const jora: TugRobotRig = buildExactTugRobotRig('jora', maxAniso, sharedResources, costumeModeRef.current);

    const ROBOT_SCALE = 0.72;
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);

    // Hide flat floor contact disk since robots sit elevated on the bamboo beam above water
    joe.shadowPlaneMat.opacity = 0;
    jora.shadowPlaneMat.opacity = 0;

    const bluePillowTex = createPillowTexture(maxAniso, '#2563eb');
    const redPillowTex = createPillowTexture(maxAniso, '#e11d48');
    const bluePillowMat = tMat(new THREE.MeshStandardMaterial({ map: bluePillowTex, roughness: 0.78 }));
    const redPillowMat = tMat(new THREE.MeshStandardMaterial({ map: redPillowTex, roughness: 0.78 }));
    const tieGoldMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));

    const joePillow = attachPillowToHand(joe.rightArm.hand.wrist, bluePillowMat, tieGoldMat, !isSoftwareGl);
    const joraPillow = attachPillowToHand(jora.leftArm.hand.wrist, redPillowMat, tieGoldMat, !isSoftwareGl);

    joe.stageGroup.position.set(JOE_SEAT_X, SEAT_Y, 0);
    jora.stageGroup.position.set(JORA_SEAT_X, SEAT_Y, 0);
    scene.add(joe.stageGroup, jora.stageGroup);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== PILLOW FEATHER BURST PARTICLES ====================
    const FEATHER_COUNT = 24;
    const featherPos = new Float32Array(FEATHER_COUNT * 3);
    const featherSeeds = new Float32Array(FEATHER_COUNT * 3);
    for (let i = 0; i < FEATHER_COUNT; i++) {
      featherSeeds[i * 3] = ((i * 53) % 100) / 100 - 0.5;
      featherSeeds[i * 3 + 1] = ((i * 71) % 100) / 100;
      featherSeeds[i * 3 + 2] = ((i * 37) % 100) / 100 - 0.5;
    }
    const featherGeo = tGeo(new THREE.BufferGeometry());
    featherGeo.setAttribute('position', new THREE.BufferAttribute(featherPos, 3));
    const featherMat = tMat(
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.13,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const featherPoints = new THREE.Points(featherGeo, featherMat);
    featherPoints.visible = false;
    featherPoints.frustumCulled = false;
    scene.add(featherPoints);

    // ==================== WATER SPLASH FOUNTAIN PARTICLES (WHEN LOSER FALLS IN!) ====================
    const SPLASH_COUNT = 46;
    const splashPos = new Float32Array(SPLASH_COUNT * 3);
    const splashSeeds = new Float32Array(SPLASH_COUNT * 3);
    for (let i = 0; i < SPLASH_COUNT; i++) {
      const ang = (i / SPLASH_COUNT) * Math.PI * 2 + (i % 3) * 0.2;
      splashSeeds[i * 3] = Math.cos(ang);
      splashSeeds[i * 3 + 1] = 0.65 + ((i * 43) % 100) / 120;
      splashSeeds[i * 3 + 2] = Math.sin(ang);
    }
    const splashGeo = tGeo(new THREE.BufferGeometry());
    splashGeo.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
    const splashMat = tMat(
      new THREE.PointsMaterial({
        color: 0xe0f2fe,
        size: 0.16,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const splashPoints = new THREE.Points(splashGeo, splashMat);
    splashPoints.visible = false;
    splashPoints.frustumCulled = false;
    scene.add(splashPoints);

    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // non-fatal
      }
    }

    // ==================== ANIMATION STATE ====================
    let smoothBalance = 0;
    let joeSwingBurst = 0;
    let joraSwingBurst = 0;
    let featherTimer = 0;
    let prevBlueReact: TugReaction = 'pulling';
    let prevRedReact: TugReaction = 'pulling';
    let fallElapsed = 0;
    let prevPhase: TugMatchPhase = phaseRef.current;

    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 3.0;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseDuelist = (
      rig: TugRobotRig,
      side: -1 | 1, // -1 = JOE (left), +1 = JORA (right)
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      swingBurst: number,
      enemySwingBurst: number,
      dangerLean: number, // 0..1 how close to falling off
      isLoserFalling: boolean,
      isWinner: boolean
    ) => {
      const baseX = side < 0 ? JOE_SEAT_X : JORA_SEAT_X;
      // Face opponent across bamboo while angled slightly toward camera so 3D visor is clear
      const baseYaw = side < 0 ? Math.PI * 0.5 - 0.34 : -Math.PI * 0.5 + 0.34;
      const strikingArm = side < 0 ? rig.rightArm : rig.leftArm;
      const balanceArm = side < 0 ? rig.leftArm : rig.rightArm;

      if (isLoserFalling) {
        // DRAMATIC FALL & SPLASH INTO WATER POOL!
        const fallDuration = 0.52;
        const p = Math.min(1, fallElapsed / fallDuration);

        if (p < 1) {
          // Tumble sideways-back off the bamboo log into the water with gravity arc!
          const launchX = baseX + side * (0.28 + p * 0.42);
          const launchZ = p * 0.55;
          const arcY = SEAT_Y + Math.sin(p * Math.PI * 0.72) * 0.48 - p * p * 1.62;
          rig.stageGroup.position.set(launchX, arcY, launchZ);
          rig.stageGroup.rotation.y = baseYaw;
          rig.robotRoot.position.y = 0;
          // Somersault / sideways flip into the pool
          rig.robotRoot.rotation.set(p * 1.45, 0, -side * p * 2.1);
          rig.headGroup.rotation.set(-0.2, 0, Math.sin(t * 25) * 0.25);

          // Flailing arms & legs while falling!
          rig.leftArm.shoulder.rotation.set(-2.3 + Math.sin(t * 26) * 0.45, 0, -0.5);
          rig.rightArm.shoulder.rotation.set(-2.3 - Math.sin(t * 26) * 0.45, 0, 0.5);
          rig.leftLeg.rotation.set(-0.6 + Math.sin(t * 24) * 0.3, 0, 0.2);
          rig.rightLeg.rotation.set(-0.6 - Math.sin(t * 24) * 0.3, 0, -0.2);
        } else {
          // BOBBING IN THE WATER POOL! Head + visor + shoulders peeking above water waving arms!
          const bob = Math.sin(t * 4.2) * 0.06;
          const splashX = baseX + side * 0.7;
          rig.stageGroup.position.set(splashX, WATER_Y - 0.64 + bob, 0.55);
          rig.stageGroup.rotation.y = THREE.MathUtils.damp(rig.stageGroup.rotation.y, 0.1 * side, 6, dt);
          rig.robotRoot.position.y = 0;
          rig.robotRoot.rotation.set(
            THREE.MathUtils.damp(rig.robotRoot.rotation.x, 0.08, 6, dt),
            0,
            THREE.MathUtils.damp(rig.robotRoot.rotation.z, Math.sin(t * 3.5) * 0.12, 6, dt)
          );
          rig.headGroup.rotation.set(-0.08, 0, Math.sin(t * 5.5) * 0.14);

          // Treading water / splashing hands above surface!
          rig.leftArm.shoulder.rotation.set(-1.7 + Math.sin(t * 10) * 0.35, 0.2, -0.45);
          rig.rightArm.shoulder.rotation.set(-1.7 - Math.sin(t * 10) * 0.35, -0.2, 0.45);
          rig.leftArm.elbow.rotation.set(-0.45, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.45, 0, 0);
          rig.leftLeg.rotation.set(0.25, 0, 0.15);
          rig.rightLeg.rotation.set(-0.25, 0, -0.15);
        }
        return;
      }

      // Seated straddling the horizontal bamboo beam!
      const isFinished = curPhase === 'finished';
      const isPlaying = curPhase === 'playing';
      const sway = isPlaying ? Math.sin(t * 3.8 + side) * (0.04 + dangerLean * 0.14) : Math.sin(t * 2.2 + side) * 0.025;
      const hitRecoil = enemySwingBurst > 0.25 ? Math.sin(enemySwingBurst * Math.PI) * 0.34 : 0;
      const slipWobble = reaction === 'slip' && isPlaying ? Math.sin(t * 18) * 0.25 : 0;

      // Lean precariously sideways/back when opponent dominates!
      const leanBack = dangerLean * 0.34 + hitRecoil;
      const shiftX = baseX + side * (dangerLean * 0.16 + hitRecoil * 0.15);

      rig.stageGroup.position.set(
        THREE.MathUtils.damp(rig.stageGroup.position.x, shiftX, 8, dt),
        THREE.MathUtils.damp(rig.stageGroup.position.y, SEAT_Y, 10, dt),
        THREE.MathUtils.damp(rig.stageGroup.position.z, 0, 10, dt)
      );
      rig.stageGroup.rotation.y = THREE.MathUtils.damp(
        rig.stageGroup.rotation.y,
        isWinner ? 0.12 * -side : baseYaw,
        8,
        dt
      );

      // Straddling legs clamped around both sides of the bamboo beam
      rig.leftLeg.rotation.set(-0.32, 0.18, 0.38);
      rig.rightLeg.rotation.set(-0.32, -0.18, -0.38);

      if (isWinner && isFinished) {
        // Victorious bounce on top of the bamboo waving bolster pillow high!
        const cheerBounce = Math.abs(Math.sin(t * 7)) * 0.14;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, cheerBounce, 12, dt);
        rig.robotRoot.rotation.set(0, 0, Math.sin(t * 7) * 0.07);
        rig.headGroup.rotation.set(-0.06, 0, Math.sin(t * 5) * 0.08);

        strikingArm.shoulder.rotation.set(-2.65 + Math.sin(t * 10) * 0.22, 0, side < 0 ? 0.25 : -0.25);
        strikingArm.elbow.rotation.set(-0.22, 0, 0);
        balanceArm.shoulder.rotation.set(-2.35 - Math.sin(t * 10) * 0.2, 0, side < 0 ? -0.35 : 0.35);
        balanceArm.elbow.rotation.set(-0.25, 0, 0);
        return;
      }

      rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, 0, 10, dt);
      rig.robotRoot.rotation.set(
        THREE.MathUtils.damp(rig.robotRoot.rotation.x, -leanBack + (swingBurst > 0.1 ? 0.22 : 0), 12, dt),
        0,
        THREE.MathUtils.damp(rig.robotRoot.rotation.z, sway + slipWobble, 10, dt)
      );
      rig.headGroup.rotation.set(-0.05 + hitRecoil * 0.4, side < 0 ? -0.24 : 0.24, slipWobble * 0.5);

      // Striking arm holding the bolster pillow!
      if (swingBurst > 0.05) {
        // Dramatic wind-up and WHACK swing across center!
        const whackArc = Math.sin(swingBurst * Math.PI * 1.15);
        strikingArm.shoulder.rotation.set(
          -1.45 - whackArc * 0.75,
          side < 0 ? -0.45 * whackArc : 0.45 * whackArc,
          side < 0 ? 0.55 - whackArc * 0.95 : -0.55 + whackArc * 0.95
        );
        strikingArm.elbow.rotation.set(-0.35, 0, 0);
      } else {
        // Ready guard pose gripping bolster pillow high
        const readyBob = Math.sin(t * 4.5 + side) * 0.08;
        strikingArm.shoulder.rotation.set(-1.32 + readyBob, 0, side < 0 ? 0.36 : -0.36);
        strikingArm.elbow.rotation.set(-0.62, 0, 0);
      }

      // Free arm outstretched for balance on the slippery bamboo beam!
      const balWave = Math.sin(t * (dangerLean > 0.45 ? 14 : 4.5)) * (0.16 + dangerLean * 0.42);
      balanceArm.shoulder.rotation.set(-0.85 + balWave, 0, side < 0 ? -0.82 : 0.82);
      balanceArm.elbow.rotation.set(-0.35, 0, 0);

      for (const f of strikingArm.hand.fingers) {
        f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 1.05, 14, dt);
      }

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy = swingBurst > 0.1 ? 1.4 + Math.sin(t * 20 + i) * 0.4 : 0.65 + Math.sin(t * 7 + i) * 0.2;
        rig.eqBarMeshes[i].scale.y = THREE.MathUtils.clamp(energy, 0.35, 1.85);
      }
    };

    const tick = () => {
      if (isDisposed || isContextLost) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();
      const curPhase = phaseRef.current;
      const bReact = blueReactionRef.current;
      const rReact = redReactionRef.current;
      const winSide = winnerSideRef.current;

      // Gently scroll water ripples
      waterTex.offset.x = (t * 0.045) % 1;
      waterTex.offset.y = Math.sin(t * 0.6) * 0.03;

      if (curPhase === 'finished' && prevPhase !== 'finished') {
        fallElapsed = 0;
        // Winner lands one final knockout pillow swing!
        if (winSide === 'blue') {
          joeSwingBurst = 1.0;
          featherTimer = 0.8;
        } else if (winSide === 'red') {
          joraSwingBurst = 1.0;
          featherTimer = 0.8;
        }
      }
      if (curPhase !== 'finished') {
        fallElapsed = 0;
      } else if (winSide === 'blue' || winSide === 'red') {
        fallElapsed += dt;
      }
      prevPhase = curPhase;

      // Trigger pillow swings & feather bursts on cheer reaction
      if (bReact === 'cheer' && prevBlueReact !== 'cheer' && curPhase === 'playing') {
        joeSwingBurst = 1.0;
        featherTimer = 0.75;
      }
      if (rReact === 'cheer' && prevRedReact !== 'cheer' && curPhase === 'playing') {
        joraSwingBurst = 1.0;
        featherTimer = 0.75;
      }
      prevBlueReact = bReact;
      prevRedReact = rReact;

      joeSwingBurst = Math.max(0, joeSwingBurst - dt * 1.45);
      joraSwingBurst = Math.max(0, joraSwingBurst - dt * 1.45);
      featherTimer = Math.max(0, featherTimer - dt);

      const targetBal = THREE.MathUtils.clamp(balanceRef.current, -100, 100);
      smoothBalance = THREE.MathUtils.damp(smoothBalance, targetBal, 6, dt);

      // Negative balance = JOE leading -> JORA in danger; Positive = JORA leading -> JOE in danger
      const joraDanger = THREE.MathUtils.clamp(-smoothBalance / 90, 0, 1);
      const joeDanger = THREE.MathUtils.clamp(smoothBalance / 90, 0, 1);

      const joeFalls = curPhase === 'finished' && winSide === 'red';
      const joraFalls = curPhase === 'finished' && winSide === 'blue';

      poseDuelist(
        joe,
        -1,
        t,
        dt,
        curPhase,
        bReact,
        joeSwingBurst,
        joraSwingBurst,
        joeDanger,
        joeFalls,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw')
      );
      poseDuelist(
        jora,
        1,
        t,
        dt,
        curPhase,
        rReact,
        joraSwingBurst,
        joeSwingBurst,
        joraDanger,
        joraFalls,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw')
      );

      // Animate floating white pillow feathers on whack!
      featherPoints.visible = featherTimer > 0.02;
      if (featherPoints.visible) {
        const life = 1 - featherTimer / 0.8;
        const attr = featherGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < FEATHER_COUNT; i++) {
          const sx = featherSeeds[i * 3];
          const sy = featherSeeds[i * 3 + 1];
          const sz = featherSeeds[i * 3 + 2];
          featherPos[i * 3] = sx * (0.4 + life * 2.2);
          featherPos[i * 3 + 1] = BAMBOO_Y + 0.7 + sy * 0.85 - life * life * 0.7;
          featherPos[i * 3 + 2] = sz * (0.4 + life * 1.4);
        }
        featherMat.opacity = Math.max(0, 1 - life * 0.9);
        attr.needsUpdate = true;
      }

      // Animate dramatic WATER SPLASH FOUNTAIN + EXPANDING RINGS when loser hits the water!
      const splashImpactTime = 0.42;
      const hasSplashed = (joeFalls || joraFalls) && fallElapsed >= splashImpactTime;
      const splashCenterX = joeFalls ? JOE_SEAT_X - 0.7 : JORA_SEAT_X + 0.7;

      if (hasSplashed) {
        const sinceSplash = fallElapsed - splashImpactTime;

        // Water plume burst lasts ~1.25s + gentle continuous bob-splashes while treading water
        const burstLife = Math.min(1, sinceSplash / 1.15);
        splashPoints.visible = burstLife < 1;
        if (splashPoints.visible) {
          const attr = splashGeo.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < SPLASH_COUNT; i++) {
            const dx = splashSeeds[i * 3];
            const up = splashSeeds[i * 3 + 1];
            const dz = splashSeeds[i * 3 + 2];
            const spread = 0.25 + burstLife * 1.45;
            const height = Math.max(0, up * 2.4 * burstLife - 2.35 * burstLife * burstLife);
            splashPos[i * 3] = splashCenterX + dx * spread;
            splashPos[i * 3 + 1] = WATER_Y + 0.04 + height;
            splashPos[i * 3 + 2] = 0.55 + dz * spread * 0.75;
          }
          splashMat.opacity = Math.max(0, 1 - burstLife * 0.95);
          attr.needsUpdate = true;
        }

        // Continuous expanding white water rings around the fallen robot bobbing in the pool!
        splashRings.forEach((ring, idx) => {
          ring.visible = true;
          const ringCycle = (sinceSplash * 0.75 + idx * 0.33) % 1;
          const scale = 0.65 + ringCycle * 3.4;
          ring.position.set(splashCenterX, WATER_Y + 0.025 + idx * 0.003, 0.55);
          ring.scale.set(scale, scale, 1);
          const mat = ring.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - ringCycle) * 0.78;
        });
      } else {
        splashPoints.visible = false;
        splashRings.forEach((r) => {
          r.visible = false;
        });
      }

      // Visor blinking & lively expressions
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
        const joeExpr: VisorExpression = joeFalls
          ? fallElapsed >= 0.45
            ? 'crying'
            : 'surprised'
          : curPhase === 'finished'
          ? 'happy'
          : joeSwingBurst > 0.15
          ? 'happy'
          : bReact === 'slip' || joeDanger > 0.55
          ? 'surprised'
          : curPhase === 'playing'
          ? 'serious'
          : 'smile';

        const joraExpr: VisorExpression = joraFalls
          ? fallElapsed >= 0.45
            ? 'crying'
            : 'surprised'
          : curPhase === 'finished'
          ? 'happy'
          : joraSwingBurst > 0.15
          ? 'happy'
          : rReact === 'slip' || joraDanger > 0.55
          ? 'surprised'
          : curPhase === 'playing'
          ? 'serious'
          : 'smile';

        joe.visorController.render(joeSwingBurst > 0.1 || joeFalls ? 0.78 : 0.22, blinkJoe, t, joeExpr, 0.2, 0);
        jora.visorController.render(joraSwingBurst > 0.1 || joraFalls ? 0.78 : 0.22, blinkJora, t, joraExpr, -0.2, 0);
        joe.chestPlateController.render(joeSwingBurst > 0.1 ? 'speaking' : 'idle', joeSwingBurst > 0.1 ? 0.9 : 0.25, t);
        jora.chestPlateController.render(joraSwingBurst > 0.1 ? 'speaking' : 'idle', joraSwingBurst > 0.1 ? 0.9 : 0.25, t);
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

      joePillow.dispose();
      joraPillow.dispose();
      waterTex.dispose();
      bluePillowTex.dispose();
      redPillowTex.dispose();
      for (const g of localGeos) g.dispose();
      for (const m of localMats) m.dispose();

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
      <div className="w-full h-full flex items-center justify-center bg-sky-100 text-slate-800 text-xs font-bold">
        Arena 3D Gebuk Bantal JOE &amp; JORA (WebGL tidak tersedia)
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full relative" />;
};
