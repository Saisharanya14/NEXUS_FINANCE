import * as THREE from 'three';

export interface CardTextureSet {
  frontMap: THREE.CanvasTexture;
  frontRoughness: THREE.CanvasTexture;
  frontBump: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
  backRoughness: THREE.CanvasTexture;
  chipMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function paintBrushedMetal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseStops: [number, string][],
  seed: number,
  streakAlpha: number,
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  for (const [stop, color] of baseStops) grad.addColorStop(stop, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Anisotropic horizontal brushed grain
  const rand = seededRand(seed);
  for (let i = 0; i < 1400; i++) {
    const y = rand() * h;
    const x = rand() * w * 0.2;
    const len = w * (0.4 + rand() * 0.8);
    const bright = rand() > 0.5;
    ctx.fillStyle = bright
      ? `rgba(220, 232, 255, ${rand() * streakAlpha})`
      : `rgba(2, 6, 16, ${rand() * streakAlpha * 1.4})`;
    ctx.fillRect(x - w * 0.1, y, len, rand() > 0.8 ? 1.5 : 0.75);
  }
}

export function createCardTextures(): CardTextureSet {
  const W = 1280;
  const H = 808;

  // === FRONT ALBEDO ===
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = W;
  frontCanvas.height = H;
  const fCtx = frontCanvas.getContext('2d')!;

  paintBrushedMetal(
    fCtx,
    W,
    H,
    [
      [0, '#131d33'],
      [0.34, '#1e2c4a'],
      [0.64, '#18243e'],
      [1, '#10182c'],
    ],
    4019,
    0.048,
  );

  // Subtle balanced studio sheen across card face
  const sheen = fCtx.createRadialGradient(W * 0.42, H * 0.24, 24, W * 0.5, H * 0.42, W * 0.85);
  sheen.addColorStop(0, 'rgba(180, 210, 255, 0.22)');
  sheen.addColorStop(0.5, 'rgba(0, 212, 255, 0.06)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
  fCtx.fillStyle = sheen;
  fCtx.fillRect(0, 0, W, H);

  // Fine engraved guilloché bank-grade concentric arcs (very subtle)
  fCtx.save();
  fCtx.translate(W * 0.86, H * 0.32);
  for (let i = 0; i < 24; i++) {
    fCtx.beginPath();
    fCtx.ellipse(0, 0, 160 + i * 24, 95 + i * 16, -0.35, 0, Math.PI * 2);
    fCtx.strokeStyle =
      i % 4 === 0 ? 'rgba(0, 212, 255, 0.085)' : 'rgba(148, 163, 184, 0.045)';
    fCtx.lineWidth = i % 6 === 0 ? 1.2 : 0.8;
    fCtx.stroke();
  }
  fCtx.restore();

  // Inner chamfer hairline frame
  drawRoundedRectPath(fCtx, 38, 38, W - 76, H - 76, 36);
  fCtx.strokeStyle = 'rgba(203, 213, 225, 0.13)';
  fCtx.lineWidth = 1.5;
  fCtx.stroke();

  // Top-left NEXUS geometric emblem + wordmark
  fCtx.save();
  fCtx.translate(88, 92);
  // Crisp minimalist diamond-prism vector mark
  fCtx.strokeStyle = '#e2e8f0';
  fCtx.lineWidth = 3.2;
  fCtx.beginPath();
  fCtx.moveTo(0, 24);
  fCtx.lineTo(18, 0);
  fCtx.lineTo(36, 24);
  fCtx.lineTo(18, 48);
  fCtx.closePath();
  fCtx.stroke();
  fCtx.strokeStyle = '#00D4FF';
  fCtx.lineWidth = 2.4;
  fCtx.beginPath();
  fCtx.moveTo(10, 24);
  fCtx.lineTo(18, 12);
  fCtx.lineTo(26, 24);
  fCtx.lineTo(18, 36);
  fCtx.closePath();
  fCtx.stroke();

  fCtx.fillStyle = '#f1f5f9';
  fCtx.font = '600 42px "Space Grotesk", Inter, system-ui, sans-serif';
  fCtx.textBaseline = 'middle';
  fCtx.fillText('NEXUS', 58, 19);

  fCtx.fillStyle = 'rgba(148, 163, 184, 0.82)';
  fCtx.font = '500 16px Inter, system-ui, sans-serif';
  fCtx.fillText('FINANCIAL INTELLIGENCE', 59, 46);
  fCtx.restore();

  // Top-right tier inscription
  fCtx.fillStyle = 'rgba(241, 245, 249, 0.9)';
  fCtx.font = '500 20px Inter, system-ui, sans-serif';
  fCtx.textAlign = 'right';
  fCtx.fillText('TITANIUM ANALYTICS', W - 88, 112);
  fCtx.textAlign = 'left';

  // Contactless NFC arcs (beside EMV chip position)
  fCtx.save();
  fCtx.translate(298, 336);
  fCtx.strokeStyle = 'rgba(203, 213, 225, 0.58)';
  fCtx.lineWidth = 3.2;
  fCtx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    fCtx.beginPath();
    fCtx.arc(0, 0, 12 + i * 11, -0.78, 0.78);
    fCtx.stroke();
  }
  fCtx.restore();

  // Subtle masked PAN (strictly masked, no real number)
  fCtx.save();
  fCtx.shadowColor = 'rgba(0,0,0,0.6)';
  fCtx.shadowBlur = 4;
  fCtx.shadowOffsetY = 2;
  fCtx.fillStyle = 'rgba(226, 232, 240, 0.92)';
  fCtx.font = '500 44px "JetBrains Mono", ui-monospace, monospace';
  fCtx.fillText('••••   ••••   ••••   4829', 90, 515);
  fCtx.restore();

  // Card metadata footer
  fCtx.fillStyle = 'rgba(180, 194, 214, 0.8)';
  fCtx.font = '500 14px Inter, system-ui, sans-serif';
  fCtx.fillText('PORTFOLIO', 90, 626);
  fCtx.fillText('VALID THRU', 440, 626);
  fCtx.fillText('SERIES', 625, 626);

  fCtx.fillStyle = 'rgba(241, 245, 249, 0.96)';
  fCtx.font = '600 23px "Space Grotesk", Inter, system-ui, sans-serif';
  fCtx.fillText('INSTITUTIONAL LEDGER', 90, 662);
  fCtx.font = '500 24px "JetBrains Mono", ui-monospace, monospace';
  fCtx.fillText('12 / 29', 440, 662);
  fCtx.fillText('NX-01', 625, 662);

  // Subtle metallic dual-ring network emblem bottom-right
  fCtx.save();
  fCtx.translate(W - 150, 650);
  fCtx.fillStyle = 'rgba(0, 212, 255, 0.28)';
  fCtx.strokeStyle = 'rgba(0, 212, 255, 0.85)';
  fCtx.lineWidth = 2.6;
  fCtx.beginPath();
  fCtx.arc(-26, 0, 38, 0, Math.PI * 2);
  fCtx.fill();
  fCtx.stroke();

  fCtx.fillStyle = 'rgba(66, 99, 235, 0.34)';
  fCtx.strokeStyle = 'rgba(165, 180, 252, 0.82)';
  fCtx.lineWidth = 2.6;
  fCtx.beginPath();
  fCtx.arc(24, 0, 38, 0, Math.PI * 2);
  fCtx.fill();
  fCtx.stroke();
  fCtx.restore();

  // === FRONT ROUGHNESS MAP ===
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = W;
  roughCanvas.height = H;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#585858'; // ~0.34 brushed metal base roughness
  rCtx.fillRect(0, 0, W, H);
  const randR = seededRand(8821);
  for (let i = 0; i < 1600; i++) {
    const y = randR() * H;
    const tone = Math.floor(62 + randR() * 44);
    rCtx.fillStyle = `rgb(${tone},${tone},${tone})`;
    rCtx.fillRect(0, y, W, 1 + randR());
  }
  // Slightly glossier etched frame
  drawRoundedRectPath(rCtx, 38, 38, W - 76, H - 76, 36);
  rCtx.strokeStyle = '#242424';
  rCtx.lineWidth = 3;
  rCtx.stroke();

  // === FRONT BUMP MAP ===
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, W, H);
  const randB = seededRand(1297);
  for (let i = 0; i < 1400; i++) {
    const y = randB() * H;
    const v = Math.floor(116 + randB() * 24);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(0, y, W, 1);
  }
  // Embossed PAN digits slightly raised
  bCtx.fillStyle = '#d4d4d4';
  bCtx.font = '500 44px "JetBrains Mono", ui-monospace, monospace';
  bCtx.fillText('••••   ••••   ••••   4829', 90, 515);

  // === BACK ALBEDO ===
  const backCanvas = document.createElement('canvas');
  backCanvas.width = W;
  backCanvas.height = H;
  const kCtx = backCanvas.getContext('2d')!;
  paintBrushedMetal(
    kCtx,
    W,
    H,
    [
      [0, '#090e1a'],
      [0.5, '#101829'],
      [1, '#070b14'],
    ],
    7712,
    0.032,
  );

  // Magnetic stripe
  const magGrad = kCtx.createLinearGradient(0, 96, W, 232);
  magGrad.addColorStop(0, '#06080f');
  magGrad.addColorStop(0.4, '#131722');
  magGrad.addColorStop(0.65, '#090b12');
  magGrad.addColorStop(1, '#05070c');
  kCtx.fillStyle = magGrad;
  kCtx.fillRect(0, 96, W, 136);

  // Authorized signature strip
  kCtx.fillStyle = '#cbd5e1';
  kCtx.fillRect(88, 300, 740, 96);
  kCtx.strokeStyle = 'rgba(71, 85, 105, 0.25)';
  kCtx.lineWidth = 1.2;
  for (let x = 88; x < 828; x += 18) {
    kCtx.beginPath();
    kCtx.moveTo(x, 300);
    kCtx.lineTo(x + 12, 396);
    kCtx.stroke();
  }
  kCtx.fillStyle = '#334155';
  kCtx.font = '500 16px "JetBrains Mono", monospace';
  kCtx.fillText('AUTHORIZED ANALYTICS TOKEN', 112, 355);

  // Redacted CVV box
  kCtx.fillStyle = '#e2e8f0';
  kCtx.fillRect(846, 300, 146, 96);
  kCtx.fillStyle = '#0f172a';
  kCtx.font = '600 28px "JetBrains Mono", monospace';
  kCtx.textAlign = 'center';
  kCtx.fillText('•••', 919, 357);
  kCtx.textAlign = 'left';

  kCtx.fillStyle = 'rgba(148, 163, 184, 0.65)';
  kCtx.font = '400 16px Inter, system-ui, sans-serif';
  kCtx.fillText(
    'This virtual instrument represents anonymized transaction records processed by Nexus Finance.',
    88,
    468,
  );
  kCtx.fillText(
    'All cardholder numbers and personally identifiable fields are masked prior to visualization.',
    88,
    498,
  );
  kCtx.fillText('ISO/IEC 7810 ID-1  •  85.60 × 53.98 mm  •  PII REDACTED', 88, 700);
  kCtx.textAlign = 'right';
  kCtx.fillStyle = 'rgba(0, 212, 255, 0.75)';
  kCtx.font = '600 22px "Space Grotesk", sans-serif';
  kCtx.fillText('NEXUS FINANCE', W - 88, 700);
  kCtx.textAlign = 'left';

  // Back roughness map (glossy magstripe vs satin body)
  const backRough = document.createElement('canvas');
  backRough.width = W;
  backRough.height = H;
  const brCtx = backRough.getContext('2d')!;
  brCtx.fillStyle = '#606060';
  brCtx.fillRect(0, 0, W, H);
  brCtx.fillStyle = '#202020'; // magnetic stripe glossier
  brCtx.fillRect(0, 96, W, 136);
  brCtx.fillStyle = '#d8d8d8'; // paper signature strip matte
  brCtx.fillRect(88, 300, 904, 96);

  // === EMV CONTACT CHIP TEXTURE (Brushed champagne palladium/gold) ===
  const chipCanvas = document.createElement('canvas');
  chipCanvas.width = 512;
  chipCanvas.height = 384;
  const cCtx = chipCanvas.getContext('2d')!;
  const chipGrad = cCtx.createLinearGradient(0, 0, 512, 384);
  chipGrad.addColorStop(0, '#c8b68e');
  chipGrad.addColorStop(0.35, '#e8dcc0');
  chipGrad.addColorStop(0.65, '#b6a074');
  chipGrad.addColorStop(1, '#d8c9a5');
  cCtx.fillStyle = chipGrad;
  cCtx.fillRect(0, 0, 512, 384);

  // Hairline metallic grain on chip
  const randC = seededRand(515);
  for (let i = 0; i < 400; i++) {
    cCtx.fillStyle = randC() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(60,45,20,0.08)';
    cCtx.fillRect(0, randC() * 384, 512, 1);
  }
  // Precision contact pad channels
  cCtx.strokeStyle = 'rgba(72, 58, 34, 0.72)';
  cCtx.lineWidth = 7;
  cCtx.beginPath();
  cCtx.moveTo(160, 0);
  cCtx.lineTo(160, 384);
  cCtx.moveTo(352, 0);
  cCtx.lineTo(352, 384);
  cCtx.moveTo(0, 128);
  cCtx.lineTo(160, 128);
  cCtx.moveTo(0, 256);
  cCtx.lineTo(160, 256);
  cCtx.moveTo(352, 128);
  cCtx.lineTo(512, 128);
  cCtx.moveTo(352, 256);
  cCtx.lineTo(512, 256);
  cCtx.moveTo(160, 192);
  cCtx.lineTo(205, 192);
  cCtx.moveTo(307, 192);
  cCtx.lineTo(352, 192);
  cCtx.stroke();
  drawRoundedRectPath(cCtx, 200, 118, 112, 148, 28);
  cCtx.stroke();

  const wrap = (canvas: HTMLCanvasElement, srgb: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const frontMap = wrap(frontCanvas, true);
  const frontRoughness = wrap(roughCanvas, false);
  const frontBump = wrap(bumpCanvas, false);
  const backMap = wrap(backCanvas, true);
  const backRoughness = wrap(backRough, false);
  const chipMap = wrap(chipCanvas, true);

  return {
    frontMap,
    frontRoughness,
    frontBump,
    backMap,
    backRoughness,
    chipMap,
    dispose: () => {
      frontMap.dispose();
      frontRoughness.dispose();
      frontBump.dispose();
      backMap.dispose();
      backRoughness.dispose();
      chipMap.dispose();
    },
  };
}
