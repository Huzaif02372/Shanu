import * as THREE from 'three';
import { EARNOS_LOGO_PATH, WorldTheme } from './types';

export interface TextureBundle {
  logo: THREE.Texture;
  coinFace: THREE.CanvasTexture;
  mysteryBox: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  platformTop: THREE.CanvasTexture;
  platformSide: THREE.CanvasTexture;
  bridgeTop: THREE.CanvasTexture;
  awning: THREE.CanvasTexture;
  skyDome: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  tex: THREE.CanvasTexture,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function drawLogoMarkOntoCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  if (img.complete && img.naturalWidth > 0) {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
}

/**
 * Deep navy & electric purple futuristic sky dome with subtle starfield and neon horizon glow.
 */
function buildSkyDomeTexture(theme: WorldTheme): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.52, theme.skyMid);
  grad.addColorStop(0.8, theme.skyHorizon);
  grad.addColorStop(1, '#040714');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cyan & purple nebula glow pools
  const glowA = ctx.createRadialGradient(145, 220, 12, 145, 220, 185);
  glowA.addColorStop(0, 'rgba(0, 229, 255, 0.24)');
  glowA.addColorStop(1, 'rgba(0, 229, 255, 0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, 512, 512);

  const glowB = ctx.createRadialGradient(365, 190, 12, 365, 190, 190);
  glowB.addColorStop(0, 'rgba(168, 85, 247, 0.28)');
  glowB.addColorStop(1, 'rgba(168, 85, 247, 0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp subtle starfield in upper sky
  for (let i = 0; i < 110; i++) {
    const sx = (i * 97 + 13) % 512;
    const sy = (i * 61 + 19) % 280;
    const sr = i % 7 === 0 ? 1.8 : 1.0;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(125,211,252,0.85)' : 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizon atmospheric glow line
  const hz = ctx.createLinearGradient(0, 310, 0, 370);
  hz.addColorStop(0, 'rgba(0,229,255,0)');
  hz.addColorStop(0.5, 'rgba(56,189,248,0.22)');
  hz.addColorStop(1, 'rgba(168,85,247,0)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, 310, 512, 60);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Sleek dark charcoal metallic deck texture with crisp panel seams & subtle neon cyan corner ticks.
 */
function buildPlatformTopTexture(theme: WorldTheme, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = theme.platformTopA;
  ctx.fillRect(0, 0, 256, 256);

  const cyan = new THREE.Color(theme.glowCyan).getStyle();
  const tiles = 4;
  const s = 256 / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? theme.platformTopA : theme.platformTopB;
      ctx.fillRect(x * s + 1, y * s + 1, s - 2, s - 2);
      ctx.strokeStyle = 'rgba(0, 229, 255, 0.2)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4);
    }
  }

  // Subtle corner circuit ticks
  ctx.fillStyle = cyan;
  ctx.globalAlpha = 0.55;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      ctx.fillRect(x * s + 5, y * s + 5, 6, 2);
      ctx.fillRect(x * s + 5, y * s + 5, 2, 6);
    }
  }
  ctx.globalAlpha = 1;

  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

/**
 * Dark armored futuristic hull side panel texture with glowing neon cyan & purple trim band.
 */
function buildPlatformSideTexture(theme: WorldTheme, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const base = new THREE.Color(theme.platformSide);
  const light = base.clone().offsetHSL(0, 0, 0.08).getStyle();
  const dark = base.clone().offsetHSL(0, 0, -0.06).getStyle();
  const neonA = new THREE.Color(theme.glowCyan).getStyle();
  const neonB = new THREE.Color(theme.glowPurple).getStyle();

  ctx.fillStyle = base.getStyle();
  ctx.fillRect(0, 0, 256, 256);

  // Tech armor plate ribs
  const cols = 4;
  const cw = 256 / cols;
  for (let x = 0; x < cols; x++) {
    ctx.fillStyle = x % 2 === 0 ? light : base.getStyle();
    ctx.fillRect(x * cw + 4, 42, cw - 8, 174);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.strokeRect(x * cw + 4, 42, cw - 8, 174);
    // Subtle recessed vent
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(x * cw + 16, 108, cw - 32, 10);
    ctx.fillRect(x * cw + 16, 128, cw - 32, 10);
  }

  // Crisp glowing top & bottom energy rails
  ctx.fillStyle = neonA;
  ctx.fillRect(0, 0, 256, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(0, 6, 256, 5);

  ctx.fillStyle = neonB;
  ctx.fillRect(0, 234, 256, 22);

  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

/**
 * Sleek dark cyber steel grating texture for futuristic bridges.
 */
function buildBridgeTopTexture(anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);
  const slats = 8;
  const sh = 256 / slats;
  for (let i = 0; i < slats; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#162036';
    ctx.fillRect(4, i * sh + 3, 248, sh - 6);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, i * sh + 3, 248, sh - 6);
  }
  // Glowing cyan center runner stripe
  ctx.fillStyle = 'rgba(0, 229, 255, 0.45)';
  ctx.fillRect(118, 0, 20, 256);
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

function buildAwningTexture(theme: WorldTheme, anisotropy: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 128);
  const c1 = new THREE.Color(theme.glowCyan).getStyle();
  const c2 = '#0f172a';
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? c1 : c2;
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  return finalizeTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1);
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,229,255,0.45)');
  grad.addColorStop(0.45, 'rgba(4,8,20,0.62)');
  grad.addColorStop(1, 'rgba(4,8,20,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function paintCoinFace(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
): void {
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
  grad.addColorStop(0, '#fff29c');
  grad.addColorStop(0.62, '#fbbf24');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.stroke();

  // Exact unmodified EarnOS logo centered inside pure black medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#000000';
  ctx.fillRect(42, 42, 172, 172);
  if (logoImg) {
    drawLogoMarkOntoCanvas(ctx, logoImg, 48, 48, 160, 160);
  }
  ctx.restore();
}

function paintMysteryBox(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
): void {
  // Futuristic dark titanium & glowing neon cyan/gold Mystery Box with exact unmodified EarnOS logo
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 14;
  ctx.strokeRect(8, 8, 240, 240);

  ctx.strokeStyle = '#a855f7';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 208, 208);

  // Corner LED rivets
  const bolts = [
    [34, 34],
    [222, 34],
    [34, 222],
    [222, 222],
  ];
  for (const [bx, by] of bolts) {
    ctx.fillStyle = '#00e5ff';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Exact unmodified EarnOS logo centered inside pure black square
  ctx.fillStyle = '#000000';
  ctx.fillRect(46, 46, 164, 164);
  if (logoImg) {
    drawLogoMarkOntoCanvas(ctx, logoImg, 48, 48, 160, 160);
  }
}

export function createTextureBundle(
  theme: WorldTheme,
  maxAnisotropy: number,
  sharedLogoImg: HTMLImageElement,
): TextureBundle {
  const anisotropy = Math.max(1, maxAnisotropy);

  const logoTex = new THREE.Texture(sharedLogoImg);
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.anisotropy = anisotropy;
  if (sharedLogoImg.complete && sharedLogoImg.naturalWidth > 0) {
    logoTex.needsUpdate = true;
  }

  const [coinCanvas, coinCtx] = makeCanvas(256, 256);
  paintCoinFace(coinCtx, sharedLogoImg.complete ? sharedLogoImg : null);
  const coinFace = finalizeTexture(new THREE.CanvasTexture(coinCanvas), anisotropy);

  const [boxCanvas, boxCtx] = makeCanvas(256, 256);
  paintMysteryBox(boxCtx, sharedLogoImg.complete ? sharedLogoImg : null);
  const mysteryBox = finalizeTexture(new THREE.CanvasTexture(boxCanvas), anisotropy);

  const contactShadow = buildContactShadowTexture();
  const platformTop = buildPlatformTopTexture(theme, anisotropy);
  const platformSide = buildPlatformSideTexture(theme, anisotropy);
  const bridgeTop = buildBridgeTopTexture(anisotropy);
  const awning = buildAwningTexture(theme, anisotropy);
  const skyDome = buildSkyDomeTexture(theme);

  if (!sharedLogoImg.complete || sharedLogoImg.naturalWidth === 0) {
    const prevOnLoad = sharedLogoImg.onload;
    sharedLogoImg.onload = (ev) => {
      if (typeof prevOnLoad === 'function') prevOnLoad.call(sharedLogoImg, ev);
      logoTex.needsUpdate = true;
      paintCoinFace(coinCtx, sharedLogoImg);
      coinFace.needsUpdate = true;
      paintMysteryBox(boxCtx, sharedLogoImg);
      mysteryBox.needsUpdate = true;
    };
  }

  return {
    logo: logoTex,
    coinFace,
    mysteryBox,
    contactShadow,
    platformTop,
    platformSide,
    bridgeTop,
    awning,
    skyDome,
    dispose: () => {
      logoTex.dispose();
      coinFace.dispose();
      mysteryBox.dispose();
      contactShadow.dispose();
      platformTop.dispose();
      platformSide.dispose();
      bridgeTop.dispose();
      awning.dispose();
      skyDome.dispose();
    },
  };
}

let cachedLogoImage: HTMLImageElement | null = null;
export function getSharedEarnOSLogoImage(): HTMLImageElement {
  if (!cachedLogoImage) {
    cachedLogoImage = new Image();
    cachedLogoImage.crossOrigin = 'anonymous';
    cachedLogoImage.src = EARNOS_LOGO_PATH;
  }
  return cachedLogoImage;
}
