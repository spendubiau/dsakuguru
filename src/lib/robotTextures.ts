import * as THREE from 'three';
import kotaBuolHdStageUrl from '../assets/images/kota_buol_hd_stage_1797428866868.jpg';

export const SCHOOL_COURTYARD_IMAGE = kotaBuolHdStageUrl;

export type RobotCharacterId = 'joe' | 'jora';

export type VisorExpression =
  | 'normal'
  | 'happy'
  | 'wink'
  | 'curious'
  | 'speaking'
  | 'listening'
  | 'smile'
  | 'serious'
  | 'thinking'
  | 'surprised'
  | 'crying';

export type ChestNameplateMode = 'idle' | 'active' | 'speaking';

function drawChestNameplateCanvas(
  ctx: CanvasRenderingContext2D,
  character: RobotCharacterId,
  mode: ChestNameplateMode,
  speechAmp: number,
  time: number
): void {
  const isJora = character === 'jora';
  const isActive = mode === 'active' || mode === 'speaking';
  const isSpeaking = mode === 'speaking';

  const bg = ctx.createLinearGradient(0, 0, 0, 320);
  if (isJora) {
    bg.addColorStop(0, isSpeaking ? '#9d174d' : '#831843');
    bg.addColorStop(0.5, isSpeaking ? '#db2777' : '#be185d');
    bg.addColorStop(1, '#500724');
  } else {
    bg.addColorStop(0, isSpeaking ? '#1e3a8a' : '#0f2866');
    bg.addColorStop(0.5, isSpeaking ? '#2563eb' : '#1d4ed8');
    bg.addColorStop(1, '#091a45');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);

  const sheen = ctx.createRadialGradient(256, 40, 20, 256, 120, 320);
  sheen.addColorStop(
    0,
    isJora
      ? isSpeaking
        ? 'rgba(255, 228, 240, 0.42)'
        : 'rgba(255, 228, 240, 0.28)'
      : isSpeaking
      ? 'rgba(186, 230, 253, 0.38)'
      : 'rgba(186, 230, 253, 0.24)'
  );
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 512, 320);

  const drawRoundRect = (x: number, y: number, rw: number, rh: number, r: number) => {
    ctx.beginPath();
    ctx.roundRect(x, y, rw, rh, r);
  };

  // Outer signature border (brightens cleanly when this robot is the active speaker)
  ctx.strokeStyle = isSpeaking
    ? '#fde047'
    : isActive
    ? isJora
      ? '#fbcfe8'
      : '#7dd3fc'
    : isJora
    ? '#f9a8d4'
    : '#38bdf8';
  ctx.lineWidth = isActive ? 12 : 10;
  drawRoundRect(16, 16, 480, 288, 42);
  ctx.stroke();

  // Inner royal Buol gold border
  ctx.strokeStyle = isSpeaking ? '#fef08a' : '#fbbf24';
  ctx.lineWidth = isActive ? 6 : 5;
  drawRoundRect(30, 30, 452, 260, 30);
  ctx.stroke();

  const robotLabel = isJora ? 'JORA' : 'JOE';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (!isActive) {
    // Clean default state: ONLY the bold Robot Name centered in the nameplate
    ctx.font = '900 132px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.shadowColor = isJora ? 'rgba(244, 114, 182, 0.9)' : 'rgba(56, 189, 248, 0.9)';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f59e0b';
    ctx.strokeText(robotLabel, 256, 164);

    ctx.fillStyle = '#ffffff';
    ctx.fillText(robotLabel, 256, 164);
    ctx.shadowBlur = 0;
    return;
  }

  // Active speaker state: Bold name upper-center + Active Speaker Data Plate right underneath
  ctx.font = '900 112px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.shadowColor = isJora ? 'rgba(244, 114, 182, 0.95)' : 'rgba(56, 189, 248, 0.95)';
  ctx.shadowBlur = isSpeaking ? 22 : 16;
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#f59e0b';
  ctx.strokeText(robotLabel, 256, 114);

  ctx.fillStyle = '#ffffff';
  ctx.fillText(robotLabel, 256, 114);
  ctx.shadowBlur = 0;

  // Data plate strip directly below the robot name
  const stripX = 52;
  const stripY = 188;
  const stripW = 408;
  const stripH = 74;

  ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
  drawRoundRect(stripX, stripY, stripW, stripH, 16);
  ctx.fill();

  ctx.strokeStyle = isSpeaking
    ? '#34d399'
    : isJora
    ? '#f472b6'
    : '#38bdf8';
  ctx.lineWidth = 4;
  drawRoundRect(stripX, stripY, stripW, stripH, 16);
  ctx.stroke();

  // Mini live voice level bars flanking the status label
  const drawMiniBars = (startX: number) => {
    const barCount = 3;
    const barW = 7;
    const gap = 5;
    const centerY = stripY + stripH * 0.5;
    for (let i = 0; i < barCount; i++) {
      const wave = isSpeaking
        ? 0.35 +
          0.65 *
            Math.max(
              speechAmp,
              Math.abs(Math.sin(time * (7.5 + i * 2.1) + i * 1.1)) * (0.45 + speechAmp * 0.65)
            )
        : 0.28 + 0.16 * (i === 1 ? 1 : 0.4);
      const h = Math.max(10, Math.min(40, wave * 40));
      ctx.fillStyle = isSpeaking ? '#34d399' : isJora ? '#f9a8d4' : '#7dd3fc';
      drawRoundRect(startX + i * (barW + gap), centerY - h * 0.5, barW, h, 3);
      ctx.fill();
    }
  };

  drawMiniBars(stripX + 16);
  drawMiniBars(stripX + stripW - 16 - 31);

  ctx.font = '800 31px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = isSpeaking ? '#6ee7b7' : '#f8fafc';
  ctx.fillText(isSpeaking ? 'AKTIF BERBICARA' : 'PEMBICARA AKTIF', 256, stripY + stripH * 0.5 + 1);
}

/**
 * Dynamic 3D chest nameplate controller displaying the robot's name ("JOE" / "JORA")
 * and an integrated active-speaker data bar right beneath the name when active/speaking.
 */
export class ChestNameplateController {
  public readonly texture: THREE.CanvasTexture;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly character: RobotCharacterId;
  private lastMode: ChestNameplateMode | null = null;
  private lastRenderTime = -1;

  constructor(maxAnisotropy: number, character: RobotCharacterId = 'joe') {
    this.character = character;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 320;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
    this.render('idle', 0, 0);
  }

  public render(mode: ChestNameplateMode, speechAmp: number, time: number): void {
    if (mode !== 'speaking' && this.lastMode === mode) {
      return;
    }
    if (mode === 'speaking' && this.lastMode === 'speaking' && time - this.lastRenderTime < 0.055) {
      return;
    }
    this.lastMode = mode;
    this.lastRenderTime = time;
    drawChestNameplateCanvas(this.ctx, this.character, mode, speechAmp, time);
    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

/**
 * Creates a static procedural chest nameplate texture displaying the robot name ("JOE" or "JORA").
 */
export function createChestEmblemTexture(
  maxAnisotropy: number,
  character: RobotCharacterId = 'joe'
): THREE.CanvasTexture {
  const controller = new ChestNameplateController(maxAnisotropy, character);
  return controller.texture;
}

/**
 * Creates a soft radial contact shadow texture for grounding the holographic podium.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(3, 10, 28, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 24, 56, 0.36)');
  grad.addColorStop(1, 'rgba(6, 24, 56, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export type BuolFabricVariant = 'black_gold_sarung' | 'yellow_gold_tunic' | 'gold_sash';

/**
 * Generates crisp procedural Kabupaten Buol traditional woven songket/tenun textures
 * (geometric diamond bunga motifs, pucuk rebung borders, and fine silk thread grain)
 * for JOE & JORA's 3D Busana Adat Kabupaten Buol attire.
 */
export function createBuolSongketTexture(
  maxAnisotropy: number,
  variant: BuolFabricVariant
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'yellow_gold_tunic') {
    const bg = ctx.createLinearGradient(0, 0, 512, 512);
    bg.addColorStop(0, '#facc15');
    bg.addColorStop(0.5, '#eab308');
    bg.addColorStop(1, '#ca8a04');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle silk satin weave cross-hatch
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 512; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
    }

    // Delicate gold-brocade diamond scatter
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.52)';
    ctx.fillStyle = 'rgba(180, 83, 9, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 32; y < 440; y += 64) {
      for (let x = (y % 128 === 32 ? 32 : 64); x < 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y - 12);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x, y + 12);
        ctx.lineTo(x - 12, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Bottom royal black-and-gold woven hem border
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 442, 512, 70);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 442, 512, 8);
    ctx.fillRect(0, 496, 512, 8);

    // Gold pucuk rebung zigzag inside hem band
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      ctx.moveTo(x, 490);
      ctx.lineTo(x + 16, 456);
      ctx.lineTo(x + 32, 490);
    }
    ctx.stroke();
  } else if (variant === 'gold_sash') {
    // Black-velvet base with dense metallic gold Buol tenun stripes & diamonds
    ctx.fillStyle = '#141418';
    ctx.fillRect(0, 0, 512, 512);

    // Outer rich gold piping bands
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 0, 512, 34);
    ctx.fillRect(0, 478, 512, 34);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 42, 512, 10);
    ctx.fillRect(0, 460, 512, 10);

    // Repeating royal Buol gold lozenges along the sash length
    for (let x = 32; x < 512; x += 64) {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(x, 120);
      ctx.lineTo(x + 26, 256);
      ctx.lineTo(x, 392);
      ctx.lineTo(x - 26, 256);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.moveTo(x, 168);
      ctx.lineTo(x + 14, 256);
      ctx.lineTo(x, 344);
      ctx.lineTo(x - 14, 256);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(x, 256, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 'black_gold_sarung': Deep jet-black Buol velvet fabric with vibrant golden songket motifs
    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#040406');
    bg.addColorStop(0.5, '#020203');
    bg.addColorStop(1, '#050405');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);

    // Very subtle dark woven silk thread texture (keeps black deep and un-faded)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.022)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 512; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    // Upper waist gold border
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 10, 512, 12);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 26, 512, 5);

    // Crisp golden songket floral-diamond motifs popping against deep jet-black
    for (let y = 96; y <= 330; y += 78) {
      for (let x = (y % 156 === 96 ? 32 : 64); x < 512; x += 64) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 16, y);
        ctx.lineTo(x, y + 16);
        ctx.lineTo(x - 16, y);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(x, y, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Iconic lower horizontal Buol golden songket hem band + pucuk rebung
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 392, 512, 10);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 408, 512, 5);

    ctx.fillStyle = '#fbbf24';
    for (let x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 476);
      ctx.lineTo(x + 16, 422);
      ctx.lineTo(x + 32, 476);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#030305';
      ctx.beginPath();
      ctx.moveTo(x + 6, 470);
      ctx.lineTo(x + 16, 438);
      ctx.lineTo(x + 26, 470);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
    }

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, 482, 512, 14);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 500, 512, 6);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Expressive Modern Cute 3D Visor Face Renderer supporting both JOE (sapphire-cyan)
 * and JORA (rose-pink with cute feminine eyelashes & pastel pink sparkle eyes).
 */
export class VisorFaceController {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly isJora: boolean;

  constructor(maxAnisotropy: number, character: RobotCharacterId = 'joe') {
    this.isJora = character === 'jora';
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 512;
    this.ctx = this.canvas.getContext('2d')!;

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;

    this.render(0, 0, 0, 'normal', 0, 0);
  }

  private drawExpressiveEye(
    cx: number,
    cy: number,
    blink: number,
    gazeX: number,
    gazeY: number,
    style:
      | 'open'
      | 'happy'
      | 'curious'
      | 'smile_talk'
      | 'serious'
      | 'thinking_left'
      | 'thinking_right'
      | 'crying',
    isRight: boolean,
    time = 0
  ): void {
    const ctx = this.ctx;
    ctx.save();

    if (style === 'happy') {
      ctx.shadowColor = this.isJora ? '#f472b6' : '#38bdf8';
      ctx.shadowBlur = 22;
      ctx.strokeStyle = this.isJora ? '#fff0f7' : '#e0f7ff';
      ctx.lineWidth = 17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy + 14, 42, Math.PI * 1.14, Math.PI * 1.86);
      ctx.stroke();

      ctx.strokeStyle = this.isJora ? '#f9a8d4' : '#7dd3fc';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cx, cy + 14, 42, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (style === 'crying') {
      // Big watery shimmering crying eyes brimming with glowing aqua tears!
      const wobble = Math.sin(time * 13 + (isRight ? 0.6 : 0)) * 2.5;
      const eyeW = 54;
      const eyeH = 56 + wobble * 0.4;

      ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
      ctx.shadowBlur = 22;

      const scleraGrad = ctx.createLinearGradient(cx, cy - eyeH, cx, cy + eyeH);
      scleraGrad.addColorStop(0, '#ffffff');
      scleraGrad.addColorStop(0.55, '#e0f2fe');
      scleraGrad.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = scleraGrad;

      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, eyeW - 2, eyeH - 2, 0, 0, Math.PI * 2);
      ctx.clip();

      // Trembling puppy-dog iris looking slightly inward/downward
      const px = cx + (isRight ? -6 : 6) + Math.sin(time * 11) * 2.5;
      const py = cy + 9 + Math.cos(time * 10) * 2;
      const irisGrad = ctx.createRadialGradient(px, py - 3, 5, px, py, 33);
      if (this.isJora) {
        irisGrad.addColorStop(0, '#500724');
        irisGrad.addColorStop(0.55, '#be185d');
        irisGrad.addColorStop(0.85, '#ec4899');
        irisGrad.addColorStop(1, '#bae6fd');
      } else {
        irisGrad.addColorStop(0, '#0c2766');
        irisGrad.addColorStop(0.55, '#1d4ed8');
        irisGrad.addColorStop(0.85, '#0284c7');
        irisGrad.addColorStop(1, '#bae6fd');
      }
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(px, py, 33, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.isJora ? '#270516' : '#071330';
      ctx.beginPath();
      ctx.arc(px, py, 18, 0, Math.PI * 2);
      ctx.fill();

      // Extra big shimmering watery specular highlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px - 11, py - 12, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px + 12, py - 5, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px - 4, py + 13, 5.4, 0, Math.PI * 2);
      ctx.fill();

      // Glowing turquoise tear pool trembling across the lower lid!
      const poolRise = 18 + Math.sin(time * 9 + (isRight ? 1.1 : 0)) * 4;
      const tearPoolGrad = ctx.createLinearGradient(cx, cy + eyeH - poolRise - 10, cx, cy + eyeH + 6);
      tearPoolGrad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
      tearPoolGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.92)');
      tearPoolGrad.addColorStop(1, 'rgba(14, 165, 233, 0.95)');
      ctx.fillStyle = tearPoolGrad;
      ctx.beginPath();
      ctx.moveTo(cx - eyeW - 4, cy + eyeH + 10);
      ctx.lineTo(cx - eyeW - 4, cy + eyeH - poolRise);
      ctx.quadraticCurveTo(
        cx,
        cy + eyeH - poolRise - 9 + Math.sin(time * 14) * 3,
        cx + eyeW + 4,
        cy + eyeH - poolRise
      );
      ctx.lineTo(cx + eyeW + 4, cy + eyeH + 10);
      ctx.closePath();
      ctx.fill();

      // Sad slanted outer-drooping upper lid
      ctx.fillStyle = this.isJora ? '#2d0620' : '#061436';
      ctx.beginPath();
      if (isRight) {
        ctx.moveTo(cx - eyeW - 8, cy - eyeH - 8);
        ctx.lineTo(cx + eyeW + 8, cy - eyeH - 8);
        ctx.lineTo(cx + eyeW + 8, cy - eyeH * 0.22);
        ctx.lineTo(cx - eyeW - 8, cy - eyeH * 0.62);
      } else {
        ctx.moveTo(cx - eyeW - 8, cy - eyeH - 8);
        ctx.lineTo(cx + eyeW + 8, cy - eyeH - 8);
        ctx.lineTo(cx + eyeW + 8, cy - eyeH * 0.62);
        ctx.lineTo(cx - eyeW - 8, cy - eyeH * 0.22);
      }
      ctx.closePath();
      ctx.fill();

      ctx.restore();

      // Crisp aqua eye outline
      ctx.save();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 4, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const openScale = Math.max(0.06, 1 - blink * 0.94);
    const eyeW = style === 'serious' ? 52 : 54;
    const baseEyeH =
      style === 'curious' && isRight
        ? 66
        : style === 'serious'
        ? 49
        : style === 'thinking_left'
        ? 46
        : style === 'thinking_right'
        ? 64
        : 60;
    const eyeH = baseEyeH * openScale;

    ctx.shadowColor = this.isJora ? 'rgba(244, 114, 182, 0.85)' : 'rgba(56, 189, 248, 0.85)';
    ctx.shadowBlur = style === 'serious' ? 18 : 24;

    const scleraGrad = ctx.createLinearGradient(cx, cy - eyeH, cx, cy + eyeH);
    scleraGrad.addColorStop(0, '#ffffff');
    scleraGrad.addColorStop(0.75, this.isJora ? '#fdf2f8' : '#e0f2fe');
    scleraGrad.addColorStop(1, this.isJora ? '#fbcfe8' : '#bae6fd');
    ctx.fillStyle = scleraGrad;

    ctx.beginPath();
    ctx.ellipse(cx, cy, eyeW, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, eyeW - 2, Math.max(2, eyeH - 2), 0, 0, Math.PI * 2);
    ctx.clip();

    if (openScale > 0.22) {
      const effGazeX =
        style === 'thinking_left' || style === 'thinking_right'
          ? Math.max(-1, Math.min(1, gazeX * 0.4 + 0.58))
          : gazeX;
      const effGazeY =
        style === 'thinking_left' || style === 'thinking_right'
          ? Math.max(-1, Math.min(1, gazeY * 0.35 - 0.58))
          : gazeY;
      const px = cx + effGazeX * 15;
      const py = cy + effGazeY * 11;

      const irisRadius = style === 'serious' ? 29 : 33;
      const pupilRadius = style === 'serious' ? 16 : 19;

      const irisGrad = ctx.createRadialGradient(px, py - 4, 6, px, py, irisRadius);
      if (this.isJora) {
        irisGrad.addColorStop(0, '#500724');
        irisGrad.addColorStop(0.52, '#be185d');
        irisGrad.addColorStop(0.84, '#ec4899');
        irisGrad.addColorStop(1, '#f9a8d4');
      } else {
        irisGrad.addColorStop(0, '#0c2766');
        irisGrad.addColorStop(0.55, '#1d4ed8');
        irisGrad.addColorStop(0.85, '#0284c7');
        irisGrad.addColorStop(1, '#38bdf8');
      }
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(px, py, irisRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.isJora ? '#270516' : '#071330';
      ctx.beginPath();
      ctx.arc(px, py, pupilRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.isJora
        ? 'rgba(251, 207, 232, 0.62)'
        : 'rgba(125, 211, 252, 0.55)';
      ctx.beginPath();
      ctx.ellipse(px, py + irisRadius * 0.52, irisRadius * 0.52, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp primary & secondary catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px - 10, py - 11, style === 'smile_talk' ? 10.5 : 9.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px + 10, py + 7, style === 'smile_talk' ? 5.2 : 4.3, 0, Math.PI * 2);
      ctx.fill();

      // Serious expression: focused slanted upper eyelid cover angled inward toward nose bridge
      if (style === 'serious') {
        ctx.fillStyle = this.isJora ? '#2c071d' : '#071538';
        ctx.beginPath();
        if (isRight) {
          ctx.moveTo(cx - eyeW - 8, cy - eyeH - 8);
          ctx.lineTo(cx + eyeW + 8, cy - eyeH - 8);
          ctx.lineTo(cx + eyeW + 8, cy - eyeH * 0.52);
          ctx.lineTo(cx - eyeW - 8, cy - eyeH * 0.14);
        } else {
          ctx.moveTo(cx - eyeW - 8, cy - eyeH - 8);
          ctx.lineTo(cx + eyeW + 8, cy - eyeH - 8);
          ctx.lineTo(cx + eyeW + 8, cy - eyeH * 0.14);
          ctx.lineTo(cx - eyeW - 8, cy - eyeH * 0.52);
        }
        ctx.closePath();
        ctx.fill();
      }

      // Thinking expression: contemplative flat upper lid on left eye
      if (style === 'thinking_left') {
        ctx.fillStyle = this.isJora ? '#310921' : '#08183e';
        ctx.fillRect(cx - eyeW - 6, cy - eyeH - 6, eyeW * 2 + 12, eyeH * 0.44 + 6);
      }

      // Smiling-while-talking expression: warm curved lower cheek lid lifting gently under the eye
      if (style === 'smile_talk') {
        ctx.fillStyle = this.isJora ? '#3a0b27' : '#091d4a';
        ctx.beginPath();
        ctx.ellipse(cx, cy + eyeH * 1.18, eyeW * 1.05, eyeH * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    // Eyelid rim (+ cute feminine lashes on outer corners for JORA)
    ctx.save();
    ctx.strokeStyle =
      blink > 0.72
        ? this.isJora
          ? '#f9a8d4'
          : '#7dd3fc'
        : this.isJora
        ? 'rgba(244, 114, 182, 0.85)'
        : 'rgba(56, 189, 248, 0.75)';
    ctx.lineWidth = blink > 0.72 ? 6 : 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, eyeW, Math.max(3, eyeH), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp angled upper lid accent line for serious focus
    if (style === 'serious' && openScale > 0.35) {
      ctx.strokeStyle = this.isJora ? '#f9a8d4' : '#7dd3fc';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isRight) {
        ctx.moveTo(cx - eyeW + 2, cy - eyeH * 0.14);
        ctx.lineTo(cx + eyeW - 2, cy - eyeH * 0.52);
      } else {
        ctx.moveTo(cx - eyeW + 2, cy - eyeH * 0.52);
        ctx.lineTo(cx + eyeW - 2, cy - eyeH * 0.14);
      }
      ctx.stroke();
    }

    if (this.isJora && openScale > 0.35) {
      const dir = isRight ? 1 : -1;
      ctx.strokeStyle = '#fbcfe8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      // 2 delicate upward outer lashes
      ctx.beginPath();
      ctx.moveTo(cx + dir * (eyeW - 6), cy - eyeH * 0.42);
      ctx.lineTo(cx + dir * (eyeW + 14), cy - eyeH * 0.68);
      ctx.stroke();

      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(cx + dir * (eyeW - 1), cy - eyeH * 0.14);
      ctx.lineTo(cx + dir * (eyeW + 15), cy - eyeH * 0.32);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawEyebrows(
    expression: VisorExpression,
    mouthOpen: number,
    gazeY: number
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = this.isJora ? '#fbcfe8' : '#93c5fd';
    ctx.shadowColor = this.isJora
      ? 'rgba(244, 114, 182, 0.7)'
      : 'rgba(56, 189, 248, 0.65)';
    ctx.shadowBlur = 10;
    ctx.lineWidth =
      expression === 'serious' ? (this.isJora ? 10 : 12) : this.isJora ? 8.5 : 10;
    ctx.lineCap = 'round';

    if (expression === 'serious') {
      // Firm, focused inward-slanted eyebrows (dignified & authoritative)
      const stress = mouthOpen * 3;
      ctx.beginPath();
      ctx.moveTo(122, 142 - stress);
      ctx.quadraticCurveTo(176, 148, 224, 165);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(288, 165);
      ctx.quadraticCurveTo(336, 148, 390, 142 - stress);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expression === 'thinking') {
      // Classic contemplative asymmetric eyebrows: left brow flat/lowered, right brow raised high
      ctx.beginPath();
      ctx.moveTo(124, 158);
      ctx.quadraticCurveTo(174, 152, 220, 157);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(292, 134);
      ctx.quadraticCurveTo(340, 112, 388, 136);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (expression === 'crying') {
      // Classic sad drooping outer / upturned inner crying eyebrows (/ \)
      ctx.strokeStyle = '#bae6fd';
      ctx.beginPath();
      ctx.moveTo(116, 166);
      ctx.quadraticCurveTo(172, 150, 224, 130);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(288, 130);
      ctx.quadraticCurveTo(340, 150, 396, 166);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const lift =
      expression === 'happy' || expression === 'wink' || expression === 'smile'
        ? -14 - mouthOpen * 5
        : expression === 'speaking'
        ? -6 - mouthOpen * 9
        : expression === 'surprised'
        ? -26
        : expression === 'listening'
        ? -5
        : gazeY * 5;

    ctx.beginPath();
    ctx.moveTo(126, 148 + lift);
    ctx.quadraticCurveTo(174, 130 + lift, 218, 146 + lift);
    ctx.stroke();

    const rightExtra = expression === 'curious' ? -12 : expression === 'wink' ? -8 : 0;
    ctx.beginPath();
    ctx.moveTo(294, 146 + lift + rightExtra);
    ctx.quadraticCurveTo(338, 130 + lift + rightExtra, 386, 148 + lift + rightExtra);
    ctx.stroke();

    ctx.restore();
  }

  private drawSmilingAndTalkingMouth(
    mouthOpen: number,
    time: number,
    expression: VisorExpression
  ): void {
    const ctx = this.ctx;
    const cx = 256;
    const cy = 342;
    const isHappy = expression === 'happy' || expression === 'wink' || expression === 'smile';
    const isSerious = expression === 'serious';
    const isThinking = expression === 'thinking';
    const isSurprised = expression === 'surprised';
    const isCrying = expression === 'crying';

    ctx.save();

    if (isCrying) {
      // Adorable quivering sad wailing mouth ("Huwaaa!") pulsing with sobs!
      const sob = 0.5 + 0.5 * Math.sin(time * 9.5);
      const halfW = 46 + sob * 14;
      const topY = cy - 4 - sob * 4;
      const botY = cy + 26 + sob * 18;

      ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
      ctx.shadowBlur = 14;

      ctx.fillStyle = '#4c1028';
      ctx.beginPath();
      ctx.moveTo(cx - halfW, botY);
      ctx.quadraticCurveTo(cx, topY - 12, cx + halfW, botY);
      ctx.quadraticCurveTo(cx, botY + 12 + Math.sin(time * 18) * 3, cx - halfW, botY);
      ctx.closePath();
      ctx.fill();

      // Cute trembling pink tongue inside wailing mouth
      ctx.save();
      ctx.clip();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(cx, botY + 3, halfW * 0.52, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = this.isJora ? '#f9a8d4' : '#93c5fd';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - halfW, botY);
      ctx.quadraticCurveTo(cx, topY - 12, cx + halfW, botY);
      ctx.quadraticCurveTo(cx, botY + 12 + Math.sin(time * 18) * 3, cx - halfW, botY);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (isSurprised) {
      // Cute comical wide "O" gasp mouth!
      const gaspPulse = 1 + Math.sin(time * 16) * 0.08;
      ctx.shadowColor = 'rgba(251, 113, 133, 0.7)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#5c142a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 23 * gaspPulse, 30 * gaspPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 26, 13 * gaspPulse, 9 * gaspPulse, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = this.isJora ? '#f9a8d4' : '#fda4af';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 12, 23 * gaspPulse, 30 * gaspPulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (mouthOpen < 0.05) {
      if (isSerious) {
        // Composed, dignified, straight-earnest closed mouth
        ctx.shadowColor = this.isJora ? 'rgba(244, 114, 182, 0.4)' : 'rgba(56, 189, 248, 0.4)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = this.isJora ? '#f472b6' : '#93c5fd';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 54, cy + 4);
        ctx.quadraticCurveTo(cx, cy + 1, cx + 54, cy + 4);
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (isThinking) {
        // Iconic cute contemplative slightly offset wavy/pursed mouth ("hmm...")
        ctx.shadowColor = this.isJora ? 'rgba(244, 114, 182, 0.45)' : 'rgba(56, 189, 248, 0.45)';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = this.isJora ? '#f472b6' : '#fda4af';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 34, cy + 6);
        ctx.bezierCurveTo(cx - 8, cy - 5, cx + 18, cy + 14, cx + 48, cy - 2);
        ctx.stroke();
        ctx.restore();
        return;
      }

      const smileWidth = isHappy ? 80 : 66;
      const smileDepth = isHappy ? 40 : 26;

      ctx.shadowColor = 'rgba(251, 113, 133, 0.55)';
      ctx.shadowBlur = 14;

      if (isHappy) {
        ctx.fillStyle = '#7f1d38';
        ctx.beginPath();
        ctx.moveTo(cx - smileWidth, cy - 8);
        ctx.quadraticCurveTo(cx, cy + 8, cx + smileWidth, cy - 8);
        ctx.quadraticCurveTo(cx, cy + smileDepth * 1.55, cx - smileWidth, cy - 8);
        ctx.closePath();
        ctx.fill();

        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#fff9f5';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 3, smileWidth * 0.86, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 33, 35, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = this.isJora ? '#f9a8d4' : '#fda4af';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - smileWidth, cy - 8);
        ctx.quadraticCurveTo(cx, cy + 8, cx + smileWidth, cy - 8);
        ctx.quadraticCurveTo(cx, cy + smileDepth * 1.55, cx - smileWidth, cy - 8);
        ctx.stroke();
      } else {
        ctx.strokeStyle = this.isJora ? '#f472b6' : '#fda4af';
        ctx.lineWidth = 11;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - smileWidth, cy - 4);
        ctx.quadraticCurveTo(cx, cy + smileDepth, cx + smileWidth, cy - 4);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffe4e6';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - smileWidth * 0.72, cy + 2);
        ctx.quadraticCurveTo(cx, cy + smileDepth * 0.78, cx + smileWidth * 0.72, cy + 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx - 26, cy + smileDepth * 0.72 + 7);
        ctx.quadraticCurveTo(
          cx,
          cy + smileDepth * 0.72 + 12,
          cx + 26,
          cy + smileDepth * 0.72 + 7
        );
        ctx.stroke();
      }
    } else {
      const vowelMod = Math.sin(time * 14.5) * 0.16 * mouthOpen;
      const baseHalfW = isSerious ? 48 : isThinking ? 38 : isHappy ? 62 : 54;
      const halfW = baseHalfW + mouthOpen * (isThinking ? 14 : 22) - vowelMod * 20;
      const openH =
        (isSerious ? 12 : isThinking ? 16 : 18) +
        mouthOpen * (isSerious ? 38 : isThinking ? 40 : 56) +
        vowelMod * 11;
      const mouthCenterX = isThinking ? cx + 6 : cx;
      const cornerLift = isHappy ? -12 : isSerious ? 2 : isThinking ? -1 : -6;
      const topArch = isHappy ? cy - 2 + mouthOpen * 6 : isSerious ? cy - 4 : cy - 14 + mouthOpen * 4;

      ctx.shadowColor = isSerious
        ? this.isJora
          ? 'rgba(244, 114, 182, 0.45)'
          : 'rgba(56, 189, 248, 0.45)'
        : 'rgba(251, 113, 133, 0.6)';
      ctx.shadowBlur = 15;

      const drawMouthPath = () => {
        ctx.beginPath();
        ctx.moveTo(mouthCenterX - halfW, cy + cornerLift);
        ctx.quadraticCurveTo(mouthCenterX, topArch, mouthCenterX + halfW, cy + cornerLift);
        ctx.quadraticCurveTo(
          mouthCenterX + halfW * (isSerious ? 0.85 : 0.75),
          cy + openH,
          mouthCenterX,
          cy + openH
        );
        ctx.quadraticCurveTo(
          mouthCenterX - halfW * (isSerious ? 0.85 : 0.75),
          cy + openH,
          mouthCenterX - halfW,
          cy + cornerLift
        );
        ctx.closePath();
      };

      drawMouthPath();
      ctx.fillStyle = isSerious ? '#3a1126' : '#5c142a';
      ctx.fill();

      ctx.save();
      ctx.shadowBlur = 0;
      drawMouthPath();
      ctx.clip();

      ctx.fillStyle = '#fff9f5';
      ctx.beginPath();
      ctx.ellipse(
        mouthCenterX,
        cy + cornerLift - 1,
        halfW * 0.78,
        Math.min(16, 8 + openH * 0.15),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      ctx.fillStyle = isSerious ? '#e11d48' : '#fb7185';
      ctx.beginPath();
      ctx.ellipse(
        mouthCenterX,
        cy + openH * 0.86,
        halfW * 0.54,
        Math.max(9, openH * 0.32),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();

      drawMouthPath();
      ctx.strokeStyle = isSerious
        ? this.isJora
          ? '#f472b6'
          : '#93c5fd'
        : this.isJora
        ? '#f9a8d4'
        : '#fda4af';
      ctx.lineWidth = 8.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 241, 242, 0.75)';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mouthCenterX - halfW * 0.34, cy + openH - 2);
      ctx.quadraticCurveTo(
        mouthCenterX,
        cy + openH + 3,
        mouthCenterX + halfW * 0.34,
        cy + openH - 2
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawSparkleStar(cx: number, cy: number, size: number, alpha: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = this.isJora
      ? `rgba(254, 240, 138, ${alpha})`
      : `rgba(224, 242, 254, ${alpha})`;
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const aMid = a + Math.PI / 4;
      const x1 = Math.cos(a) * size;
      const y1 = Math.sin(a) * size;
      const x2 = Math.cos(aMid) * size * 0.28;
      const y2 = Math.sin(aMid) * size * 0.28;
      if (i === 0) ctx.moveTo(x1, y1);
      else ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  public render(
    mouthOpen: number,
    blink: number,
    time: number,
    expression: VisorExpression = 'normal',
    gazeX = 0,
    gazeY = 0
  ): void {
    const ctx = this.ctx;
    const w = 512;
    const h = 512;

    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.44, 24, w * 0.5, h * 0.5, 265);
    if (this.isJora) {
      if (expression === 'serious') {
        bgGrad.addColorStop(0, '#440e2d');
        bgGrad.addColorStop(0.58, '#28071b');
        bgGrad.addColorStop(1, '#14030e');
      } else {
        bgGrad.addColorStop(0, '#5a1339');
        bgGrad.addColorStop(0.58, '#360a24');
        bgGrad.addColorStop(1, '#1d0515');
      }
    } else {
      if (expression === 'serious') {
        bgGrad.addColorStop(0, '#0a2154');
        bgGrad.addColorStop(0.58, '#061436');
        bgGrad.addColorStop(1, '#030a1f');
      } else {
        bgGrad.addColorStop(0, '#0f2d6e');
        bgGrad.addColorStop(0.58, '#091b45');
        bgGrad.addColorStop(1, '#050f29');
      }
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = this.isJora
      ? 'rgba(244, 114, 182, 0.04)'
      : 'rgba(56, 189, 248, 0.035)';
    const scanOffset = (time * 26) % 14;
    for (let y = scanOffset; y < h; y += 14) {
      ctx.fillRect(0, y, w, 2);
    }

    const baseBlush = this.isJora ? 0.34 : 0.24;
    const blushAlpha =
      expression === 'serious'
        ? baseBlush * 0.2
        : expression === 'thinking'
        ? baseBlush * 0.55
        : expression === 'happy' || expression === 'wink' || expression === 'smile'
        ? baseBlush + 0.22
        : expression === 'speaking'
        ? baseBlush + 0.06 + mouthOpen * 0.1
        : baseBlush;

    const drawCheekBlush = (cx: number, cy: number) => {
      const cheekGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44);
      cheekGrad.addColorStop(0, `rgba(251, 113, 133, ${blushAlpha})`);
      cheekGrad.addColorStop(0.65, `rgba(244, 114, 182, ${blushAlpha * 0.4})`);
      cheekGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = cheekGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCheekBlush(116, 294);
    drawCheekBlush(396, 294);

    this.drawEyebrows(expression, mouthOpen, gazeY);

    type EyeStyle =
      | 'open'
      | 'happy'
      | 'curious'
      | 'smile_talk'
      | 'serious'
      | 'thinking_left'
      | 'thinking_right'
      | 'crying';

    let leftEyeStyle: EyeStyle = 'open';
    let rightEyeStyle: EyeStyle = 'open';

    if (expression === 'happy') {
      leftEyeStyle = 'happy';
      rightEyeStyle = 'happy';
    } else if (expression === 'crying') {
      leftEyeStyle = 'crying';
      rightEyeStyle = 'crying';
    } else if (expression === 'wink') {
      leftEyeStyle = 'happy';
      rightEyeStyle = 'open';
    } else if (expression === 'smile') {
      // Radiant happy ^ ^ eyes during smile pauses; sparkling upturned smiling eyes while talking!
      const smileEye: EyeStyle = mouthOpen < 0.08 ? 'happy' : 'smile_talk';
      leftEyeStyle = smileEye;
      rightEyeStyle = smileEye;
    } else if (expression === 'serious') {
      leftEyeStyle = 'serious';
      rightEyeStyle = 'serious';
    } else if (expression === 'thinking') {
      leftEyeStyle = 'thinking_left';
      rightEyeStyle = 'thinking_right';
    } else if (expression === 'surprised') {
      leftEyeStyle = 'curious';
      rightEyeStyle = 'curious';
    } else if (expression === 'curious') {
      leftEyeStyle = 'curious';
      rightEyeStyle = 'curious';
    }

    this.drawExpressiveEye(174, 224, blink, gazeX, gazeY, leftEyeStyle, false, time);
    this.drawExpressiveEye(338, 224, blink, gazeX, gazeY, rightEyeStyle, true, time);

    // Subtle animated mood accents on visor
    if (expression === 'crying') {
      // Animated cascading anime tear streams & falling glossy aqua droplets down both cheeks!
      ctx.save();
      const drawTearStream = (eyeX: number, dir: -1 | 1) => {
        const streamGrad = ctx.createLinearGradient(eyeX, 272, eyeX, 456);
        streamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.92)');
        streamGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.85)');
        streamGrad.addColorStop(1, 'rgba(14, 165, 233, 0.12)');
        ctx.fillStyle = streamGrad;
        ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
        ctx.shadowBlur = 12;

        // Wavy shimmering tear waterfall stream
        const wave = Math.sin(time * 12 + dir) * 4;
        ctx.beginPath();
        ctx.moveTo(eyeX - 18, 272);
        ctx.bezierCurveTo(eyeX - 24 + wave, 330, eyeX - 20 - wave, 390, eyeX - 14 + dir * 10, 452);
        ctx.lineTo(eyeX + 14 + dir * 10, 452);
        ctx.bezierCurveTo(eyeX + 20 - wave, 390, eyeX + 24 + wave, 330, eyeX + 18, 272);
        ctx.closePath();
        ctx.fill();

        // 3 animated falling glossy teardrop beads sliding down the stream!
        for (let d = 0; d < 3; d++) {
          const cycle = (time * 1.65 + d * 0.33 + (dir < 0 ? 0 : 0.17)) % 1;
          const dropX = eyeX + dir * (16 + cycle * 24) + Math.sin(time * 9 + d) * 3;
          const dropY = 276 + cycle * 165;
          const dropSize = 9.5 + (1 - cycle) * 4;

          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath();
          ctx.moveTo(dropX, dropY - dropSize * 1.45);
          ctx.bezierCurveTo(
            dropX + dropSize,
            dropY - dropSize * 0.2,
            dropX + dropSize,
            dropY + dropSize,
            dropX,
            dropY + dropSize
          );
          ctx.bezierCurveTo(
            dropX - dropSize,
            dropY + dropSize,
            dropX - dropSize,
            dropY - dropSize * 0.2,
            dropX,
            dropY - dropSize * 1.45
          );
          ctx.closePath();
          ctx.fill();
        }
      };

      drawTearStream(164, -1);
      drawTearStream(348, 1);
      ctx.restore();
    } else if (expression === 'surprised') {
      // Comical golden shock exclamation burst & sparkles!
      const pop = 0.85 + 0.18 * Math.sin(time * 18);
      this.drawSparkleStar(86, 148, 15 * pop, 0.95);
      this.drawSparkleStar(426, 148, 15 * pop, 0.95);
      ctx.save();
      ctx.font = '900 44px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#fde047';
      ctx.shadowColor = 'rgba(250, 204, 21, 0.85)';
      ctx.shadowBlur = 14;
      ctx.textAlign = 'center';
      ctx.fillText('!', 426, 112 + Math.sin(time * 20) * 4);
      ctx.fillText('!', 86, 112 - Math.sin(time * 20) * 4);
      ctx.restore();
    } else if (expression === 'smile' || expression === 'happy') {
      const twinkle = 0.65 + 0.35 * Math.sin(time * 6.0);
      this.drawSparkleStar(94, 174, 11 * twinkle, 0.85 * twinkle);
      this.drawSparkleStar(418, 174, 11 * (1.3 - twinkle * 0.4), 0.8);
    } else if (expression === 'thinking') {
      // Animated glowing thought bubbles (• • •) floating near upper-right temple
      const dots = [
        { x: 404, y: 126, r: 5.5, phase: 0 },
        { x: 423, y: 108, r: 7.2, phase: 1.1 },
        { x: 444, y: 88, r: 9.0, phase: 2.2 },
      ];
      ctx.save();
      ctx.shadowColor = this.isJora ? '#f472b6' : '#38bdf8';
      ctx.shadowBlur = 12;
      for (const d of dots) {
        const pulse = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(time * 4.5 - d.phase));
        ctx.fillStyle = this.isJora
          ? `rgba(251, 207, 232, ${pulse})`
          : `rgba(186, 230, 253, ${pulse})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y + Math.sin(time * 3.0 + d.phase) * 2.5, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.fillStyle = this.isJora
      ? 'rgba(251, 207, 232, 0.32)'
      : 'rgba(186, 230, 253, 0.28)';
    ctx.beginPath();
    ctx.ellipse(256, 282, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    this.drawSmilingAndTalkingMouth(mouthOpen, time, expression);

    const gloss = ctx.createLinearGradient(50, 20, 260, 180);
    gloss.addColorStop(0, this.isJora ? 'rgba(255, 240, 247, 0.24)' : 'rgba(224, 242, 254, 0.22)');
    gloss.addColorStop(0.55, 'rgba(255, 255, 255, 0.04)');
    gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gloss;
    ctx.beginPath();
    ctx.ellipse(175, 92, 155, 58, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = this.isJora
      ? 'rgba(244, 114, 182, 0.62)'
      : 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.5, w * 0.465, h * 0.465, 0, 0, Math.PI * 2);
    ctx.stroke();

    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}
