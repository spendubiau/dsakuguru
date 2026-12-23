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

interface BalapBakiakStage3DProps {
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
 * Procedural teak woodgrain texture decorated with golden Pancasila stars & Nusantara border.
 */
function createBakiakWoodTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#78350f');
  grad.addColorStop(0.28, '#b45309');
  grad.addColorStop(0.5, '#d97706');
  grad.addColorStop(0.75, '#b45309');
  grad.addColorStop(1, '#78350f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle woodgrain lines
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.25)';
  ctx.lineWidth = 3;
  for (let x = 16; x < 256; x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 8, 170, x - 8, 340, x, 512);
    ctx.stroke();
  }

  // Painted Nusantara side trim stripes
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 512);
  ctx.fillRect(238, 0, 18, 512);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(18, 0, 6, 512);
  ctx.fillRect(232, 0, 6, 512);

  // Painted golden stars along the wooden plank
  const drawStar = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.45;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawStar(128, 92, 28);
  drawStar(128, 256, 30);
  drawStar(128, 420, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createFinishBannerTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 64, 512, 64);

  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(76, 24, 360, 80);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 5;
  ctx.strokeRect(76, 24, 360, 80);
  ctx.fillStyle = '#fde047';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH BAKIAK', 256, 65);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createBakiakTrackTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#9a3412');
  grad.addColorStop(0.5, '#c2410c');
  grad.addColorStop(1, '#9a3412');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle clay track grain
  for (let i = 0; i < 420; i++) {
    const x = (i * 97) % 512;
    const y = (i * 61) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(254,243,199,0.09)' : 'rgba(67,20,7,0.12)';
    ctx.fillRect(x, y, 5, 3);
  }

  // Crisp chalk lane lines
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 12, 512, 7);
  ctx.fillRect(0, 237, 512, 7);
  ctx.fillRect(0, 125, 512, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface BakiakPairRig {
  leftPlank: THREE.Group;
  rightPlank: THREE.Group;
  dispose: () => void;
}

/**
 * Builds composite twin Indonesian wooden bakiak / terompah panjang planks
 * with curved upturned ski tips, heel cleats, and dual arched rubberized foot straps.
 */
function buildBakiakPair(
  woodMat: THREE.MeshStandardMaterial,
  strapMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): BakiakPairRig {
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const plankGeo = track(new THREE.BoxGeometry(0.22, 0.065, 1.32));
  const skiTipGeo = track(new THREE.BoxGeometry(0.22, 0.06, 0.24));
  const cleatGeo = track(new THREE.BoxGeometry(0.21, 0.045, 0.14));
  const strapGeo = track(new THREE.TorusGeometry(0.11, 0.028, 10, 18, Math.PI));
  const rivetGeo = track(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 8));

  const createSinglePlank = (): THREE.Group => {
    const g = new THREE.Group();

    // Main long wooden sole
    const board = new THREE.Mesh(plankGeo, woodMat);
    board.position.set(0, 0.055, 0.04);
    board.castShadow = castShadow;
    board.receiveShadow = castShadow;
    g.add(board);

    // Upturned front wooden tip (classic terompah panjang silhouette)
    const tip = new THREE.Mesh(skiTipGeo, woodMat);
    tip.position.set(0, 0.10, 0.76);
    tip.rotation.x = -0.45;
    tip.castShadow = castShadow;
    g.add(tip);

    // Underside wooden cleats for clacking sound visual
    for (const cz of [-0.42, 0.04, 0.48]) {
      const cleat = new THREE.Mesh(cleatGeo, woodMat);
      cleat.position.set(0, 0.015, cz);
      g.add(cleat);
    }

    // Two arched rubberized foot straps along the long plank (teamwork bakiak!)
    for (const sz of [-0.24, 0.24]) {
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.position.set(0, 0.082, sz);
      strap.castShadow = castShadow;
      g.add(strap);

      // Golden side rivets
      for (const rx of [-0.11, 0.11]) {
        const rivet = new THREE.Mesh(rivetGeo, goldMat);
        rivet.rotation.z = Math.PI * 0.5;
        rivet.position.set(rx, 0.078, sz);
        g.add(rivet);
      }
    }

    return g;
  };

  const leftPlank = createSinglePlank();
  const rightPlank = createSinglePlank();
  leftPlank.position.set(-0.2, 0, 0);
  rightPlank.position.set(0.2, 0, 0);

  return {
    leftPlank,
    rightPlank,
    dispose: () => {
      geos.forEach((g) => g.dispose());
    },
  };
}

export const BalapBakiakStage3D: React.FC<BalapBakiakStage3DProps> = ({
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
    camera.position.set(0.08, 2.38, 8.25);
    camera.lookAt(0.05, 0.35, 0);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    pmremGenerator = new THREE.PMREMGenerator(renderer);
    envScene = new RoomEnvironment();
    envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = isSoftwareGl ? 0.52 : 0.72;

    const hemiLight = new THREE.HemisphereLight(0xfef9c3, 0x334155, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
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

    // ==================== NUSANTARA BAKIAK RACE TRACK ====================
    const GROUND_Y = -1.2;
    const START_X = -2.4;
    const FINISH_X = 2.4;
    const LANE_Z_BLUE = 0.64;
    const LANE_Z_RED = -0.64;

    const trackTex = tTex(createBakiakTrackTexture(maxAniso));
    trackTex.repeat.set(3, 1);
    const trackMat = tMat(new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.9 }));
    const trackMesh = new THREE.Mesh(tGeo(new THREE.BoxGeometry(7.2, 0.14, 2.8)), trackMat);
    trackMesh.position.set(0, GROUND_Y - 0.07, 0);
    trackMesh.receiveShadow = !isSoftwareGl;
    scene.add(trackMesh);

    const grassMat = tMat(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.95 }));
    const grassFront = new THREE.Mesh(tGeo(new THREE.BoxGeometry(8.5, 0.12, 1.3)), grassMat);
    grassFront.position.set(0, GROUND_Y - 0.08, 2.05);
    scene.add(grassFront);
    const grassBack = new THREE.Mesh(tGeo(new THREE.BoxGeometry(8.5, 0.12, 1.3)), grassMat);
    grassBack.position.set(0, GROUND_Y - 0.08, -2.05);
    scene.add(grassBack);

    // Start & 60% Tuntas markers
    const startLine = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.08, 0.015, 2.55)),
      tMat(new THREE.MeshBasicMaterial({ color: 0xffffff }))
    );
    startLine.position.set(START_X, GROUND_Y + 0.008, 0);
    scene.add(startLine);

    const tuntasX = THREE.MathUtils.lerp(START_X, FINISH_X, 0.6);
    const tuntasLine = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.09, 0.018, 2.58)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.45,
          roughness: 0.4,
        })
      )
    );
    tuntasLine.position.set(tuntasX, GROUND_Y + 0.009, 0);
    scene.add(tuntasLine);

    // Merah-Putih umbul-umbul banners along track sides
    const bambooPoleMat = tMat(new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.75 }));
    const redClothMat = tMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide, roughness: 0.6 }));
    const whiteClothMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.6 }));
    const umbulPoleGeo = tGeo(new THREE.CylinderGeometry(0.025, 0.032, 1.85, 10));
    const umbulFlagGeo = tGeo(new THREE.PlaneGeometry(0.32, 0.85));
    const umbulFlags: THREE.Mesh[] = [];

    for (let i = 0; i < 4; i++) {
      const ux = -2.1 + i * 1.35;
      const pole = new THREE.Mesh(umbulPoleGeo, bambooPoleMat);
      pole.position.set(ux, GROUND_Y + 0.92, -1.56);
      scene.add(pole);

      const flag = new THREE.Mesh(umbulFlagGeo, i % 2 === 0 ? redClothMat : whiteClothMat);
      flag.position.set(ux + 0.16, GROUND_Y + 1.35, -1.56);
      scene.add(flag);
      umbulFlags.push(flag);
    }

    // Finish arch
    const postGeo = tGeo(new THREE.CylinderGeometry(0.055, 0.065, 2.75, 14));
    const postFront = new THREE.Mesh(postGeo, bambooPoleMat);
    postFront.position.set(FINISH_X, GROUND_Y + 1.375, 1.3);
    postFront.castShadow = !isSoftwareGl;
    scene.add(postFront);

    const postBack = new THREE.Mesh(postGeo, bambooPoleMat);
    postBack.position.set(FINISH_X, GROUND_Y + 1.375, -1.3);
    postBack.castShadow = !isSoftwareGl;
    scene.add(postBack);

    const bannerTex = tTex(createFinishBannerTexture(maxAniso));
    const banner = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.14, 0.44, 2.78)),
      tMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 }))
    );
    banner.position.set(FINISH_X, GROUND_Y + 2.6, 0);
    scene.add(banner);

    const finishRibbon = new THREE.Mesh(
      tGeo(new THREE.BoxGeometry(0.03, 0.08, 2.52)),
      tMat(
        new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          emissive: 0x991b1b,
          emissiveIntensity: 0.25,
          roughness: 0.45,
        })
      )
    );
    finishRibbon.position.set(FINISH_X - 0.04, GROUND_Y + 1.05, 0);
    scene.add(finishRibbon);

    // ==================== ROBOTS + WOODEN BAKIAK PLANKS ====================
    const sharedRes = createSharedRobotFactoryResources(maxAniso);
    const joe = buildExactTugRobotRig('joe', maxAniso, sharedRes, costumeModeRef.current);
    const jora = buildExactTugRobotRig('jora', maxAniso, sharedRes, costumeModeRef.current);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    const joeWoodTex = tTex(createBakiakWoodTexture('#2563eb', maxAniso));
    const joraWoodTex = tTex(createBakiakWoodTexture('#e11d48', maxAniso));

    const joeWoodMat = tMat(new THREE.MeshStandardMaterial({ map: joeWoodTex, roughness: 0.62, metalness: 0.06 }));
    const joraWoodMat = tMat(new THREE.MeshStandardMaterial({ map: joraWoodTex, roughness: 0.62, metalness: 0.06 }));
    const blueStrapMat = tMat(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.48 }));
    const redStrapMat = tMat(new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.48 }));
    const goldRivetMat = tMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 }));

    const joeBakiak = buildBakiakPair(joeWoodMat, blueStrapMat, goldRivetMat, !isSoftwareGl);
    const joraBakiak = buildBakiakPair(joraWoodMat, redStrapMat, goldRivetMat, !isSoftwareGl);

    const joeActor = new THREE.Group();
    joe.stageGroup.scale.setScalar(0.84);
    joe.stageGroup.position.y = 0.09;
    joeActor.add(joe.stageGroup);
    joeActor.add(joeBakiak.leftPlank);
    joeActor.add(joeBakiak.rightPlank);
    joeActor.position.set(START_X, GROUND_Y, LANE_Z_BLUE);
    scene.add(joeActor);

    const joraActor = new THREE.Group();
    jora.stageGroup.scale.setScalar(0.84);
    jora.stageGroup.position.y = 0.09;
    joraActor.add(jora.stageGroup);
    joraActor.add(joraBakiak.leftPlank);
    joraActor.add(joraBakiak.rightPlank);
    joraActor.position.set(START_X, GROUND_Y, LANE_Z_RED);
    scene.add(joraActor);

    // Clay dust puffs from wooden bakiak clacks
    const DUST_COUNT = 36;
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
        color: 0xfed7aa,
        size: 0.14,
        transparent: true,
        opacity: 0.68,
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
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 2.9;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseBakiakRacer = (
      actor: THREE.Group,
      rig: TugRobotRig,
      bakiak: BakiakPairRig,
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
      const targetYaw = isFinished ? 0.12 : 1.18;
      actor.rotation.y = THREE.MathUtils.damp(actor.rotation.y, targetYaw, 8, dt);

      if (isFinished) {
        bakiak.leftPlank.position.set(-0.2, 0, 0);
        bakiak.rightPlank.position.set(0.2, 0, 0);
        bakiak.leftPlank.rotation.set(0, 0, 0);
        bakiak.rightPlank.rotation.set(0, 0, 0);

        if (isWinner) {
          actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, Math.sin(t * 5) * 0.04, 8, dt);
          rig.robotRoot.position.y = THREE.MathUtils.damp(
            rig.robotRoot.position.y,
            0.09 + Math.abs(Math.sin(t * 7.5)) * 0.16,
            10,
            dt
          );
          rig.headGroup.rotation.set(-0.08, Math.sin(t * 3) * 0.14, 0);
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.22, 0.1, -0.32);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.22, -0.1, 0.32);
          rig.leftArm.elbow.rotation.set(-0.18, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.18, 0, 0);
          rig.leftLeg.rotation.set(0, 0, 0);
          rig.rightLeg.rotation.set(0, 0, 0);
        } else {
          actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, 0.12, 8, dt);
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, 0.05, 10, dt);
          rig.headGroup.rotation.set(0.24, Math.sin(t * 5) * 0.12, 0);
          rig.leftArm.shoulder.rotation.set(-0.45, 0.15, -0.2);
          rig.rightArm.shoulder.rotation.set(-0.45, -0.15, 0.2);
        }
        return;
      }

      if (reaction === 'slip' && isPlaying) {
        // Bakiak planks splay & skid comically!
        const skid = Math.sin(t * 17) * 0.28;
        actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, skid, 14, dt);
        bakiak.leftPlank.position.set(-0.26, 0.05, Math.sin(t * 15) * 0.16);
        bakiak.rightPlank.position.set(0.26, 0.05, -Math.sin(t * 15) * 0.16);
        bakiak.leftPlank.rotation.set(0.18, 0.35, -0.14);
        bakiak.rightPlank.rotation.set(-0.18, -0.35, 0.14);

        rig.robotRoot.rotation.set(-0.1, 0, -skid * 0.5);
        rig.headGroup.rotation.set(0.12, -0.25, skid * 0.5);
        rig.leftArm.shoulder.rotation.set(-1.35, 0.2, -0.82 + Math.sin(t * 22) * 0.3);
        rig.rightArm.shoulder.rotation.set(-1.35, -0.2, 0.82 - Math.sin(t * 22) * 0.3);
        rig.leftArm.elbow.rotation.set(-0.28, 0, 0);
        rig.rightArm.elbow.rotation.set(-0.28, 0, 0);
        return;
      }

      // Synchronized "Kiri-Kanan!" wooden bakiak clack-stride
      const active = strideBurst > 0.08 && isPlaying ? 1.0 : isPlaying ? 0.28 : 0.05;
      const stepSin = Math.sin(stepPhase);
      const liftL = Math.max(0, stepSin) * 0.16 * active;
      const liftR = Math.max(0, -stepSin) * 0.16 * active;

      bakiak.leftPlank.position.set(-0.2, liftL, stepSin * 0.22 * active);
      bakiak.rightPlank.position.set(0.2, liftR, -stepSin * 0.22 * active);
      bakiak.leftPlank.rotation.set(-Math.max(0, stepSin) * 0.24 * active, 0, 0);
      bakiak.rightPlank.rotation.set(-Math.max(0, -stepSin) * 0.24 * active, 0, 0);

      // Rhythmic marching sway & energetic pumping arms
      actor.rotation.z = THREE.MathUtils.damp(actor.rotation.z, stepSin * 0.08 * active, 12, dt);
      rig.robotRoot.position.y = THREE.MathUtils.damp(
        rig.robotRoot.position.y,
        0.09 + Math.abs(stepSin) * 0.08 * active,
        14,
        dt
      );
      rig.robotRoot.rotation.set(0.08 * active, 0, 0);
      rig.headGroup.rotation.set(-0.04, -0.32 + Math.sin(t * 2 + side) * 0.08, 0);

      rig.leftLeg.rotation.set(-stepSin * 0.44 * active, 0, 0.04);
      rig.rightLeg.rotation.set(stepSin * 0.44 * active, 0, -0.04);

      rig.leftArm.shoulder.rotation.set(-0.45 + stepSin * 0.55 * active, 0.12, -0.36);
      rig.rightArm.shoulder.rotation.set(-0.45 - stepSin * 0.55 * active, -0.12, 0.36);
      rig.leftArm.elbow.rotation.set(-0.62, 0, 0);
      rig.rightArm.elbow.rotation.set(-0.62, 0, 0);

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy =
          strideBurst > 0.1 ? 1.3 + Math.sin(t * 18 + i) * 0.45 : 0.6 + Math.sin(t * 7 + i) * 0.2;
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
      blueStepPhase += dt * (blueStrideBurst > 0.08 ? 11.5 : 2.8);
      redStepPhase += dt * (redStrideBurst > 0.08 ? 11.5 : 2.8);

      const targetBlueX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.16, bProg);
      const targetRedX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.16, rProg);
      smoothBlueX = THREE.MathUtils.damp(smoothBlueX, targetBlueX, 4.4, dt);
      smoothRedX = THREE.MathUtils.damp(smoothRedX, targetRedX, 4.4, dt);

      const crossedFinish = bProg >= 1 || rProg >= 1;
      finishRibbon.position.y = GROUND_Y + (crossedFinish ? 1.9 : 1.05 + Math.sin(t * 6) * 0.02);

      for (let i = 0; i < umbulFlags.length; i++) {
        umbulFlags[i].rotation.y = Math.sin(t * 3.8 + i * 0.9) * 0.25;
      }

      poseBakiakRacer(
        joeActor,
        joe,
        joeBakiak,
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
      poseBakiakRacer(
        joraActor,
        jora,
        joraBakiak,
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
            const life = (t * 1.55 + dustSeeds[i * 3 + 2]) % 1;
            const baseX = isBlueP ? smoothBlueX : smoothRedX;
            const baseZ = isBlueP ? LANE_Z_BLUE : LANE_Z_RED;
            dustPos[i * 3] = baseX - 0.15 - life * 0.65;
            dustPos[i * 3 + 1] = GROUND_Y + 0.05 + life * 0.28;
            dustPos[i * 3 + 2] = baseZ + (dustSeeds[i * 3 + 1] - 0.5) * 0.48;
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
              : bReact === 'cheer' || blueStrideBurst > 0.15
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
              : rReact === 'cheer' || redStrideBurst > 0.15
                ? 'happy'
                : curPhase === 'playing'
                  ? 'serious'
                  : 'smile';

        joe.visorController.render(blueStrideBurst > 0.15 ? 0.7 : 0.2, blinkJoe, t, joeExpr, 0.2, -0.05);
        jora.visorController.render(redStrideBurst > 0.15 ? 0.7 : 0.2, blinkJora, t, joraExpr, 0.2, -0.05);
        joe.chestPlateController.render(
          blueStrideBurst > 0.15 ? 'speaking' : 'idle',
          blueStrideBurst > 0.15 ? 0.85 : 0.25,
          t
        );
        jora.chestPlateController.render(
          redStrideBurst > 0.15 ? 'speaking' : 'idle',
          redStrideBurst > 0.15 ? 0.85 : 0.25,
          t
        );
      }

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
      joeBakiak.dispose();
      joraBakiak.dispose();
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
          Visual 3D Balap Bakiak Nusantara membutuhkan WebGL aktif pada peramban.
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
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-orange-900/20" />
      <div ref={containerRef} className="relative z-10 h-full w-full" />
    </div>
  );
};

export default BalapBakiakStage3D;
