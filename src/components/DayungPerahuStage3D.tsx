import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { RobotCostumeMode } from './RobotStage3D';
import { SCHOOL_COURTYARD_IMAGE, type VisorExpression } from '../lib/robotTextures';
import type { TugMatchPhase, TugReaction } from './TugOfWarStage3D';
import {
  buildExactTugRobotRig,
  createSharedRobotFactoryResources,
  type TugRobotRig,
} from '../lib/robotModelFactory';

const BUOL_COAST_BACKDROP_URL = SCHOOL_COURTYARD_IMAGE;

interface DayungPerahuStage3DProps {
  phase: TugMatchPhase;
  /** 0..1 race progress for JOE (Tim Biru, front bay lane) */
  blueProgress: number;
  /** 0..1 race progress for JORA (Tim Merah, back bay lane) */
  redProgress: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

/**
 * Procedural tropical painted wood texture for Buol traditional boat hulls.
 */
function createBoatHullTexture(
  maxAniso: number,
  primaryHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 256, 128);

  // Lower hull painted band
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 58, 256, 70);

  // Decorative Buol golden chevron & accent ribbon
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 44, 256, 16);
  ctx.fillStyle = '#f59e0b';
  for (let x = 0; x < 256; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x + 12, 46);
    ctx.lineTo(x + 22, 52);
    ctx.lineTo(x + 12, 58);
    ctx.lineTo(x + 2, 52);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle plank seams
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 2;
  for (let y = 22; y < 128; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Procedural sparkling Teluk Buol tropical sea surface texture.
 */
function createSeaWaterTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0284c7');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#0369a1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Rippling sunlit wave highlights
  for (let i = 0; i < 42; i++) {
    const x = (i * 59) % 256;
    const y = (i * 37) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.35)' : 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y, 22 + (i % 14), 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

interface BoatAssembly {
  boatGroup: THREE.Group;
  leftOarPivot: THREE.Group;
  rightOarPivot: THREE.Group;
  flagMesh: THREE.Mesh;
  wakeRing: THREE.Mesh;
  dispose: () => void;
}

/**
 * Builds a composite 10-part traditional Buol outrigger racing boat (Perahu Katir)
 * with curved wooden hull, bow prow ornament, crossbeams, bamboo outriggers,
 * rowing seat, stern team flag, and twin animated wooden paddles.
 */
function buildBuolRacingBoat(
  hullMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial,
  bambooMat: THREE.MeshStandardMaterial,
  goldMat: THREE.MeshStandardMaterial,
  flagMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): BoatAssembly {
  const boatGroup = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // 1. Primary sculpted canoe hull (pointed bow + stern)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.88, 0);
  hullShape.quadraticCurveTo(-0.55, 0.34, 0, 0.36);
  hullShape.quadraticCurveTo(0.55, 0.34, 0.94, 0);
  hullShape.quadraticCurveTo(0.55, -0.34, 0, -0.36);
  hullShape.quadraticCurveTo(-0.55, -0.34, -0.88, 0);

  const hullGeo = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    })
  );
  hullGeo.rotateX(Math.PI * 0.5);
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.position.y = 0.28;
  hullMesh.castShadow = castShadow;
  hullMesh.receiveShadow = true;
  boatGroup.add(hullMesh);

  // 2. Interior cockpit recess / wooden floorboards
  const deck = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.05, 0.44)), woodMat);
  deck.position.set(0, 0.25, 0);
  boatGroup.add(deck);

  // 3. Rowing bench
  const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.06, 0.56)), woodMat);
  seat.position.set(-0.04, 0.34, 0);
  boatGroup.add(seat);

  // 4. Curved golden Buol bow prow ornament (linggi perahu)
  const prow = new THREE.Mesh(track(new THREE.ConeGeometry(0.085, 0.38, 8)), goldMat);
  prow.position.set(0.95, 0.44, 0);
  prow.rotation.z = -0.58;
  prow.castShadow = castShadow;
  boatGroup.add(prow);

  // 5. Twin wooden outrigger crossbeams (katir)
  const crossGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 1.32, 8));
  crossGeo.rotateX(Math.PI * 0.5);
  for (const bx of [-0.32, 0.32]) {
    const beam = new THREE.Mesh(crossGeo, woodMat);
    beam.position.set(bx, 0.28, 0);
    boatGroup.add(beam);
  }

  // 6. Twin bamboo outrigger floats (pelampung bambu)
  const floatGeo = track(new THREE.CylinderGeometry(0.038, 0.032, 1.24, 10));
  floatGeo.rotateZ(Math.PI * 0.5);
  for (const bz of [-0.64, 0.64]) {
    const bambooFloat = new THREE.Mesh(floatGeo, bambooMat);
    bambooFloat.position.set(0.02, 0.12, bz);
    bambooFloat.castShadow = castShadow;
    boatGroup.add(bambooFloat);
  }

  // 7. Stern flagpole & fluttering team pennant
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.02, 0.68, 8)), goldMat);
  pole.position.set(-0.78, 0.56, 0);
  boatGroup.add(pole);

  const flagMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(0.32, 0.18)), flagMat);
  flagMesh.position.set(-0.94, 0.78, 0);
  boatGroup.add(flagMesh);

  // 8. Twin animated wooden oars (left & right oar pivots)
  const buildOar = (sideZ: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(0.14, 0.38, sideZ * 0.34);

    const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.96, 8)), woodMat);
    shaft.position.set(0, -0.26, sideZ * 0.26);
    shaft.rotation.x = -sideZ * 0.82;
    pivot.add(shaft);

    const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.32, 0.022)), goldMat);
    blade.position.set(0, -0.58, sideZ * 0.56);
    blade.rotation.x = -sideZ * 0.82;
    pivot.add(blade);

    boatGroup.add(pivot);
    return pivot;
  };
  const leftOarPivot = buildOar(-1);
  const rightOarPivot = buildOar(1);

  // 9. White water foam wake ring underneath the hull
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const wakeRing = new THREE.Mesh(track(new THREE.RingGeometry(0.55, 0.72, 24)), wakeMat);
  wakeRing.rotation.x = -Math.PI * 0.5;
  wakeRing.scale.set(1.5, 0.62, 1);
  wakeRing.position.set(-0.08, 0.04, 0);
  boatGroup.add(wakeRing);

  return {
    boatGroup,
    leftOarPivot,
    rightOarPivot,
    flagMesh,
    wakeRing,
    dispose: () => {
      wakeMat.dispose();
      for (const g of geos) g.dispose();
    },
  };
}

export const DayungPerahuStage3D: React.FC<DayungPerahuStage3DProps> = ({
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

    renderer.setClearColor(0x0ea5e9, 1);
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
    scene.fog = new THREE.Fog(0x7dd3fc, 12, 28);

    let bgTexture: THREE.Texture | null = null;
    let bgImgW = 1279;
    let bgImgH = 720;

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
      bgImgW = bgImg.naturalWidth || 1279;
      bgImgH = bgImg.naturalHeight || 720;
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
    bgImg.src = BUOL_COAST_BACKDROP_URL;

    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      envRT = null;
    }

    const WATER_Y = -0.34;
    const START_X = -2.35;
    const FINISH_X = 2.28;
    const LANE_Z_BLUE = 0.72;
    const LANE_Z_RED = -0.68;

    const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 50);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.15, w / Math.max(1, h));
      camera.aspect = aspect;
      const camZ = aspect < 2.1 ? THREE.MathUtils.lerp(9.0, 7.2, (aspect - 1.15) / 0.95) : 7.0;
      camera.position.set(0, 1.85, camZ);
      camera.lookAt(0.05, 0.52, 0.02);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Warm tropical sunlight + cool ocean hemisphere fill
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0369a1, 1.3);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff4d6, 2.35);
    sunKeyLight.position.set(3.5, 6.8, 4.8);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -4.5;
    sunKeyLight.shadow.camera.right = 4.5;
    sunKeyLight.shadow.camera.top = 3.5;
    sunKeyLight.shadow.camera.bottom = -2.0;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const seaRimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
    seaRimLight.position.set(-4.5, 2.8, -3.0);
    scene.add(seaRimLight);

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

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // ==================== TELUK BUOL WATER SURFACE & FLOATING BUOYS ====================
    const waterTex = createSeaWaterTexture(maxAniso);
    const waterMat = tMat(
      new THREE.MeshStandardMaterial({
        map: waterTex,
        color: 0x38bdf8,
        roughness: 0.2,
        metalness: 0.18,
        transparent: true,
        opacity: 0.88,
      })
    );
    const waterPlane = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(18, 9, 24, 12)), waterMat);
    waterPlane.rotation.x = -Math.PI * 0.5;
    waterPlane.position.set(0, WATER_Y, 0);
    waterPlane.receiveShadow = !isSoftwareGl;
    scene.add(waterPlane);

    // Floating lane rope & colored buoys across Teluk Buol
    const buoyMatWhite = tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
    const buoyMatRed = tMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 }));
    const buoyMatEmerald = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      })
    );
    const ropeMat = tMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.7 }));

    const laneDividerRope = new THREE.Mesh(
      tGeo(new THREE.CylinderGeometry(0.015, 0.015, 5.4, 8)),
      ropeMat
    );
    laneDividerRope.rotation.z = Math.PI * 0.5;
    laneDividerRope.position.set(0, WATER_Y + 0.03, 0.02);
    scene.add(laneDividerRope);

    const buoyGeo = tGeo(new THREE.SphereGeometry(0.075, 12, 10));
    const buoys: THREE.Mesh[] = [];
    const tuntasX = START_X + (FINISH_X - START_X) * 0.6;
    for (let i = 0; i <= 7; i++) {
      const bx = THREE.MathUtils.lerp(START_X - 0.1, FINISH_X + 0.2, i / 7);
      const isTuntas = Math.abs(bx - tuntasX) < 0.35;
      const b = new THREE.Mesh(
        buoyGeo,
        isTuntas ? buoyMatEmerald : i % 2 === 0 ? buoyMatRed : buoyMatWhite
      );
      b.position.set(bx, WATER_Y + 0.04, 0.02);
      scene.add(b);
      buoys.push(b);
    }

    // Floating emerald 60% Tuntas marker buoys on edges
    for (const tz of [-1.42, 1.48]) {
      const tBuoy = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 12)), buoyMatEmerald);
      tBuoy.position.set(tuntasX, WATER_Y + 0.1, tz);
      scene.add(tBuoy);
      buoys.push(tBuoy);
    }

    // ==================== WOODEN FINISH PIER (DERMAGA BUOL) ====================
    const woodDarkMat = tMat(new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.78 }));
    const woodPlankMat = tMat(new THREE.MeshStandardMaterial({ color: 0xb4773e, roughness: 0.72 }));
    const goldMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.65 })
    );
    const pierGroup = new THREE.Group();
    const pierDeck = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.68, 0.12, 3.2)), woodPlankMat);
    pierDeck.position.set(FINISH_X + 0.65, WATER_Y + 0.34, 0.02);
    pierDeck.receiveShadow = !isSoftwareGl;
    pierGroup.add(pierDeck);

    const postGeo = tGeo(new THREE.CylinderGeometry(0.06, 0.065, 1.45, 10));
    for (const pz of [-1.35, 0.02, 1.38]) {
      const post = new THREE.Mesh(postGeo, woodDarkMat);
      post.position.set(FINISH_X + 0.42, WATER_Y + 0.48, pz);
      post.castShadow = !isSoftwareGl;
      pierGroup.add(post);

      // Red-white festive finish flag on top of pier posts
      const flagPole = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.65, 8)), goldMat);
      flagPole.position.set(FINISH_X + 0.42, WATER_Y + 1.45, pz);
      pierGroup.add(flagPole);

      const redTop = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(0.28, 0.09)), buoyMatRed);
      redTop.position.set(FINISH_X + 0.56, WATER_Y + 1.71, pz);
      pierGroup.add(redTop);
      const whiteBot = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(0.28, 0.09)), buoyMatWhite);
      whiteBot.position.set(FINISH_X + 0.56, WATER_Y + 1.62, pz);
      pierGroup.add(whiteBot);
    }
    scene.add(pierGroup);

    // ==================== BUILD EXACT 3D JOE & JORA IN PERAHU BUOL ====================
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

    const blueHullTex = createBoatHullTexture(maxAniso, '#1d4ed8', '#38bdf8');
    const redHullTex = createBoatHullTexture(maxAniso, '#be123c', '#fb7185');
    const blueHullMat = tMat(
      new THREE.MeshStandardMaterial({ map: blueHullTex, roughness: 0.42, metalness: 0.08 })
    );
    const redHullMat = tMat(
      new THREE.MeshStandardMaterial({ map: redHullTex, roughness: 0.42, metalness: 0.08 })
    );
    const bambooMat = tMat(new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.62 }));
    const blueFlagMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45, side: THREE.DoubleSide })
    );
    const redFlagMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45, side: THREE.DoubleSide })
    );

    const joeBoat = buildBuolRacingBoat(
      blueHullMat,
      woodPlankMat,
      bambooMat,
      goldMat,
      blueFlagMat,
      !isSoftwareGl
    );
    const joraBoat = buildBuolRacingBoat(
      redHullMat,
      woodPlankMat,
      bambooMat,
      goldMat,
      redFlagMat,
      !isSoftwareGl
    );

    // Seat JOE & JORA inside their boats
    const ROBOT_SCALE = 0.66;
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);
    joe.stageGroup.position.set(-0.04, 0.24, 0);
    jora.stageGroup.position.set(-0.04, 0.24, 0);
    joe.shadowPlaneMat.opacity = 0;
    jora.shadowPlaneMat.opacity = 0;
    joeBoat.boatGroup.add(joe.stageGroup);
    joraBoat.boatGroup.add(jora.stageGroup);

    joeBoat.boatGroup.position.set(START_X, WATER_Y, LANE_Z_BLUE);
    joraBoat.boatGroup.position.set(START_X, WATER_Y, LANE_Z_RED);
    scene.add(joeBoat.boatGroup, joraBoat.boatGroup);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== SEA SPRAY WATER PARTICLES ====================
    const SPRAY_COUNT = 34;
    const sprayPos = new Float32Array(SPRAY_COUNT * 3);
    const spraySeeds = new Float32Array(SPRAY_COUNT * 3);
    for (let i = 0; i < SPRAY_COUNT; i++) {
      spraySeeds[i * 3] = i < SPRAY_COUNT / 2 ? -1 : 1;
      spraySeeds[i * 3 + 1] = ((i * 53) % 100) / 100;
      spraySeeds[i * 3 + 2] = ((i * 83) % 100) / 100;
    }
    const sprayGeo = tGeo(new THREE.BufferGeometry());
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
    const sprayMat = tMat(
      new THREE.PointsMaterial({
        color: 0xe0f2fe,
        size: 0.14,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        sizeAttenuation: true,
      })
    );
    const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    sprayPoints.frustumCulled = false;
    scene.add(sprayPoints);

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
    let blueRowBurst = 0;
    let redRowBurst = 0;
    let blueStrokePhase = 0;
    let redStrokePhase = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 3.2;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const animateRower = (
      rig: TugRobotRig,
      boat: BoatAssembly,
      side: -1 | 1,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      rowBurst: number,
      strokePhase: number,
      isWinner: boolean,
      worldX: number,
      laneZ: number
    ) => {
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';

      // Buoyant ocean bobbing & pitch
      const bobY = Math.sin(t * 2.8 + side * 1.3) * 0.045;
      const surgePitch = rowBurst > 0.08 ? Math.sin(strokePhase) * 0.065 : Math.sin(t * 2.2) * 0.025;
      const slipRoll = reaction === 'slip' && isPlaying ? Math.sin(t * 16) * 0.24 : Math.cos(t * 2.4 + side) * 0.035;

      boat.boatGroup.position.set(worldX, WATER_Y + bobY, laneZ);
      boat.boatGroup.rotation.set(slipRoll, 0, surgePitch);

      // Flag & wake animation
      boat.flagMesh.rotation.y = Math.sin(t * 8 + side) * 0.24;
      const wakeScale = 1 + (rowBurst > 0.08 ? 0.22 : 0.04) * Math.abs(Math.sin(t * 6));
      boat.wakeRing.scale.set(1.5 * wakeScale, 0.62 * wakeScale, 1);

      // Robot seated inside boat facing bow (+X), slightly angled toward camera
      const targetYaw = isFinished ? 0.15 : 1.15;
      rig.stageGroup.rotation.y = THREE.MathUtils.damp(rig.stageGroup.rotation.y, targetYaw, 8, dt);

      // Legs seated snugly inside cockpit
      rig.leftLeg.rotation.set(-0.75, 0, 0.08);
      rig.rightLeg.rotation.set(-0.75, 0, -0.08);

      if (isFinished) {
        boat.leftOarPivot.rotation.set(0, 0, 0);
        boat.rightOarPivot.rotation.set(0, 0, 0);
        if (isWinner) {
          rig.robotRoot.position.y = THREE.MathUtils.damp(
            rig.robotRoot.position.y,
            0.08 + Math.abs(Math.sin(t * 7)) * 0.14,
            10,
            dt
          );
          rig.robotRoot.rotation.set(0, 0, Math.sin(t * 6) * 0.07);
          rig.headGroup.rotation.set(-0.08, -0.1, Math.sin(t * 4) * 0.06);
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.2, 0.1, -0.35);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.2, -0.1, 0.35);
          rig.leftArm.elbow.rotation.set(-0.2, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.2, 0, 0);
        } else {
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, -0.04, 10, dt);
          rig.robotRoot.rotation.set(0.14, 0, Math.sin(t * 10) * 0.05);
          rig.headGroup.rotation.set(0.24, Math.sin(t * 6) * 0.12, Math.sin(t * 9) * 0.08);
          const rub = Math.sin(t * 11) * 0.14;
          rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.42, 0.35);
          rig.rightArm.shoulder.rotation.set(-1.55 - rub, -0.42, -0.35);
          rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
          rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);
        }
        return;
      }

      // Synchronized oar rowing stroke!
      const stroke = Math.sin(strokePhase);
      const dip = Math.cos(strokePhase);
      const activeAmp = rowBurst > 0.08 && isPlaying ? 1.0 : isPlaying ? 0.38 : 0.12;

      boat.leftOarPivot.rotation.set(dip * 0.28 * activeAmp, stroke * 0.62 * activeAmp, 0);
      boat.rightOarPivot.rotation.set(-dip * 0.28 * activeAmp, -stroke * 0.62 * activeAmp, 0);

      rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, 0.02, 10, dt);
      rig.robotRoot.rotation.set(stroke * 0.18 * activeAmp, 0, 0);
      rig.headGroup.rotation.set(-0.06, -0.42 + stroke * 0.08, 0);

      // Arms rowing back and forth
      rig.leftArm.shoulder.rotation.set(-0.75 - stroke * 0.45 * activeAmp, 0.18, -0.22);
      rig.rightArm.shoulder.rotation.set(-0.75 - stroke * 0.45 * activeAmp, -0.18, 0.22);
      rig.leftArm.elbow.rotation.set(-0.55 + stroke * 0.25 * activeAmp, 0, 0.18);
      rig.rightArm.elbow.rotation.set(-0.55 + stroke * 0.25 * activeAmp, 0, -0.18);

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy =
          rowBurst > 0.1 ? 1.25 + Math.sin(t * 18 + i) * 0.45 : 0.6 + Math.sin(t * 7 + i) * 0.2;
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
        blueRowBurst = Math.max(blueRowBurst, 1.0);
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redRowBurst = Math.max(redRowBurst, 1.0);
      }
      if (curPhase === 'setup') {
        blueRowBurst = 0;
        redRowBurst = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;

      blueRowBurst = Math.max(0, blueRowBurst - dt * 0.85);
      redRowBurst = Math.max(0, redRowBurst - dt * 0.85);
      blueStrokePhase += dt * (blueRowBurst > 0.08 ? 10.5 : 3.0);
      redStrokePhase += dt * (redRowBurst > 0.08 ? 10.5 : 3.0);

      // Gentle scrolling sea current
      waterTex.offset.x = (t * 0.08) % 1;
      waterTex.offset.y = Math.sin(t * 0.4) * 0.05;

      // Bob floating buoys
      for (let i = 0; i < buoys.length; i++) {
        buoys[i].position.y = WATER_Y + 0.05 + Math.sin(t * 2.5 + i * 0.7) * 0.025;
      }

      const targetBlueX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.18, bProg);
      const targetRedX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.18, rProg);
      smoothBlueX = THREE.MathUtils.damp(smoothBlueX, targetBlueX, 4.2, dt);
      smoothRedX = THREE.MathUtils.damp(smoothRedX, targetRedX, 4.2, dt);

      animateRower(
        joe,
        joeBoat,
        -1,
        t,
        dt,
        curPhase,
        bReact,
        blueRowBurst,
        blueStrokePhase,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'),
        smoothBlueX,
        LANE_Z_BLUE
      );
      animateRower(
        jora,
        joraBoat,
        1,
        t,
        dt,
        curPhase,
        rReact,
        redRowBurst,
        redStrokePhase,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'),
        smoothRedX,
        LANE_Z_RED
      );

      // Sea spray splash behind paddles
      const showSpray = blueRowBurst > 0.08 || redRowBurst > 0.08 || bReact === 'slip' || rReact === 'slip';
      sprayPoints.visible = showSpray;
      if (showSpray) {
        const attr = sprayGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < SPRAY_COUNT; i++) {
          const isBlueP = spraySeeds[i * 3] < 0;
          const active = isBlueP ? blueRowBurst > 0.08 || bReact === 'slip' : redRowBurst > 0.08 || rReact === 'slip';
          if (!active) {
            sprayPos[i * 3] = 0;
            sprayPos[i * 3 + 1] = -99;
            sprayPos[i * 3 + 2] = 0;
          } else {
            const life = (t * 1.8 + spraySeeds[i * 3 + 2]) % 1;
            const baseX = isBlueP ? smoothBlueX : smoothRedX;
            const baseZ = isBlueP ? LANE_Z_BLUE : LANE_Z_RED;
            sprayPos[i * 3] = baseX - 0.25 - life * 0.9;
            sprayPos[i * 3 + 1] = WATER_Y + 0.08 + Math.sin(life * Math.PI) * 0.36;
            sprayPos[i * 3 + 2] = baseZ + (spraySeeds[i * 3 + 1] - 0.5) * 0.9;
          }
        }
        attr.needsUpdate = true;
      }

      if (t >= nextBlinkJoe) {
        blinkJoe = 1;
        nextBlinkJoe = t + 2.6 + ((t * 1.3) % 2.1);
      } else {
        blinkJoe = Math.max(0, blinkJoe - dt * 9);
      }
      if (t >= nextBlinkJora) {
        blinkJora = 1;
        nextBlinkJora = t + 2.9 + ((t * 1.7) % 2.2);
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
            : blueRowBurst > 0.1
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
            : redRowBurst > 0.1
            ? 'happy'
            : rReact === 'slip'
            ? 'surprised'
            : curPhase === 'playing'
            ? 'serious'
            : 'smile';

        joe.visorController.render(blueRowBurst > 0.1 ? 0.7 : 0.2, blinkJoe, t, joeExpr, 0.25, -0.05);
        jora.visorController.render(redRowBurst > 0.1 ? 0.7 : 0.2, blinkJora, t, joraExpr, 0.25, -0.05);
        joe.chestPlateController.render(
          blueRowBurst > 0.1 ? 'speaking' : 'idle',
          blueRowBurst > 0.1 ? 0.85 : 0.25,
          t
        );
        jora.chestPlateController.render(
          redRowBurst > 0.1 ? 'speaking' : 'idle',
          redRowBurst > 0.1 ? 0.85 : 0.25,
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

      joeBoat.dispose();
      joraBoat.dispose();
      blueHullTex.dispose();
      redHullTex.dispose();
      waterTex.dispose();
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
        Arena 3D Dayung Perahu Teluk Buol JOE &amp; JORA (WebGL tidak tersedia)
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full relative" />;
};
