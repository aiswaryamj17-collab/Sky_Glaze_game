import {
  BakerCharacter,
  BakerMood,
  Cloud,
  DoughnutFlavor,
  FallingDoughnut,
  FloatingCallout,
  Particle,
  StackedDoughnut,
  TumbledDoughnut,
  WindStreak,
} from './types';

export interface RenderContextState {
  width: number;
  height: number;
  time: number;
  cameraY: number; // Positive = camera moved UP into the sky
  groundY: number; // World Y of sidewalk surface where baker stands
  plateX: number;
  plateY: number; // World Y of plate top surface
  plateWidth: number;
  plateVx: number;
  bakerMood: BakerMood;
  character: BakerCharacter;
  stack: StackedDoughnut[];
  falling: FallingDoughnut[];
  tumbled: TumbledDoughnut[];
  particles: Particle[];
  callouts: FloatingCallout[];
  clouds: Cloud[];
  windStreaks: WindStreak[];
  windStrength: number;
  stabilityRatio: number; // 0 = rock solid, 1 = about to tip
  shakeX: number;
  shakeY: number;
  isTitleDemo: boolean;
}

const INK = '#4A2C2A';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpHexColor(hexA: string, hexB: string, t: number): string {
  const ct = clamp(t, 0, 1);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, ct));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, ct));
  const bl = Math.round(lerp(a & 255, b & 255, ct));
  return `rgb(${r}, ${g}, ${bl})`;
}

function seededRand(seed: number, index: number): number {
  const x = Math.sin(seed * 127.1 + index * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function drawSky(ctx: CanvasRenderingContext2D, state: RenderContextState): number {
  const { width, height, cameraY, time } = state;
  const alt = clamp(cameraY / 2100, 0, 1);

  let topColor: string;
  let midColor: string;
  let bottomColor: string;

  if (alt < 0.35) {
    const t = alt / 0.35;
    topColor = lerpHexColor('#7ADBF0', '#8EC8F8', t);
    midColor = lerpHexColor('#B4ECF9', '#D6ECFF', t);
    bottomColor = lerpHexColor('#E8FAFD', '#FFEAD4', t);
  } else if (alt < 0.7) {
    const t = (alt - 0.35) / 0.35;
    topColor = lerpHexColor('#8EC8F8', '#6B5FA8', t);
    midColor = lerpHexColor('#D6ECFF', '#F29EB8', t);
    bottomColor = lerpHexColor('#FFEAD4', '#FFD1A4', t);
  } else {
    const t = (alt - 0.7) / 0.3;
    topColor = lerpHexColor('#6B5FA8', '#272356', t);
    midColor = lerpHexColor('#F29EB8', '#463A7D', t);
    bottomColor = lerpHexColor('#FFD1A4', '#7C5A96', t);
  }

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, topColor);
  grad.addColorStop(0.56, midColor);
  grad.addColorStop(1, bottomColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Warm soft sun glow during morning/day
  if (alt < 0.55) {
    const sunAlpha = (1 - alt / 0.55) * 0.45;
    const sunX = width * 0.84;
    const sunY = Math.max(92, height * 0.16) + cameraY * 0.03;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, Math.min(width, height) * 0.32);
    sunGrad.addColorStop(0, `rgba(255, 251, 214, ${sunAlpha})`);
    sunGrad.addColorStop(0.45, `rgba(255, 240, 178, ${sunAlpha * 0.35})`);
    sunGrad.addColorStop(1, 'rgba(255, 240, 178, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // Dreamy chubby 4-point cartoon stars & smiling crescent moon at high altitudes
  if (alt > 0.52) {
    const starVis = clamp((alt - 0.52) / 0.3, 0, 1);
    ctx.save();

    // Smiling pastel crescent moon
    const moonX = width * 0.82;
    const moonY = height * 0.2;
    ctx.globalAlpha = starVis * 0.92;
    ctx.fillStyle = '#FFF3B0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0.4, Math.PI * 1.85);
    ctx.quadraticCurveTo(moonX - 2, moonY + 4, moonX + 24, moonY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twinkling candy stars
    for (let i = 0; i < 34; i++) {
      const sx = seededRand(19, i) * width;
      const sy = seededRand(43, i) * height * 0.78;
      const twinkle = 0.5 + 0.5 * Math.sin(time * (1.8 + seededRand(7, i) * 2.2) + i);
      const r = 2 + seededRand(91, i) * 3.4;
      ctx.globalAlpha = starVis * twinkle;
      ctx.fillStyle = i % 3 === 0 ? '#FFE680' : '#FFFDF5';
      ctx.beginPath();
      for (let p = 0; p < 4; p++) {
        const a = (p * Math.PI) / 2;
        ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        ctx.lineTo(sx + Math.cos(a + Math.PI / 4) * (r * 0.38), sy + Math.sin(a + Math.PI / 4) * (r * 0.38));
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  return alt;
}

function drawClouds(ctx: CanvasRenderingContext2D, state: RenderContextState, alt: number): void {
  const { clouds, cameraY, height } = state;

  const fillTop = alt < 0.42 ? '#FFFFFF' : alt < 0.75 ? '#FFF3E8' : '#D5D4F5';
  const fillShadow = alt < 0.42 ? '#D5F1FA' : alt < 0.75 ? '#F7D2CF' : '#9B98D1';

  for (const cloud of clouds) {
    const parallax = cloud.layer === 0 ? 0.16 : 0.34;
    const rawY = cloud.y + cameraY * parallax;
    const span = height + 260;
    const screenY = (((rawY + 130) % span) + span) % span - 130;

    ctx.save();
    ctx.translate(cloud.x, screenY);
    ctx.scale(cloud.scale, cloud.scale);
    ctx.globalAlpha = cloud.opacity * (alt > 0.8 ? 0.55 : 0.96);

    // Soft pastel underside shadow (Bluey / Awesome Game graphic cloud look!)
    ctx.fillStyle = fillShadow;
    ctx.beginPath();
    ctx.arc(-44, 16, 25, 0, Math.PI * 2);
    ctx.arc(-10, 0, 35, 0, Math.PI * 2);
    ctx.arc(28, 6, 29, 0, Math.PI * 2);
    ctx.arc(54, 18, 20, 0, Math.PI * 2);
    ctx.roundRect(-64, 14, 134, 24, 12);
    ctx.fill();

    // Bright fluffy white upper body
    ctx.fillStyle = fillTop;
    ctx.beginPath();
    ctx.arc(-44, 10, 24, 0, Math.PI * 2);
    ctx.arc(-12, -6, 34, 0, Math.PI * 2);
    ctx.arc(25, 0, 28, 0, Math.PI * 2);
    ctx.arc(52, 13, 19, 0, Math.PI * 2);
    ctx.roundRect(-62, 8, 128, 22, 11);
    ctx.fill();

    ctx.restore();
  }
}

function drawWindStreaks(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { windStreaks, windStrength } = state;
  if (Math.abs(windStrength) < 0.08) return;

  ctx.save();
  ctx.lineCap = 'round';
  for (const s of windStreaks) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${s.alpha * Math.min(1, Math.abs(windStrength) * 1.45)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.quadraticCurveTo(
      s.x + s.length * 0.5 * Math.sign(windStrength),
      s.y - 4,
      s.x + s.length * Math.sign(windStrength),
      s.y + 3
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlossomBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  mainColor: string,
  shadowColor: string,
  highlightColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Back puffs with cocoa outline
  ctx.fillStyle = shadowColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-34, 4, 26, 0, Math.PI * 2);
  ctx.arc(34, 6, 24, 0, Math.PI * 2);
  ctx.arc(0, -10, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main warm canopy
  ctx.fillStyle = mainColor;
  ctx.beginPath();
  ctx.arc(-30, 0, 22, 0, Math.PI * 2);
  ctx.arc(28, 2, 21, 0, Math.PI * 2);
  ctx.arc(0, -14, 30, 0, Math.PI * 2);
  ctx.fill();

  // Top highlight puff
  ctx.fillStyle = highlightColor;
  ctx.beginPath();
  ctx.arc(-10, -24, 13, 0, Math.PI * 2);
  ctx.arc(12, -18, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawDonutBakeryShop(ctx: CanvasRenderingContext2D, centerX: number, baseY: number, scale: number): void {
  ctx.save();
  ctx.translate(centerX, baseY);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- Rooftop die-cut sticker sign (Boba Tale inspired!) ---
  ctx.save();
  ctx.translate(0, -146);

  // Thick white sticker backing around sign
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(-36, -6, 22, 0, Math.PI * 2);
  ctx.arc(10, 0, 15, 0, Math.PI * 2);
  ctx.arc(44, 0, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fill();

  // Cute giant smiling pink doughnut on roof
  ctx.fillStyle = '#F3B469';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(-36, -6, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pink icing ring
  ctx.fillStyle = '#FF7FA3';
  ctx.beginPath();
  ctx.arc(-36, -6, 17, 0, Math.PI * 2);
  ctx.fill();

  // Hole
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-36, -6, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute sprinkles on roof doughnut
  const roofSprinkles = [
    [-46, -14, '#FFF275'],
    [-26, -15, '#7DE2FF'],
    [-45, 3, '#FFFFFF'],
    [-25, 2, '#FFF275'],
  ] as const;
  for (const [sx, sy, col] of roofSprinkles) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two adorable smiling mini donut-holes next to it
  for (const [hx, hy, col] of [
    [10, 0, '#E39B52'],
    [44, 0, '#D48246'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(hx, hy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cute tiny kawaii eyes & smile
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(hx - 4.5, hy - 1, 1.8, 0, Math.PI * 2);
    ctx.arc(hx + 4.5, hy - 1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 130, 155, 0.55)';
    ctx.beginPath();
    ctx.arc(hx - 7.5, hy + 2, 2.2, 0, Math.PI * 2);
    ctx.arc(hx + 7.5, hy + 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hx, hy + 1, 3, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  ctx.restore();

  // --- Main Bakery Building Body ---
  ctx.fillStyle = '#FFE099';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-108, -124, 216, 124, [6, 6, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Warm right-side shading on building
  ctx.fillStyle = '#F6CA72';
  ctx.fillRect(72, -122, 34, 120);

  // Subtle decorative brick patches on right wall
  ctx.fillStyle = '#EAA954';
  ctx.fillRect(82, -78, 16, 8);
  ctx.fillRect(74, -68, 14, 8);
  ctx.fillRect(84, -44, 15, 8);

  // Roof cornice trim
  ctx.fillStyle = '#FFF5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-114, -134, 228, 14, 5);
  ctx.fill();
  ctx.stroke();

  // Base stone plinth
  ctx.fillStyle = '#F5E6D3';
  ctx.fillRect(-106, -12, 212, 12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-108, -12);
  ctx.lineTo(108, -12);
  ctx.stroke();

  // Cozy Wooden Door on the left
  ctx.fillStyle = '#C98357';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-88, -82, 46, 80, [4, 4, 0, 0]);
  ctx.fill();
  ctx.stroke();

  // Door glass pane
  ctx.fillStyle = '#B8D4EE';
  ctx.beginPath();
  ctx.roundRect(-80, -74, 30, 38, 3);
  ctx.fill();
  ctx.stroke();

  // Tiny "OPEN" hanging sign in door window
  ctx.fillStyle = '#FFFDF7';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-74, -58, 18, 12, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#E35B77';
  ctx.fillRect(-71, -54, 12, 3);

  // Brass doorknob
  ctx.fillStyle = '#FFD15C';
  ctx.beginPath();
  ctx.arc(-49, -40, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Big Serving / Display Window on the right
  ctx.fillStyle = '#A8C9EC';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-26, -80, 108, 60, 4);
  ctx.fill();
  ctx.stroke();

  // Diagonal glossy glass shine stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.moveTo(-14, -78);
  ctx.lineTo(6, -78);
  ctx.lineTo(-16, -22);
  ctx.lineTo(-24, -22);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(16, -78);
  ctx.lineTo(26, -78);
  ctx.lineTo(4, -22);
  ctx.lineTo(-6, -22);
  ctx.closePath();
  ctx.fill();

  // Cute wooden counter ledge below window
  ctx.fillStyle = '#FFF5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-30, -24, 116, 9, 3);
  ctx.fill();
  ctx.stroke();

  // --- Striped Scalloped Awning ---
  const stripes = 7;
  const awningLeft = -114;
  const awningRight = 96;
  const awningW = awningRight - awningLeft;
  const stripeW = awningW / stripes;
  const awningTopY = -120;
  const awningMidY = -88;

  // Soft shadow under awning
  ctx.fillStyle = 'rgba(74, 44, 42, 0.14)';
  ctx.fillRect(awningLeft + 6, awningMidY + 4, awningW - 10, 12);

  for (let i = 0; i < stripes; i++) {
    const x1 = awningLeft + i * stripeW;
    const x2 = x1 + stripeW;
    const isRed = i % 2 === 0;
    ctx.fillStyle = isRed ? '#EC626F' : '#FFFDF8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;

    ctx.beginPath();
    ctx.moveTo(x1 + 8, awningTopY);
    ctx.lineTo(x2 + 8, awningTopY);
    ctx.lineTo(x2, awningMidY);
    ctx.arc(x1 + stripeW * 0.5, awningMidY, stripeW * 0.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawOutdoorCafeTable(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';

  // Left & right cute wooden stools
  for (const sx of [-28, 28]) {
    ctx.fillStyle = '#D6955B';
    ctx.beginPath();
    ctx.roundRect(sx - 10, -20, 20, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - 6, -13);
    ctx.lineTo(sx - 8, 0);
    ctx.moveTo(sx + 6, -13);
    ctx.lineTo(sx + 8, 0);
    ctx.stroke();
  }

  // Table pedestal
  ctx.fillStyle = '#C47D44';
  ctx.fillRect(-3.5, -34, 7, 34);
  ctx.strokeRect(-3.5, -34, 7, 34);

  // Table top
  ctx.fillStyle = '#E8AB6D';
  ctx.beginPath();
  ctx.roundRect(-20, -38, 40, 8, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCozyWorldBackdrop(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { width, height, cameraY, groundY } = state;
  const screenGroundY = groundY + cameraY;

  if (screenGroundY - 310 > height) return;

  // 1. Distant soft rolling Bluey-style pastel hills (slow parallax)
  const hillBaseY = groundY - 88 + cameraY * 0.52;
  if (hillBaseY - 120 < height) {
    ctx.save();
    ctx.fillStyle = '#B8E3C6';
    ctx.beginPath();
    ctx.moveTo(0, height + 100);
    ctx.lineTo(0, hillBaseY - 14);
    ctx.quadraticCurveTo(width * 0.22, hillBaseY - 76, width * 0.48, hillBaseY - 20);
    ctx.quadraticCurveTo(width * 0.76, hillBaseY + 22, width, hillBaseY - 46);
    ctx.lineTo(width, height + 100);
    ctx.closePath();
    ctx.fill();

    // Second closer sunny-green hill
    ctx.fillStyle = '#A8DE99';
    ctx.beginPath();
    ctx.moveTo(0, height + 100);
    ctx.lineTo(0, hillBaseY + 12);
    ctx.quadraticCurveTo(width * 0.3, hillBaseY - 28, width * 0.62, hillBaseY + 6);
    ctx.quadraticCurveTo(width * 0.85, hillBaseY + 26, width, hillBaseY - 8);
    ctx.lineTo(width, height + 100);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const yardY = screenGroundY - 26;

  // 2. Fluffy pink & lavender blossom trees behind the fence (Bluey vibe!)
  const bushScale = width < 520 ? 0.72 : 1.0;
  drawBlossomBush(ctx, width * 0.08, yardY - 66 * bushScale, bushScale * 1.08, '#FF9CB5', '#E87A99', '#FFC2D2');
  drawBlossomBush(ctx, width * 0.17, yardY - 52 * bushScale, bushScale * 0.82, '#C79EF2', '#A67BD6', '#E0C4FF');
  drawBlossomBush(ctx, width * 0.86, yardY - 62 * bushScale, bushScale * 1.02, '#FF9CB5', '#E87A99', '#FFC2D2');
  drawBlossomBush(ctx, width * 0.94, yardY - 46 * bushScale, bushScale * 0.85, '#9CE094', '#74BE6E', '#C3F2BC');

  // 3. Cute Mint-Cream Picket Fence (Bluey reference!)
  const picketW = 24;
  const picketH = 62;
  const fenceTopY = yardY - picketH;
  const numPickets = Math.ceil(width / picketW) + 1;

  ctx.save();
  // Horizontal rails behind pickets
  ctx.fillStyle = '#B8E5D0';
  ctx.fillRect(0, fenceTopY + 18, width, 7);
  ctx.fillRect(0, fenceTopY + 44, width, 7);

  ctx.strokeStyle = '#6E9B87';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < numPickets; i++) {
    const px = i * picketW;
    ctx.fillStyle = i % 2 === 0 ? '#DBF6E9' : '#CEF0DF';
    ctx.beginPath();
    ctx.roundRect(px + 1, fenceTopY, picketW - 2, picketH + 8, [10, 10, 0, 0]);
    ctx.fill();
    ctx.stroke();

    // Crisp bright top highlight cap
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(px + picketW * 0.5, fenceTopY + 8, 6, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  // 4. Lush soft spring-green garden grass strip with cute grass tufts
  ctx.save();
  ctx.fillStyle = '#CBEB7B';
  ctx.fillRect(0, yardY - 6, width, 34);
  ctx.strokeStyle = '#89B849';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, yardY - 6);
  ctx.lineTo(width, yardY - 6);
  ctx.stroke();

  // Little hand-drawn grass tufts & tiny daisies
  for (let i = 0; i < Math.ceil(width / 46); i++) {
    const gx = i * 46 + seededRand(5, i) * 20;
    const gy = yardY + 4 + seededRand(9, i) * 10;
    ctx.strokeStyle = '#7FB040';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 3, gy - 6);
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 3, gy - 5);
    ctx.stroke();

    if (i % 3 === 1) {
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(gx + 14, gy - 2, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFD15C';
      ctx.beginPath();
      ctx.arc(gx + 14, gy - 2, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // 5. Cozy Donut Bakery Shop & Outdoor Cafe Tables centered in the courtyard!
  const shopScale = width < 520 ? 0.72 : width < 820 ? 0.88 : 1.0;
  const shopY = screenGroundY - 12;

  if (width >= 600) {
    drawOutdoorCafeTable(ctx, width * 0.5 - 168 * shopScale, shopY, shopScale * 0.92);
    drawOutdoorCafeTable(ctx, width * 0.5 + 168 * shopScale, shopY, shopScale * 0.92);
  }
  drawDonutBakeryShop(ctx, width * 0.5, shopY, shopScale);

  // 6. Cozy Warm Brick / Cobblestone Street Sidewalk (Boba Tale style foreground!)
  const sidewalkTop = screenGroundY - 12;
  ctx.save();
  // Curb stone cap
  ctx.fillStyle = '#E8C5A2';
  ctx.fillRect(0, sidewalkTop, width, 16);

  // Vertical curb joints
  const curbW = 54;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, sidewalkTop);
  ctx.lineTo(width, sidewalkTop);
  ctx.moveTo(0, sidewalkTop + 16);
  ctx.lineTo(width, sidewalkTop + 16);
  ctx.stroke();

  for (let i = 0; i <= Math.ceil(width / curbW); i++) {
    const cx = i * curbW;
    ctx.fillStyle = i % 2 === 0 ? '#DFB38B' : '#C99268';
    ctx.fillRect(cx, sidewalkTop + 1, curbW, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, sidewalkTop);
    ctx.lineTo(cx, sidewalkTop + 16);
    ctx.stroke();
  }

  // Warm brick wall/sidewalk courses underneath
  const brickStartY = sidewalkTop + 16;
  const brickH = 22;
  const brickW = 48;
  const rows = Math.max(3, Math.ceil((height - brickStartY + 60) / brickH));
  const brickPalette = ['#B88164', '#A87155', '#C28D6E', '#9C664C'];

  for (let r = 0; r < rows; r++) {
    const by = brickStartY + r * brickH;
    const rowOffset = r % 2 === 0 ? 0 : -brickW * 0.5;
    const cols = Math.ceil(width / brickW) + 2;
    for (let c = 0; c < cols; c++) {
      const bx = rowOffset + c * brickW;
      const colorIdx = Math.floor(seededRand(r * 13 + 7, c) * brickPalette.length);
      ctx.fillStyle = brickPalette[colorIdx];
      ctx.fillRect(bx, by, brickW, brickH);
      ctx.strokeStyle = '#6B4236';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(bx, by, brickW, brickH);
    }
  }
  ctx.restore();
}

function drawAltitudeRuler(ctx: CanvasRenderingContext2D, state: RenderContextState, alt: number): void {
  const { width, height, cameraY, plateY } = state;
  if (cameraY < 35) return;

  const pxPerMeter = 100;
  const minMeter = Math.max(1, Math.floor((plateY - (plateY - cameraY + height)) / pxPerMeter));
  const maxMeter = Math.ceil((cameraY + height) / pxPerMeter) + 2;

  ctx.save();
  const isDark = alt > 0.52;
  ctx.fillStyle = isDark ? 'rgba(255, 252, 240, 0.72)' : 'rgba(74, 44, 42, 0.48)';
  ctx.strokeStyle = isDark ? 'rgba(255, 252, 240, 0.35)' : 'rgba(74, 44, 42, 0.24)';
  ctx.font = '700 12px "Fredoka", "Nunito", sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let m = Math.max(2, minMeter); m <= maxMeter; m += 2) {
    const worldY = plateY - m * pxPerMeter;
    const screenY = worldY + cameraY;
    if (screenY < 80 || screenY > height - 28) continue;

    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(width - 14, screenY);
    ctx.lineTo(width - 26, screenY);
    ctx.stroke();

    ctx.fillText(`${m}m`, width - 32, screenY);
  }
  ctx.restore();
}

function drawChibiBakerAndPlate(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { plateX, plateY, plateWidth, plateVx, cameraY, height, bakerMood, character, falling, time } = state;
  const screenPlateY = plateY + cameraY;

  // If the baker scrolled below the viewport on a towering sky stack, draw a cute biscuit pointer guide at bottom edge
  if (screenPlateY - 26 > height) {
    ctx.save();
    const guideY = height - 16;
    ctx.fillStyle = '#FFE073';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(plateX - plateWidth * 0.42, guideY - 5, plateWidth * 0.84, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const lean = clamp(plateVx * 0.00018, -0.15, 0.15);
  const speedMag = Math.min(1, Math.abs(plateVx) / 280);
  const runCycle = Math.sin(time * 20) * speedMag;
  const bounce = Math.abs(Math.sin(time * 20)) * 3.5 * speedMag + Math.sin(time * 3.6) * 1.5;

  // Eyes look toward the lowest active falling doughnut
  let lookDx = 0;
  let lookDy = -1;
  if (falling.length > 0) {
    let target = falling[0];
    for (const d of falling) {
      if (d.y > target.y) target = d;
    }
    const dx = target.x - plateX;
    const dy = target.y - (plateY + 46);
    const dist = Math.hypot(dx, dy) || 1;
    lookDx = dx / dist;
    lookDy = dy / dist;
  }

  ctx.save();
  ctx.translate(plateX, screenPlateY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Soft ground shadow beneath chibi feet
  ctx.fillStyle = 'rgba(74, 44, 42, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 107, 32, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- Chibi Character Body (with Boba Tale white sticker outline!) ---
  ctx.save();
  ctx.translate(0, 62 - bounce);
  ctx.rotate(lean);

  // Subtle crisp white die-cut sticker halo behind character silhouette
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, -14, 28, 0, Math.PI * 2);
  ctx.roundRect(-27, 6, 54, 40, 18);
  ctx.fill();
  ctx.restore();

  // Cute stubby pitter-patter legs
  const leftFootY = 38 + runCycle * 5;
  const rightFootY = 38 - runCycle * 5;
  const footColor = character === 'mochi' ? '#FFF6EA' : '#5D4037';

  ctx.fillStyle = footColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-11, leftFootY, 8.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(11, rightFootY, 8.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Plump chibi torso
  const outfitColor =
    character === 'sunny' ? '#FF9EB5' : character === 'mochi' ? '#FFF6EA' : '#63A4E8';
  ctx.fillStyle = outfitColor;
  ctx.beginPath();
  ctx.roundRect(-23, 8, 46, 33, [16, 16, 14, 14]);
  ctx.fill();
  ctx.stroke();

  // Cozy cream baker apron
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(-15, 13, 30, 27, [8, 8, 10, 10]);
  ctx.fill();
  ctx.stroke();

  // Tiny pocket / heart detail on apron
  ctx.fillStyle = character === 'sunny' ? '#FF6B93' : '#FF7F9E';
  ctx.beginPath();
  ctx.arc(0, 27, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Cute raspberry bow / neckerchief
  ctx.fillStyle = character === 'sunny' ? '#FFCE47' : '#EC5B77';
  ctx.beginPath();
  ctx.ellipse(-6, 11, 5.5, 3.6, 0.25, 0, Math.PI * 2);
  ctx.ellipse(6, 11, 5.5, 3.6, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 11, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // --- Head (varies slightly by Pip / Sunny / Mochi!) ---
  if (character === 'sunny') {
    // Cute wavy golden pigtails behind head
    ctx.fillStyle = '#F7C152';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-25, -8, 11, 0, Math.PI * 2);
    ctx.arc(25, -8, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (character === 'mochi') {
    // Calico cat ears!
    ctx.fillStyle = '#FFF6EA';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    // Left caramel ear
    ctx.fillStyle = '#EFA35B';
    ctx.beginPath();
    ctx.moveTo(-21, -22);
    ctx.lineTo(-16, -38);
    ctx.lineTo(-5, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right cream ear
    ctx.fillStyle = '#FFF6EA';
    ctx.beginPath();
    ctx.moveTo(21, -22);
    ctx.lineTo(16, -38);
    ctx.lineTo(5, -28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Big squishy chibi round head
  ctx.fillStyle = character === 'mochi' ? '#FFF6EA' : '#FFE0C4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, -14, 24, 21.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (character === 'mochi') {
    // Cute calico caramel spot over left forehead
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -14, 23, 20.5, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#EFA35B';
    ctx.beginPath();
    ctx.arc(-16, -26, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cute tiny cat whiskers
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-21, -11);
    ctx.lineTo(-27, -12);
    ctx.moveTo(-21, -7);
    ctx.lineTo(-27, -6);
    ctx.moveTo(21, -11);
    ctx.lineTo(27, -12);
    ctx.moveTo(21, -7);
    ctx.lineTo(27, -6);
    ctx.stroke();
  } else {
    // Cute hair bangs for Pip & Sunny
    ctx.fillStyle = character === 'sunny' ? '#F7C152' : '#7A4C34';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, -17, 24, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(12, -22, 4, -27);
    ctx.quadraticCurveTo(-4, -20, -13, -25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Fluffy oversized chibi Chef Toque hat!
  ctx.save();
  ctx.translate(0, -33);
  ctx.rotate(-lean * 0.9);
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-12, -10, 10, 0, Math.PI * 2);
  ctx.arc(0, -15, 12.5, 0, Math.PI * 2);
  ctx.arc(12, -10, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fill seam inside hat puffs
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-11, -10, 8.6, 0, Math.PI * 2);
  ctx.arc(0, -14, 11.2, 0, Math.PI * 2);
  ctx.arc(11, -10, 8.6, 0, Math.PI * 2);
  ctx.fill();

  // Hat band
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-18, -7, 36, 12, 4);
  ctx.fill();
  ctx.stroke();
  // Cute pastel pink ribbon stripe on hat
  ctx.fillStyle = '#FF7FA3';
  ctx.fillRect(-16.5, 0, 33, 3.5);
  ctx.restore();

  // Big soft rosy kawaii cheek blushes
  ctx.fillStyle = 'rgba(255, 127, 158, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-13.5, -8.5, 5.2, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(13.5, -8.5, 5.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Kawaii Eyes tracking nearest doughnut!
  if (bakerMood === 'happy') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-8.5, -13, 4.2, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.5, -13, 4.2, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
  } else {
    const px = lookDx * 1.5;
    const py = lookDy * 1.5;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-8.5 + px, -14 + py, 3.4, 0, Math.PI * 2);
    ctx.arc(8.5 + px, -14 + py, 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Sparkling white eye highlights!
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-9.6 + px * 0.5, -15.3 + py * 0.5, 1.3, 0, Math.PI * 2);
    ctx.arc(7.4 + px * 0.5, -15.3 + py * 0.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nervous sweat drop when stack leans
  if (bakerMood === 'nervous') {
    ctx.fillStyle = '#7CE0FF';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(20, -24);
    ctx.quadraticCurveTo(24, -17, 20, -14);
    ctx.quadraticCurveTo(16, -17, 20, -24);
    ctx.fill();
    ctx.stroke();
  }

  // Cute Mouth
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  if (bakerMood === 'shocked') {
    ctx.fillStyle = '#E86A82';
    ctx.beginPath();
    ctx.ellipse(0, -6.5, 4.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (bakerMood === 'nervous') {
    ctx.beginPath();
    ctx.moveTo(-5, -6.5);
    ctx.quadraticCurveTo(-2, -9, 0, -6.5);
    ctx.quadraticCurveTo(2, -4, 5, -6.5);
    ctx.stroke();
  } else if (bakerMood === 'happy') {
    ctx.fillStyle = '#F2748D';
    ctx.beginPath();
    ctx.arc(0, -8.5, 5.8, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (character === 'mochi') {
    // Classic cute cat ":3" / "ω" mouth
    ctx.beginPath();
    ctx.arc(-3, -8.5, 3, 0.1, Math.PI * 0.9);
    ctx.arc(3, -8.5, 3, 0.1, Math.PI * 0.9);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, -9, 4.4, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  ctx.restore(); // End chibi body

  // --- Cute outstretched arms holding up the plate ---
  const halfPlate = plateWidth * 0.5;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-22, 74 - bounce);
  ctx.quadraticCurveTo(-halfPlate * 0.86, 44, -halfPlate * 0.72, 12);
  ctx.moveTo(22, 74 - bounce);
  ctx.quadraticCurveTo(halfPlate * 0.86, 44, halfPlate * 0.72, 12);
  ctx.stroke();

  ctx.strokeStyle = character === 'sunny' ? '#FF9EB5' : character === 'mochi' ? '#FFF6EA' : '#63A4E8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-22, 74 - bounce);
  ctx.quadraticCurveTo(-halfPlate * 0.86, 44, -halfPlate * 0.72, 12);
  ctx.moveTo(22, 74 - bounce);
  ctx.quadraticCurveTo(halfPlate * 0.86, 44, halfPlate * 0.72, 12);
  ctx.stroke();

  // --- Chunky Cartoon Porcelain Serving Plate ---
  // Plate underside lip
  ctx.fillStyle = '#DCE9F2';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, 9.5, halfPlate * 0.86, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Main ceramic plate dish
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 3, halfPlate, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute pastel strawberry rim ring on plate
  ctx.strokeStyle = '#FF94B2';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 2.5, halfPlate * 0.84, 7.6, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Soft plate center well
  ctx.fillStyle = '#F7FBFF';
  ctx.beginPath();
  ctx.ellipse(0, 2.5, halfPlate * 0.68, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute chubby mittens/paws gripping the plate edges
  ctx.fillStyle = character === 'mochi' ? '#FFF6EA' : '#FFE0C4';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(-halfPlate * 0.72, 8.5, 9, 6.5, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(halfPlate * 0.72, 8.5, 9, 6.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawDoughnutShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  flavor: DoughnutFlavor,
  seed: number,
  rotation: number,
  squashProgress: number,
  castShadow: boolean,
  faceState: 'falling' | 'happy' | 'calm' | 'dizzy'
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (squashProgress > 0) {
    const wave = Math.sin(squashProgress * Math.PI * 2.2) * squashProgress;
    const scaleX = 1 + wave * 0.16;
    const scaleY = 1 - wave * 0.18;
    ctx.scale(scaleX, scaleY);
  }

  const rx = width * 0.5;
  const ry = height * 0.5;

  // Soft contact shadow onto the doughnut or plate beneath
  if (castShadow) {
    ctx.fillStyle = 'rgba(74, 44, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.84, rx * 0.86, ry * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Golden Cruller warm sparkle halo
  if (flavor.isBonus) {
    const glow = ctx.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx * 1.3);
    glow.addColorStop(0, 'rgba(255, 232, 102, 0.48)');
    glow.addColorStop(1, 'rgba(255, 232, 102, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.3, ry * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1. Plump golden fried dough body
  const doughGrad = ctx.createLinearGradient(0, -ry, 0, ry);
  doughGrad.addColorStop(0, flavor.doughTop);
  doughGrad.addColorStop(0.62, flavor.doughBase);
  doughGrad.addColorStop(1, flavor.doughShadow);

  ctx.fillStyle = doughGrad;
  ctx.beginPath();
  ctx.roundRect(-rx, -ry, width, height, ry);
  ctx.fill();

  // Warm pale proof line across belly
  ctx.strokeStyle = 'rgba(255, 245, 214, 0.45)';
  ctx.lineWidth = Math.max(2.6, height * 0.13);
  ctx.beginPath();
  ctx.moveTo(-rx + ry * 0.45, ry * 0.3);
  ctx.quadraticCurveTo(0, ry * 0.48, rx - ry * 0.45, ry * 0.3);
  ctx.stroke();

  // 2. Glossy scalloped glaze cap
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-rx, -ry, width, height, ry);
  ctx.clip();

  const glazeGrad = ctx.createLinearGradient(0, -ry, 0, ry * 0.25);
  glazeGrad.addColorStop(0, flavor.glazeHighlight);
  glazeGrad.addColorStop(0.35, flavor.glazeColor);
  glazeGrad.addColorStop(1, flavor.glazeShadow);

  ctx.fillStyle = glazeGrad;
  ctx.beginPath();
  ctx.moveTo(-rx - 2, -ry - 2);
  ctx.lineTo(rx + 2, -ry - 2);
  ctx.lineTo(rx + 2, -ry * 0.08);

  const drips = 5;
  for (let i = drips; i >= 0; i--) {
    const t = i / drips;
    const px = lerp(-rx, rx, t);
    const nextT = (i - 0.5) / drips;
    const midX = lerp(-rx, rx, nextT);
    const dripDepth = ry * (-0.02 + seededRand(seed, i + 10) * 0.32);
    const valleyY = -ry * 0.2 + seededRand(seed, i + 30) * 0.14 * ry;
    if (i > 0) {
      ctx.quadraticCurveTo(midX, dripDepth, px - (width / drips) * 0.5, valleyY);
    }
  }
  ctx.lineTo(-rx - 2, -ry * 0.08);
  ctx.closePath();
  ctx.fill();

  // Subtle cocoa glaze drip edge line for hand-drawn storybook clarity
  ctx.strokeStyle = 'rgba(74, 44, 42, 0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Crisp glossy comic sheen pills on top-left of glaze
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.74)';
  ctx.lineWidth = Math.max(2.6, height * 0.11);
  ctx.beginPath();
  ctx.moveTo(-rx * 0.66, -ry * 0.44);
  ctx.quadraticCurveTo(-rx * 0.34, -ry * 0.74, -rx * 0.04, -ry * 0.62);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(rx * 0.44, -ry * 0.54, rx * 0.09, ry * 0.09, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // 3. Chunky Toppings
  if (flavor.toppingStyle === 'sprinkles') {
    const count = 11;
    ctx.lineWidth = 3;
    for (let i = 0; i < count; i++) {
      const sx = lerp(-rx * 0.76, rx * 0.76, seededRand(seed, i + 50));
      const sy = lerp(-ry * 0.76, -ry * 0.14, seededRand(seed, i + 80));
      const ang = seededRand(seed, i + 110) * Math.PI;
      const len = 4.6;
      ctx.strokeStyle = flavor.toppingColors[i % flavor.toppingColors.length];
      ctx.beginPath();
      ctx.moveTo(sx - Math.cos(ang) * len * 0.5, sy - Math.sin(ang) * len * 0.5);
      ctx.lineTo(sx + Math.cos(ang) * len * 0.5, sy + Math.sin(ang) * len * 0.5);
      ctx.stroke();
    }
  } else if (flavor.toppingStyle === 'drizzle') {
    ctx.strokeStyle = flavor.toppingColors[0];
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const zigzags = 6;
    for (let i = 0; i <= zigzags; i++) {
      const t = i / zigzags;
      const zx = lerp(-rx * 0.78, rx * 0.78, t);
      const zy = i % 2 === 0 ? -ry * 0.78 : -ry * 0.12;
      if (i === 0) ctx.moveTo(zx, zy);
      else ctx.lineTo(zx, zy);
    }
    ctx.stroke();
  } else if (flavor.toppingStyle === 'crumbs') {
    const count = 13;
    for (let i = 0; i < count; i++) {
      const cx = lerp(-rx * 0.74, rx * 0.74, seededRand(seed, i + 140));
      const cy = lerp(-ry * 0.74, -ry * 0.14, seededRand(seed, i + 170));
      const sz = 2 + seededRand(seed, i + 200) * 1.9;
      ctx.fillStyle = flavor.toppingColors[i % flavor.toppingColors.length];
      ctx.beginPath();
      ctx.roundRect(cx - sz * 0.5, cy - sz * 0.5, sz * 1.2, sz * 0.9, 1);
      ctx.fill();
    }
  } else if (flavor.toppingStyle === 'pearls') {
    const count = 10;
    for (let i = 0; i < count; i++) {
      const px = lerp(-rx * 0.74, rx * 0.74, seededRand(seed, i + 220));
      const py = lerp(-ry * 0.74, -ry * 0.16, seededRand(seed, i + 250));
      ctx.fillStyle = flavor.toppingColors[i % flavor.toppingColors.length];
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore(); // End glaze clip

  // 4. Adorable tiny kawaii face on the lower-center dough belly!
  const faceY = ry * 0.32;
  ctx.fillStyle = 'rgba(255, 118, 146, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-11, faceY + 1.5, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.ellipse(11, faceY + 1.5, 3.2, 2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (faceState === 'happy') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(-6.5, faceY + 0.5, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(6.5, faceY + 0.5, 2.6, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, faceY - 0.5, 2.8, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (faceState === 'dizzy') {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    // > < eyes
    ctx.beginPath();
    ctx.moveTo(-8.5, faceY - 2);
    ctx.lineTo(-5.5, faceY);
    ctx.lineTo(-8.5, faceY + 2);
    ctx.moveTo(8.5, faceY - 2);
    ctx.lineTo(5.5, faceY);
    ctx.lineTo(8.5, faceY + 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, faceY + 1.5, 2.1, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-6.5, faceY, 2.1, 0, Math.PI * 2);
    ctx.arc(6.5, faceY, 2.1, 0, Math.PI * 2);
    ctx.fill();
    // Tiny sparkle dot
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-7.1, faceY - 0.8, 0.75, 0, Math.PI * 2);
    ctx.arc(5.9, faceY - 0.8, 0.75, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.7;
    if (faceState === 'falling') {
      // Excited tiny open 'o' smile while dropping!
      ctx.beginPath();
      ctx.arc(0, faceY + 1, 2.1, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Sweet tiny settled smile
      ctx.beginPath();
      ctx.arc(0, faceY - 0.4, 2.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  }

  // 5. Crisp warm cocoa-brown cartoon outer outline
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(-rx, -ry, width, height, ry);
  ctx.stroke();

  ctx.restore();
}

function drawDropTelegraph(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { falling, cameraY, stack, plateX, plateY } = state;

  const topTargetX = stack.length > 0 ? stack[stack.length - 1].worldX : plateX;
  const topTargetY =
    stack.length > 0
      ? stack[stack.length - 1].worldY - stack[stack.length - 1].height * 0.45
      : plateY;

  for (const d of falling) {
    const screenY = d.y + cameraY;

    // Cute cartoon indicator pointer at top of sky when doughnut is incoming
    if (screenY < 46 && !d.missed) {
      ctx.save();
      const indicatorY = 72;
      ctx.fillStyle = d.flavor.glazeColor;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(d.x, indicatorY + 11);
      ctx.lineTo(d.x - 9, indicatorY - 3);
      ctx.lineTo(d.x + 9, indicatorY - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Soft alignment shadow on top surface when approaching
    if (!d.missed && d.y < topTargetY && topTargetY - d.y < 360) {
      const horizontalDist = Math.abs(d.x - topTargetX);
      const maxShadowDist = d.width * 0.85;
      if (horizontalDist < maxShadowDist) {
        const proximity = 1 - (topTargetY - d.y) / 360;
        const alignFactor = 1 - horizontalDist / maxShadowDist;
        const shadowAlpha = proximity * alignFactor * 0.25;
        const shadowRadiusX = d.width * (0.28 + proximity * 0.18);
        ctx.save();
        ctx.fillStyle = `rgba(74, 44, 42, ${shadowAlpha})`;
        ctx.beginPath();
        ctx.ellipse(d.x, topTargetY + cameraY + 1, shadowRadiusX, 4.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
}

function drawParticles(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { particles, cameraY } = state;
  for (const p of particles) {
    const screenY = p.y + cameraY;
    ctx.save();
    ctx.globalAlpha = clamp(p.alpha, 0, 1);
    ctx.translate(p.x, screenY);
    ctx.rotate(p.rotation);
    ctx.fillStyle = p.color;

    if (p.shape === 'sprinkle') {
      ctx.beginPath();
      ctx.roundRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8, p.size * 0.4);
      ctx.fill();
    } else if (p.shape === 'star') {
      const r = p.size * 1.15;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * (r * 0.4), Math.sin(a + Math.PI / 4) * (r * 0.4));
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawCallouts(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { callouts, cameraY } = state;
  for (const c of callouts) {
    const progress = 1 - c.life / c.maxLife;
    const popScale = progress < 0.16 ? 0.65 + (progress / 0.16) * 0.48 : progress < 0.28 ? 1.13 - ((progress - 0.16) / 0.12) * 0.13 : 1;
    const alpha = progress < 0.15 ? progress / 0.15 : clamp((1 - progress) / 0.48, 0, 1);
    const screenY = c.y + cameraY - progress * 42;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, screenY);
    ctx.scale(popScale, popScale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    ctx.font = '700 22px "Fredoka", "Nunito", sans-serif';
    ctx.lineWidth = 5.5;
    ctx.strokeStyle = INK;
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);

    if (c.subtext) {
      ctx.font = '700 13px "Fredoka", "Nunito", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.strokeText(c.subtext, 0, 22);
      ctx.fillStyle = '#FFF7D6';
      ctx.fillText(c.subtext, 0, 22);
    }
    ctx.restore();
  }
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState
): void {
  ctx.save();

  if (state.shakeX !== 0 || state.shakeY !== 0) {
    ctx.translate(state.shakeX, state.shakeY);
  }

  // 1. Pastel Cartoon Sky & Twinkling Stratosphere
  const alt = drawSky(ctx, state);

  // 2. Two-Tone Graphic Cartoon Clouds
  drawClouds(ctx, state, alt);

  // 3. Breeze Streaks
  drawWindStreaks(ctx, state);

  // 4. Cozy Neighborhood, Mint Fence, Blossom Trees, Donut Bakery Shop & Brick Sidewalk
  drawCozyWorldBackdrop(ctx, state);

  // 5. Altitude Ruler on right edge
  drawAltitudeRuler(ctx, state, alt);

  // 6. Chibi Baker Character & Ceramic Plate
  drawChibiBakerAndPlate(ctx, state);

  // 7. Incoming Drop Telegraph & Alignment Shadow
  drawDropTelegraph(ctx, state);

  // 8. Stacked Kawaii Doughnuts (bottom to top)
  for (let i = 0; i < state.stack.length; i++) {
    const item = state.stack[i];
    const face =
      item.squashTimer > 0.25
        ? 'happy'
        : state.stabilityRatio > 0.68 && i >= state.stack.length - 2
          ? 'dizzy'
          : 'calm';

    drawDoughnutShape(
      ctx,
      item.worldX,
      item.worldY + state.cameraY,
      item.width,
      item.height,
      item.flavor,
      item.seed,
      item.tilt,
      item.squashTimer,
      true,
      face
    );
  }

  // 9. Falling Kawaii Doughnuts
  for (const d of state.falling) {
    drawDoughnutShape(
      ctx,
      d.x,
      d.y + state.cameraY,
      d.width,
      d.height,
      d.flavor,
      d.seed,
      d.rotation,
      0,
      false,
      d.missed && !state.isTitleDemo ? 'dizzy' : 'falling'
    );
  }

  // 10. Tumbled Doughnuts
  for (const t of state.tumbled) {
    drawDoughnutShape(
      ctx,
      t.x,
      t.y + state.cameraY,
      t.width,
      t.height,
      t.flavor,
      t.seed,
      t.rotation,
      0,
      false,
      'dizzy'
    );
  }

  // 11. Particles & Chunky Cartoon Callouts
  drawParticles(ctx, state);
  drawCallouts(ctx, state);

  ctx.restore();
}
