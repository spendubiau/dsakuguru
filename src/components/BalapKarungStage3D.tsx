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

interface BalapKarungStage3DProps {
  phase: TugMatchPhase;
  /** 0..1 race track progress for JOE (Tim Biru, front lane) */
  blueProgress: number;
  /** 0..1 race track progress for JORA (Tim Merah, back lane) */
  redProgress: number;
  blueReaction: TugReaction;
  redReaction: TugReaction;
  winnerSide?: 'blue' | 'red' | 'draw' | null;
  costumeMode?: RobotCostumeMode;
}

/**
 * Procedural woven Indonesian burlap sack (Karung Goni) texture with bold team stripe.
 */
function createBurlapSackTexture(maxAniso: number, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#c59b6d';
  ctx.fillRect(0, 0, 256, 256);

  // Woven jute criss-cross grid
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? 'rgba(139, 94, 46, 0.32)' : 'rgba(235, 206, 165, 0.25)';
    ctx.fillRect(0, y, 256, 3);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? 'rgba(120, 78, 34, 0.28)' : 'rgba(245, 222, 185, 0.22)';
    ctx.fillRect(x, 0, 3, 256);
  }

  // Team stripe around middle of burlap sack
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 108, 256, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(0, 104, 256, 4);
  ctx.fillRect(0, 136, 256, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

/**
 * Attaches a 3D woven Karung Goni burlap sack directly onto the robot's lower body.
 */
function attachBurlapSackToRobot(
  rig: TugRobotRig,
  sackMat: THREE.MeshStandardMaterial,
  rimMat: THREE.MeshStandardMaterial,
  castShadow: boolean
): { sackGroup: THREE.Group; dispose: () => void } {
  const sackGroup = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  // Bulging burlap sack profile from ground soles (y=0.04) up to robot waist (y=0.92)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.04),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.38, 0.28),
    new THREE.Vector2(0.37, 0.56),
    new THREE.Vector2(0.33, 0.78),
    new THREE.Vector2(0.285, 0.92),
  ];
  const sackBody = new THREE.Mesh(track(new THREE.LatheGeometry(profile, 28)), sackMat);
  sackBody.castShadow = castShadow;
  sackBody.receiveShadow = true;
  sackGroup.add(sackBody);

  // Folded rolled burlap rim around waist where robot hands grip
  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.295, 0.036, 10, 28)), rimMat);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = 0.91;
  sackGroup.add(rim);

  // Two cute floppy burlap sack corners/ears on left & right sides of rim
  const earGeo = track(new THREE.ConeGeometry(0.075, 0.14, 10));
  for (const s of [-1, 1] as const) {
    const ear = new THREE.Mesh(earGeo, sackMat);
    ear.position.set(s * 0.31, 0.93, 0.04);
    ear.rotation.z = -s * 0.55;
    sackGroup.add(ear);
  }

  rig.robotRoot.add(sackGroup);

  return {
    sackGroup,
    dispose: () => {
      rig.robotRoot.remove(sackGroup);
      for (const g of geos) g.dispose();
    },
  };
}

export const BalapKarungStage3D: React.FC<BalapKarungStage3DProps> = ({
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
    const START_X = -2.45;
    const FINISH_X = 2.45;
    const LANE_Z_BLUE = 0.55;
    const LANE_Z_RED = -0.45;

    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 50);
    const updateCameraForAspect = (w: number, h: number) => {
      const aspect = Math.max(1.15, w / Math.max(1, h));
      camera.aspect = aspect;
      const camZ = aspect < 2.1 ? THREE.MathUtils.lerp(8.6, 6.9, (aspect - 1.15) / 0.95) : 6.75;
      camera.position.set(0, 1.55, camZ);
      camera.lookAt(0, 0.92, 0.05);
      camera.updateProjectionMatrix();
    };
    updateCameraForAspect(initW, initH);

    // Warm sunlit lighting
    const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0xc2783e, 1.25);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight(0xfff6e0, 2.35);
    sunKeyLight.position.set(3.0, 6.4, 5.2);
    sunKeyLight.castShadow = !isSoftwareGl;
    sunKeyLight.shadow.mapSize.set(1024, 1024);
    sunKeyLight.shadow.camera.left = -4.2;
    sunKeyLight.shadow.camera.right = 4.2;
    sunKeyLight.shadow.camera.top = 3.5;
    sunKeyLight.shadow.camera.bottom = -1.5;
    sunKeyLight.shadow.bias = -0.0005;
    sunKeyLight.shadow.normalBias = 0.02;
    scene.add(sunKeyLight);

    const blueRim = new THREE.DirectionalLight(0x38bdf8, 1.0);
    blueRim.position.set(-4.5, 3.0, -2.5);
    scene.add(blueRim);

    const pinkRim = new THREE.DirectionalLight(0xf472b6, 1.0);
    pinkRim.position.set(4.5, 3.0, -2.5);
    scene.add(pinkRim);

    const groundShadowMat = new THREE.ShadowMaterial({ opacity: 0.25 });
    const groundShadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), groundShadowMat);
    groundShadowPlane.rotation.x = -Math.PI * 0.5;
    groundShadowPlane.position.set(0, GROUND_Y, 0);
    groundShadowPlane.receiveShadow = !isSoftwareGl;
    scene.add(groundShadowPlane);

    // ==================== 3D RACE TRACK LANES, CONES & FINISH GATE ====================
    const trackGroup = new THREE.Group();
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

    const chalkMat = tMat(
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82 })
    );
    const tuntasLineMat = tMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.65,
        roughness: 0.35,
      })
    );
    const redMat = tMat(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 }));
    const whiteMat = tMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    const coneOrangeMat = tMat(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));

    // Horizontal lane divider lines
    const laneLineGeo = tGeo(new THREE.BoxGeometry(5.5, 0.012, 0.045));
    for (const lz of [-0.95, 0.05, 1.05]) {
      const line = new THREE.Mesh(laneLineGeo, chalkMat);
      line.position.set(0, GROUND_Y + 0.012, lz);
      trackGroup.add(line);
    }

    // Start line, 60% Tuntas line, and Finish line across lanes
    const crossLineGeo = tGeo(new THREE.BoxGeometry(0.08, 0.014, 2.05));
    const startLine = new THREE.Mesh(crossLineGeo, chalkMat);
    startLine.position.set(START_X + 0.25, GROUND_Y + 0.015, 0.05);
    trackGroup.add(startLine);

    const tuntasX = START_X + (FINISH_X - START_X) * 0.6;
    const tuntasLine = new THREE.Mesh(crossLineGeo, tuntasLineMat);
    tuntasLine.position.set(tuntasX, GROUND_Y + 0.016, 0.05);
    trackGroup.add(tuntasLine);

    const finishLine = new THREE.Mesh(crossLineGeo, redMat);
    finishLine.position.set(FINISH_X, GROUND_Y + 0.016, 0.05);
    trackGroup.add(finishLine);

    // Orange festive traffic cones along front & back edges
    const coneGeo = tGeo(new THREE.ConeGeometry(0.095, 0.26, 12));
    const coneBandGeo = tGeo(new THREE.CylinderGeometry(0.055, 0.072, 0.06, 12));
    for (const cx of [-2.2, -0.7, tuntasX, 2.2]) {
      for (const cz of [-1.05, 1.15]) {
        const cone = new THREE.Mesh(coneGeo, coneOrangeMat);
        cone.position.set(cx, GROUND_Y + 0.13, cz);
        cone.castShadow = !isSoftwareGl;
        trackGroup.add(cone);
        const band = new THREE.Mesh(coneBandGeo, whiteMat);
        band.position.set(cx, GROUND_Y + 0.15, cz);
        trackGroup.add(band);
      }
    }

    // Finish Gate Posts + Fluttering Red-White Finish Ribbon
    const postGeo = tGeo(new THREE.CylinderGeometry(0.05, 0.055, 2.0, 12));
    for (const pz of [-1.02, 1.12]) {
      const post = new THREE.Mesh(postGeo, whiteMat);
      post.position.set(FINISH_X + 0.12, GROUND_Y + 1.0, pz);
      post.castShadow = !isSoftwareGl;
      trackGroup.add(post);

      const stripe = new THREE.Mesh(tGeo(new THREE.CylinderGeometry(0.056, 0.056, 0.32, 12)), redMat);
      stripe.position.set(FINISH_X + 0.12, GROUND_Y + 1.68, pz);
      trackGroup.add(stripe);
    }

    const ribbonMat = tMat(
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, side: THREE.DoubleSide })
    );
    const finishRibbon = new THREE.Mesh(tGeo(new THREE.PlaneGeometry(2.14, 0.14)), ribbonMat);
    finishRibbon.rotation.y = Math.PI * 0.5;
    finishRibbon.position.set(FINISH_X + 0.12, GROUND_Y + 0.92, 0.05);
    trackGroup.add(finishRibbon);

    scene.add(trackGroup);

    // ==================== BUILD EXACT 3D JOE & JORA IN BURLAP SACKS ====================
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const sharedResources = createSharedRobotFactoryResources(maxAniso);
    const joe: TugRobotRig = buildExactTugRobotRig('joe', maxAniso, sharedResources, costumeModeRef.current);
    const jora: TugRobotRig = buildExactTugRobotRig('jora', maxAniso, sharedResources, costumeModeRef.current);

    const ROBOT_SCALE = 0.72;
    joe.stageGroup.scale.setScalar(ROBOT_SCALE);
    jora.stageGroup.scale.setScalar(ROBOT_SCALE);

    const blueSackTex = createBurlapSackTexture(maxAniso, '#2563eb');
    const redSackTex = createBurlapSackTexture(maxAniso, '#e11d48');
    const blueSackMat = tMat(new THREE.MeshStandardMaterial({ map: blueSackTex, roughness: 0.88, metalness: 0.02 }));
    const redSackMat = tMat(new THREE.MeshStandardMaterial({ map: redSackTex, roughness: 0.88, metalness: 0.02 }));
    const rimMat = tMat(new THREE.MeshStandardMaterial({ color: 0xa17548, roughness: 0.9, metalness: 0.02 }));

    const joeSack = attachBurlapSackToRobot(joe, blueSackMat, rimMat, !isSoftwareGl);
    const joraSack = attachBurlapSackToRobot(jora, redSackMat, rimMat, !isSoftwareGl);

    joe.stageGroup.position.set(START_X, GROUND_Y, LANE_Z_BLUE);
    jora.stageGroup.position.set(START_X, GROUND_Y, LANE_Z_RED);
    scene.add(joe.stageGroup, jora.stageGroup);

    applyCostumeRef.current = (mode: RobotCostumeMode) => {
      joe.setCostumeMode(mode);
      jora.setCostumeMode(mode);
    };

    // ==================== SCHOOLYARD DUST PUFF PARTICLES ====================
    const DUST_COUNT = 26;
    const dustPos = new Float32Array(DUST_COUNT * 3);
    const dustSeeds = new Float32Array(DUST_COUNT * 3);
    for (let i = 0; i < DUST_COUNT; i++) {
      dustSeeds[i * 3] = i < DUST_COUNT / 2 ? -1 : 1;
      dustSeeds[i * 3 + 1] = ((i * 47) % 100) / 100;
      dustSeeds[i * 3 + 2] = ((i * 79) % 100) / 100;
    }
    const dustGeo = tGeo(new THREE.BufferGeometry());
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = tMat(
      new THREE.PointsMaterial({
        color: 0xfde68a,
        size: 0.14,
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
    let blueHopBurst = 0;
    let redHopBurst = 0;
    let blueHopPhase = 0;
    let redHopPhase = 0;
    let lastVisorUpdate = 0;
    let nextBlinkJoe = 2.0;
    let nextBlinkJora = 3.1;
    let blinkJoe = 0;
    let blinkJora = 0;

    const clock = new THREE.Clock();

    const poseHopper = (
      rig: TugRobotRig,
      sackGroup: THREE.Group,
      side: -1 | 1,
      t: number,
      dt: number,
      curPhase: TugMatchPhase,
      reaction: TugReaction,
      hopBurst: number,
      hopPhase: number,
      isWinner: boolean,
      worldX: number,
      laneZ: number
    ) => {
      const isPlaying = curPhase === 'playing';
      const isFinished = curPhase === 'finished';

      rig.stageGroup.position.set(worldX, GROUND_Y, laneZ);
      // Face right toward Finish Gate while angled 3/4 toward the classroom camera!
      const targetYaw = isFinished ? 0.15 : 1.08;
      rig.stageGroup.rotation.y = THREE.MathUtils.damp(rig.stageGroup.rotation.y, targetYaw, 8, dt);

      // Keep legs tucked inside the burlap sack so they never poke through the woven jute
      rig.leftLeg.rotation.set(0, 0, 0.06);
      rig.rightLeg.rotation.set(0, 0, -0.06);

      if (isFinished) {
        if (isWinner) {
          const bounce = Math.abs(Math.sin(t * 7)) * 0.2;
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, bounce, 10, dt);
          rig.robotRoot.rotation.set(0, 0, Math.sin(t * 7) * 0.08);
          rig.headGroup.rotation.set(-0.06, -0.1, Math.sin(t * 4) * 0.06);
          sackGroup.scale.set(1, 1, 1);
          rig.leftArm.shoulder.rotation.set(-2.55 + Math.sin(t * 9) * 0.18, 0.1, -0.35);
          rig.rightArm.shoulder.rotation.set(-2.55 - Math.sin(t * 9) * 0.18, -0.1, 0.35);
          rig.leftArm.elbow.rotation.set(-0.25, 0, 0);
          rig.rightArm.elbow.rotation.set(-0.25, 0, 0);
        } else {
          // Losing robot crying inside the burlap sack wiping eyes!
          const sob = -0.03 + Math.abs(Math.sin(t * 9.5)) * 0.025;
          rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, sob, 10, dt);
          rig.robotRoot.rotation.set(0.12, 0, Math.sin(t * 10) * 0.055);
          rig.headGroup.rotation.set(0.22 + Math.sin(t * 9.5) * 0.06, Math.sin(t * 6.5) * 0.1, Math.sin(t * 9.5) * 0.07);
          sackGroup.scale.set(1.03, 0.97, 1.03);
          const rub = Math.sin(t * 11) * 0.14;
          rig.leftArm.shoulder.rotation.set(-1.55 + rub, 0.42, 0.35);
          rig.rightArm.shoulder.rotation.set(-1.55 - rub, -0.42, -0.35);
          rig.leftArm.elbow.rotation.set(-1.05, 0, 0.25);
          rig.rightArm.elbow.rotation.set(-1.05, 0, -0.25);
        }
        return;
      }

      // Hands grip the burlap sack rim tightly!
      rig.leftArm.shoulder.rotation.set(-0.36, 0.18, -0.22);
      rig.rightArm.shoulder.rotation.set(-0.36, -0.18, 0.22);
      rig.leftArm.elbow.rotation.set(-0.55, 0, 0.28);
      rig.rightArm.elbow.rotation.set(-0.55, 0, -0.28);
      for (const f of [...rig.leftArm.hand.fingers, ...rig.rightArm.hand.fingers]) {
        f.rotation.x = THREE.MathUtils.damp(f.rotation.x, 0.85, 12, dt);
      }

      if (hopBurst > 0.06 && isPlaying) {
        // Bouncy parabolic sack hop!
        const hopSin = Math.abs(Math.sin(hopPhase));
        const hopHeight = hopSin * 0.44 * Math.max(0.65, hopBurst);
        const pitch = (hopSin - 0.35) * 0.28;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, hopHeight, 18, dt);
        rig.robotRoot.rotation.set(pitch, 0, Math.sin(hopPhase * 0.5) * 0.06);
        rig.headGroup.rotation.set(-0.1, -0.45, 0);
        // Cartoon squash-and-stretch on the burlap sack!
        const stretch = 1 + hopSin * 0.09;
        const squash = 1 / Math.sqrt(stretch);
        sackGroup.scale.set(squash, stretch, squash);
        rig.shadowPlaneMat.opacity = THREE.MathUtils.clamp(0.5 - hopHeight * 0.65, 0.12, 0.5);
      } else if (reaction === 'slip' && isPlaying) {
        // Comical wobble stumble inside the sack!
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, 0.02, 12, dt);
        rig.robotRoot.rotation.set(0.18, 0, Math.sin(t * 20) * 0.24);
        rig.headGroup.rotation.set(0.15, -0.35, Math.sin(t * 18) * 0.14);
        sackGroup.scale.set(1.06, 0.94, 1.06);
        rig.shadowPlaneMat.opacity = 0.5;
      } else {
        // Eager little warm-up bounce in the sack
        const idleHop = isPlaying ? Math.abs(Math.sin(t * 4.5 + side)) * 0.06 : Math.sin(t * 2.5 + side) * 0.015;
        rig.robotRoot.position.y = THREE.MathUtils.damp(rig.robotRoot.position.y, idleHop, 10, dt);
        rig.robotRoot.rotation.set(0.05, 0, 0);
        rig.headGroup.rotation.set(-0.06, -0.42 + Math.sin(t * 1.8) * 0.08, 0);
        sackGroup.scale.set(1, 1, 1);
        rig.shadowPlaneMat.opacity = 0.48;
      }

      for (let i = 0; i < rig.eqBarMeshes.length; i++) {
        const energy = hopBurst > 0.1 ? 1.25 + Math.sin(t * 18 + i) * 0.45 : 0.6 + Math.sin(t * 7 + i) * 0.2;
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
        blueHopBurst = Math.max(blueHopBurst, 1.0);
      }
      if (rProg > prevRedProg + 0.001 || rReact === 'cheer') {
        redHopBurst = Math.max(redHopBurst, 1.0);
      }
      if (curPhase === 'setup') {
        blueHopBurst = 0;
        redHopBurst = 0;
      }
      prevBlueProg = bProg;
      prevRedProg = rProg;

      blueHopBurst = Math.max(0, blueHopBurst - dt * 0.9);
      redHopBurst = Math.max(0, redHopBurst - dt * 0.9);
      blueHopPhase += dt * (blueHopBurst > 0.08 ? 11.5 : 2.5);
      redHopPhase += dt * (redHopBurst > 0.08 ? 11.5 : 2.5);

      const targetBlueX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.08, bProg);
      const targetRedX = THREE.MathUtils.lerp(START_X, FINISH_X - 0.08, rProg);
      smoothBlueX = THREE.MathUtils.damp(smoothBlueX, targetBlueX, 4.5, dt);
      smoothRedX = THREE.MathUtils.damp(smoothRedX, targetRedX, 4.5, dt);

      // Flutter finish ribbon (breaks upward if someone hits 100%)
      const crossedFinish = bProg >= 1 || rProg >= 1;
      finishRibbon.position.y = GROUND_Y + (crossedFinish ? 1.55 : 0.92 + Math.sin(t * 6) * 0.02);
      finishRibbon.rotation.z = Math.sin(t * 7) * (crossedFinish ? 0.25 : 0.04);

      poseHopper(
        joe,
        joeSack.sackGroup,
        -1,
        t,
        dt,
        curPhase,
        bReact,
        blueHopBurst,
        blueHopPhase,
        curPhase === 'finished' && (winSide === 'blue' || winSide === 'draw'),
        smoothBlueX,
        LANE_Z_BLUE
      );
      poseHopper(
        jora,
        joraSack.sackGroup,
        1,
        t,
        dt,
        curPhase,
        rReact,
        redHopBurst,
        redHopPhase,
        curPhase === 'finished' && (winSide === 'red' || winSide === 'draw'),
        smoothRedX,
        LANE_Z_RED
      );

      // Schoolyard dust puffs kicked up behind hopping sacks
      const showDust = blueHopBurst > 0.08 || redHopBurst > 0.08;
      dustPoints.visible = showDust;
      if (showDust) {
        const attr = dustGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < DUST_COUNT; i++) {
          const isBlueP = dustSeeds[i * 3] < 0;
          const burst = isBlueP ? blueHopBurst : redHopBurst;
          if (burst <= 0.08) {
            dustPos[i * 3] = 0;
            dustPos[i * 3 + 1] = -99;
            dustPos[i * 3 + 2] = 0;
          } else {
            const life = (t * 1.4 + dustSeeds[i * 3 + 2]) % 1;
            const baseX = isBlueP ? smoothBlueX : smoothRedX;
            const baseZ = isBlueP ? LANE_Z_BLUE : LANE_Z_RED;
            dustPos[i * 3] = baseX - 0.15 - life * 0.65;
            dustPos[i * 3 + 1] = GROUND_Y + 0.08 + life * 0.35;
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
            : blueHopBurst > 0.1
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
            : redHopBurst > 0.1
            ? 'happy'
            : rReact === 'slip'
            ? 'surprised'
            : curPhase === 'playing'
            ? 'serious'
            : 'smile';

        joe.visorController.render(blueHopBurst > 0.1 ? 0.7 : 0.2, blinkJoe, t, joeExpr, 0.25, -0.05);
        jora.visorController.render(redHopBurst > 0.1 ? 0.7 : 0.2, blinkJora, t, joraExpr, 0.25, -0.05);
        joe.chestPlateController.render(blueHopBurst > 0.1 ? 'speaking' : 'idle', blueHopBurst > 0.1 ? 0.85 : 0.25, t);
        jora.chestPlateController.render(redHopBurst > 0.1 ? 'speaking' : 'idle', redHopBurst > 0.1 ? 0.85 : 0.25, t);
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

      joeSack.dispose();
      joraSack.dispose();
      blueSackTex.dispose();
      redSackTex.dispose();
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
        Arena 3D Balap Karung JOE &amp; JORA (WebGL tidak tersedia)
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full relative" />;
};
