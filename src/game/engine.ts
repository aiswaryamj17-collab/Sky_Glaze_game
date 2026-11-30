import { pickDoughnutFlavor } from './flavors';
import { renderGameFrame } from './renderer';
import { soundEngine } from './sound';
import {
  BakerCharacter,
  BakerMood,
  Cloud,
  FallingDoughnut,
  FloatingCallout,
  GameOverDetail,
  GameState,
  HudSnapshot,
  Particle,
  StackedDoughnut,
  TumbledDoughnut,
  WindStreak,
} from './types';

const BEST_STACK_KEY = 'sky_glaze_best_stack_v1';
const BEST_SCORE_KEY = 'sky_glaze_best_score_v1';
const CHARACTER_KEY = 'sky_glaze_character_v1';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export class SkyGlazeEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedTime = 0;

  // Viewport logical CSS pixels
  private width = 960;
  private height = 640;

  // Game state
  private state: GameState = 'TITLE_MENU';
  private pendingGameOverTimer = 0;
  private pendingGameOverDetail: GameOverDetail | null = null;

  // Score & records
  private score = 0;
  private peakStacked = 0;
  private bestStacked = 0;
  private previousBestStacked = 0;
  private bestScore = 0;
  private streak = 0;
  private perfectCount = 0;
  private gameOverDetail: GameOverDetail | null = null;

  // World & Camera
  private groundY = 580;
  private plateY = 480;
  private cameraY = 0;
  private targetCameraY = 0;

  // Plate & Input
  private plateWidth = 132;
  private plateX = 480;
  private targetPlateX = 480;
  private plateVx = 0;
  private prevPlateVx = 0;
  private inputMode: 'pointer' | 'keyboard' = 'pointer';
  private keys = { left: false, right: false };

  // Baker expression & character
  private bakerMood: BakerMood = 'calm';
  private character: BakerCharacter = 'pip';
  private happyTimer = 0;

  // Entities
  private nextId = 1;
  private stack: StackedDoughnut[] = [];
  private falling: FallingDoughnut[] = [];
  private tumbled: TumbledDoughnut[] = [];
  private particles: Particle[] = [];
  private callouts: FloatingCallout[] = [];
  private clouds: Cloud[] = [];
  private windStreaks: WindStreak[] = [];

  // Tower sway physics (damped spring)
  private swayAngle = 0;
  private swayVelocity = 0;
  private stabilityRatio = 0;

  // Spawner & wind
  private spawnCooldown = 0.6;
  private lastFlavorId: string | undefined;
  private windStrength = 0;
  private targetWindStrength = 0;
  private windChangeTimer = 6;

  // Screen micro-shake
  private shakeMagnitude = 0;
  private shakeX = 0;
  private shakeY = 0;

  // Title screen ambient demo timer
  private demoSpawnTimer = 0.5;

  // HUD throttling
  private hudDirty = true;
  private lastHudPushTime = 0;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;

    this.loadRecords();
    this.handleResize();
    this.initEnvironment();
    this.plateX = this.width * 0.5;
    this.targetPlateX = this.plateX;

    this.pushHud(true);
  }

  private loadRecords(): void {
    try {
      this.bestStacked = parseInt(localStorage.getItem(BEST_STACK_KEY) || '0', 10) || 0;
      this.bestScore = parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10) || 0;
      const savedChar = localStorage.getItem(CHARACTER_KEY);
      if (savedChar === 'pip' || savedChar === 'sunny' || savedChar === 'mochi') {
        this.character = savedChar;
      }
    } catch {
      this.bestStacked = 0;
      this.bestScore = 0;
    }
  }

  public setCharacter(next: BakerCharacter): void {
    soundEngine.playClick();
    this.character = next;
    try {
      localStorage.setItem(CHARACTER_KEY, next);
    } catch {
      // Ignore storage failures
    }
    this.happyTimer = 0.6;
    this.pushHud(true);
  }

  private saveRecords(): void {
    try {
      localStorage.setItem(BEST_STACK_KEY, String(this.bestStacked));
      localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
    } catch {
      // Ignore storage failures
    }
  }

  public handleResize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect?.width ?? window.innerWidth));
    const h = Math.max(420, Math.floor(rect?.height ?? window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const prevGroundY = this.groundY;
    this.groundY = h - 56;
    this.plateY = this.groundY - 108;
    this.plateWidth = w < 520 ? 116 : 136;

    // Preserve relative plate X if viewport resized mid-game
    const margin = this.plateWidth * 0.5 + 16;
    this.plateX = clamp(this.plateX, margin, this.width - margin);
    this.targetPlateX = clamp(this.targetPlateX, margin, this.width - margin);

    // Shift existing falling doughnuts vertically if viewport height shifted
    const deltaY = this.groundY - prevGroundY;
    if (Math.abs(deltaY) > 1 && prevGroundY > 0) {
      for (const d of this.falling) {
        d.y += deltaY;
      }
    }
    this.recomputeStackPositions();
  }

  private initEnvironment(): void {
    this.clouds = [];
    for (let i = 0; i < 9; i++) {
      this.clouds.push({
        x: Math.random() * (this.width + 200) - 100,
        y: Math.random() * this.height,
        scale: 0.65 + Math.random() * 0.75,
        speed: 8 + Math.random() * 14,
        opacity: 0.42 + Math.random() * 0.34,
        layer: i % 2,
      });
    }

    this.windStreaks = [];
    for (let i = 0; i < 14; i++) {
      this.windStreaks.push({
        x: Math.random() * this.width,
        y: 70 + Math.random() * (this.height - 140),
        length: 34 + Math.random() * 48,
        speed: 220 + Math.random() * 160,
        alpha: 0.16 + Math.random() * 0.2,
      });
    }
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      // Clamp dt to prevent huge physics jumps on tab switch
      const dt = Math.min(rawDt, 0.05);
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  public startGame(): void {
    soundEngine.playClick();
    this.state = 'PLAYING';
    this.score = 0;
    this.peakStacked = 0;
    this.previousBestStacked = this.bestStacked;
    this.streak = 0;
    this.perfectCount = 0;
    this.gameOverDetail = null;
    this.pendingGameOverTimer = 0;
    this.pendingGameOverDetail = null;

    this.stack = [];
    this.falling = [];
    this.tumbled = [];
    this.particles = [];
    this.callouts = [];

    this.cameraY = 0;
    this.targetCameraY = 0;
    this.plateX = this.width * 0.5;
    this.targetPlateX = this.plateX;
    this.plateVx = 0;
    this.prevPlateVx = 0;

    this.swayAngle = 0;
    this.swayVelocity = 0;
    this.stabilityRatio = 0;
    this.bakerMood = 'calm';
    this.happyTimer = 0;
    this.windStrength = 0;
    this.targetWindStrength = 0;
    this.windChangeTimer = 6;
    this.shakeMagnitude = 0;
    this.lastFlavorId = undefined;

    // Spawn the very first doughnut promptly near center-ish so gameplay starts immediately
    this.spawnCooldown = 0.25;
    this.pushHud(true);
  }

  public pauseGame(): void {
    if (this.state !== 'PLAYING' || this.pendingGameOverTimer > 0) return;
    soundEngine.playClick();
    this.state = 'PAUSED';
    this.keys.left = false;
    this.keys.right = false;
    this.pushHud(true);
  }

  public resumeGame(): void {
    if (this.state !== 'PAUSED') return;
    soundEngine.playClick();
    this.state = 'PLAYING';
    this.lastTimestamp = performance.now();
    this.pushHud(true);
  }

  public returnToTitle(): void {
    soundEngine.playClick();
    this.state = 'TITLE_MENU';
    this.stack = [];
    this.falling = [];
    this.tumbled = [];
    this.particles = [];
    this.callouts = [];
    this.cameraY = 0;
    this.targetCameraY = 0;
    this.pendingGameOverTimer = 0;
    this.gameOverDetail = null;
    this.bakerMood = 'calm';
    this.pushHud(true);
  }

  public setPointerX(clientX: number): void {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const margin = this.plateWidth * 0.5 + 16;
    this.inputMode = 'pointer';
    this.targetPlateX = clamp(localX, margin, this.width - margin);
  }

  public setKeyState(direction: 'left' | 'right', pressed: boolean): void {
    this.keys[direction] = pressed;
    if (pressed) {
      this.inputMode = 'keyboard';
    }
  }

  public getState(): GameState {
    return this.state;
  }

  private getDoughnutDimensions(widthFactor: number): { width: number; height: number } {
    const baseW = this.width < 520 ? 74 : 86;
    const baseH = this.width < 520 ? 28 : 32;
    return {
      width: Math.round(baseW * widthFactor),
      height: baseH,
    };
  }

  private getPlayCorridor(): { left: number; right: number } {
    const maxCorridor = 760;
    const margin = Math.max(70, this.plateWidth * 0.65);
    const usable = Math.max(220, this.width - margin * 2);
    const corridorW = Math.min(usable, maxCorridor);
    const center = this.width * 0.5;
    return {
      left: center - corridorW * 0.5,
      right: center + corridorW * 0.5,
    };
  }

  private getTopCatchTarget(): { x: number; y: number; width: number } {
    if (this.stack.length === 0) {
      return {
        x: this.plateX,
        y: this.plateY - 3,
        width: this.plateWidth,
      };
    }
    const top = this.stack[this.stack.length - 1];
    return {
      x: top.worldX,
      y: top.worldY - top.height * 0.42,
      width: top.width,
    };
  }

  private spawnDoughnut(): void {
    const flavor = pickDoughnutFlavor(this.stack.length, this.lastFlavorId);
    this.lastFlavorId = flavor.id;

    const dims = this.getDoughnutDimensions(flavor.widthFactor);
    const corridor = this.getPlayCorridor();

    // Calculate fall speed smoothly scaling with stack height
    const level = this.stack.length;
    const baseFallSpeed = 205 + Math.min(level * 9.5, 225) + (flavor.isBonus ? 28 : 0);

    // Spawn just above the visible sky top
    const spawnY = -this.cameraY - dims.height - 28;

    // Fairness Spawner: ensure horizontal distance from the previous falling doughnut (or plate) is always comfortably reachable
    let spawnX: number;
    if (this.stack.length === 0 && this.falling.length === 0) {
      // Friendly opening drop near center
      const offset = (Math.random() - 0.5) * Math.min(240, corridor.right - corridor.left);
      spawnX = clamp(this.width * 0.5 + offset, corridor.left, corridor.right);
    } else {
      const anchorX =
        this.falling.length > 0
          ? this.falling[this.falling.length - 1].x
          : this.getTopCatchTarget().x;

      // Maximum reachable horizontal travel between consecutive catches
      const catchPlaneY = this.getTopCatchTarget().y;
      const fallDistance = Math.max(260, catchPlaneY - spawnY);
      const flightTime = fallDistance / baseFallSpeed;
      const maxJump =
        this.falling.length > 0
          ? Math.min(310, Math.max(150, flightTime * 210))
          : Math.min(corridor.right - corridor.left, 440);

      // Pick a varied position within fair jump distance, avoiding repetitive identical X drops
      let candidate = anchorX;
      for (let tries = 0; tries < 6; tries++) {
        const delta = (Math.random() * 2 - 1) * maxJump;
        candidate = clamp(anchorX + delta, corridor.left, corridor.right);
        if (Math.abs(candidate - anchorX) > 65) break;
      }
      spawnX = candidate;
    }

    this.falling.push({
      id: this.nextId++,
      x: spawnX,
      y: spawnY,
      vx: this.windStrength * 36,
      vy: baseFallSpeed,
      width: dims.width,
      height: dims.height,
      rotation: (Math.random() - 0.5) * 0.14,
      angularVelocity: (Math.random() - 0.5) * 0.35,
      flavor,
      seed: Math.random() * 1000,
      missed: false,
    });
  }

  private spawnCatchParticles(x: number, y: number, flavorColors: string[], isPerfect: boolean): void {
    const count = isPerfect ? 20 : 11;
    const palette = isPerfect
      ? ['#FDE047', '#F59E0B', '#FFFFFF', ...flavorColors]
      : ['#FFF7ED', ...flavorColors];

    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI; // Upward fan
      const speed = (isPerfect ? 120 : 75) + Math.random() * (isPerfect ? 175 : 110);
      const life = 0.42 + Math.random() * 0.36;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 32,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: isPerfect && i % 3 === 0 ? 5.2 : 2.6 + Math.random() * 2.4,
        color: palette[i % palette.length],
        alpha: 1,
        life,
        maxLife: life,
        shape: isPerfect && i % 3 === 0 ? 'star' : i % 2 === 0 ? 'sprinkle' : 'circle',
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9,
      });
    }
  }

  private spawnSplatParticles(x: number, y: number, glazeColor: string): void {
    const colors = [glazeColor, '#D39246', '#FFF7ED'];
    for (let i = 0; i < 16; i++) {
      const angle = -Math.PI * 0.95 + Math.random() * Math.PI * 0.9;
      const speed = 70 + Math.random() * 150;
      const life = 0.45 + Math.random() * 0.3;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 3 + Math.random() * 3.5,
        color: colors[i % colors.length],
        alpha: 1,
        life,
        maxLife: life,
        shape: i % 2 === 0 ? 'circle' : 'sprinkle',
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
      });
    }
  }

  private addCallout(x: number, y: number, text: string, color: string, subtext?: string): void {
    this.callouts.push({
      id: this.nextId++,
      x: clamp(x, 86, this.width - 86),
      y,
      text,
      subtext,
      color,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  private update(dt: number): void {
    this.elapsedTime += dt;

    // Always animate clouds subtly
    for (const c of this.clouds) {
      c.x += (c.speed + this.windStrength * 28) * dt;
      if (c.x > this.width + 140) c.x = -140;
      if (c.x < -140) c.x = this.width + 140;
    }

    // Wind streaks
    if (Math.abs(this.windStrength) > 0.05) {
      for (const s of this.windStreaks) {
        s.x += s.speed * Math.sign(this.windStrength) * (0.4 + Math.abs(this.windStrength)) * dt;
        if (s.x > this.width + 90) {
          s.x = -90;
          s.y = 70 + Math.random() * (this.height - 140);
        } else if (s.x < -90) {
          s.x = this.width + 90;
          s.y = 70 + Math.random() * (this.height - 140);
        }
      }
    }

    if (this.state === 'PAUSED') {
      return;
    }

    if (this.state === 'TITLE_MENU') {
      this.updateTitleDemo(dt);
      return;
    }

    // Update particles & floating callouts in PLAYING and GAME_OVER
    this.updateEffects(dt);

    // Update tumbled doughnuts if tower fell
    this.updateTumbled(dt);

    // Decay micro-shake
    if (this.shakeMagnitude > 0.1) {
      this.shakeMagnitude *= Math.exp(-16 * dt);
      this.shakeX = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      this.shakeY = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
    } else {
      this.shakeMagnitude = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.state === 'GAME_OVER') {
      // Gently let any missed falling doughnuts settle off-screen
      for (const d of this.falling) {
        d.vy += 980 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rotation += d.angularVelocity * dt;
      }
      this.falling = this.falling.filter((d) => d.y + this.cameraY < this.height + 160);
      return;
    }

    // --- ACTIVE PLAYING LOOP ---

    // 1. Plate horizontal movement (strictly left & right)
    const margin = this.plateWidth * 0.5 + 16;
    const prevX = this.plateX;
    this.prevPlateVx = this.plateVx;

    if (this.inputMode === 'keyboard') {
      const accel = 4200;
      const maxSpeed = 840;
      const moveDir = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      if (moveDir !== 0) {
        this.plateVx += moveDir * accel * dt;
        this.plateVx = clamp(this.plateVx, -maxSpeed, maxSpeed);
      } else {
        this.plateVx *= Math.exp(-18 * dt);
        if (Math.abs(this.plateVx) < 4) this.plateVx = 0;
      }
      this.plateX = clamp(this.plateX + this.plateVx * dt, margin, this.width - margin);
      this.targetPlateX = this.plateX;
    } else {
      // Responsive pointer/touch slide
      const followRate = 1 - Math.exp(-26 * dt);
      this.plateX += (this.targetPlateX - this.plateX) * followRate;
      this.plateX = clamp(this.plateX, margin, this.width - margin);
      this.plateVx = dt > 0.0001 ? (this.plateX - prevX) / dt : 0;
    }

    // 2. Smooth wind transitions at higher stacks (12+)
    if (this.stack.length >= 12 && this.pendingGameOverTimer === 0) {
      this.windChangeTimer -= dt;
      if (this.windChangeTimer <= 0) {
        this.windChangeTimer = 5.5 + Math.random() * 4.5;
        const maxWind = Math.min(0.55, 0.22 + (this.stack.length - 12) * 0.02);
        this.targetWindStrength = (Math.random() * 2 - 1) * maxWind;
      }
    } else {
      this.targetWindStrength = 0;
    }
    this.windStrength += (this.targetWindStrength - this.windStrength) * Math.min(1, dt * 1.4);

    // 3. Stack sway spring physics (gentle playful inertia, never cheap)
    const plateAccel = dt > 0.0001 ? clamp((this.plateVx - this.prevPlateVx) / dt, -5200, 5200) : 0;
    const heightWeight = clamp(this.stack.length / 18, 0, 1);
    const springK = 26;
    const damping = 6.2;

    // Inertia impulse opposite to plate acceleration + subtle breeze lean
    const swayImpulse = -plateAccel * 0.000012 * heightWeight + this.windStrength * 0.06 * heightWeight;
    const swayAccel = -springK * this.swayAngle - damping * this.swayVelocity + swayImpulse * 14;
    this.swayVelocity += swayAccel * dt;
    this.swayAngle = clamp(this.swayAngle + this.swayVelocity * dt, -0.26, 0.26);

    // Compute world coordinates of every stacked doughnut + check tower balance
    const balanceMetrics = this.recomputeStackPositions(dt);
    this.stabilityRatio = balanceMetrics.stabilityRatio;

    // 4. Baker expression updates
    if (this.pendingGameOverTimer > 0) {
      this.bakerMood = 'shocked';
    } else if (this.happyTimer > 0) {
      this.happyTimer -= dt;
      this.bakerMood = 'happy';
    } else if (this.stabilityRatio > 0.66) {
      this.bakerMood = 'nervous';
    } else {
      this.bakerMood = 'calm';
    }

    // 5. Check if tower toppled from extreme off-center stacking
    if (this.pendingGameOverTimer === 0 && balanceMetrics.toppled) {
      this.triggerToppleGameOver(balanceMetrics.toppleIndex, balanceMetrics.toppleDir);
    }

    // 6. Camera smoothly pans up as stack climbs
    const topTarget = this.getTopCatchTarget();
    const desiredTopScreenY = this.height * 0.58;
    this.targetCameraY = Math.max(0, desiredTopScreenY - topTarget.y);
    this.cameraY += (this.targetCameraY - this.cameraY) * (1 - Math.exp(-5.5 * dt));

    // 7. Pending game over short dramatic beat so player clearly sees the drop/topple
    if (this.pendingGameOverTimer > 0) {
      this.pendingGameOverTimer -= dt;
      this.updateFallingDoughnuts(dt, true);
      if (this.pendingGameOverTimer <= 0 && this.pendingGameOverDetail) {
        this.finalizeGameOver(this.pendingGameOverDetail);
      }
      return;
    }

    // 8. Doughnut Spawner (fair cadence)
    this.spawnCooldown -= dt;
    const maxConcurrent = this.stack.length >= 9 ? 2 : 1;
    const canSpawnSecond =
      this.falling.length === 0 ||
      (this.falling.length < maxConcurrent &&
        this.falling.every((d) => d.y + this.cameraY > this.height * 0.34));

    if (this.spawnCooldown <= 0 && canSpawnSecond) {
      this.spawnDoughnut();
      const baseInterval = Math.max(0.72, 1.65 - this.stack.length * 0.032);
      this.spawnCooldown = baseInterval;
    }

    // 9. Update falling doughnuts & check catches / misses
    this.updateFallingDoughnuts(dt, false);

    // Periodic HUD sync when wind or stability warning changes
    if (this.hudDirty || this.elapsedTime - this.lastHudPushTime > 0.12) {
      this.pushHud(false);
    }
  }

  private updateTitleDemo(dt: number): void {
    // Gentle idle plate hover & ambient falling doughnuts in background behind title card
    const margin = this.plateWidth * 0.5 + 24;
    const swayX = this.width * 0.5 + Math.sin(this.elapsedTime * 0.65) * Math.min(130, this.width * 0.22);
    const prevX = this.plateX;
    this.plateX = clamp(swayX, margin, this.width - margin);
    this.plateVx = dt > 0.0001 ? (this.plateX - prevX) / dt : 0;

    this.demoSpawnTimer -= dt;
    if (this.demoSpawnTimer <= 0 && this.falling.length < 4) {
      this.demoSpawnTimer = 1.35 + Math.random() * 0.9;
      const flavor = pickDoughnutFlavor(0, this.lastFlavorId);
      this.lastFlavorId = flavor.id;
      const dims = this.getDoughnutDimensions(flavor.widthFactor);
      this.falling.push({
        id: this.nextId++,
        x: 60 + Math.random() * Math.max(120, this.width - 120),
        y: -dims.height - 20,
        vx: (Math.random() - 0.5) * 18,
        vy: 95 + Math.random() * 55,
        width: dims.width,
        height: dims.height,
        rotation: (Math.random() - 0.5) * 0.35,
        angularVelocity: (Math.random() - 0.5) * 0.4,
        flavor,
        seed: Math.random() * 1000,
        missed: true, // Decorative on title screen
      });
    }

    for (const d of this.falling) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rotation += d.angularVelocity * dt;
    }
    this.falling = this.falling.filter((d) => d.y < this.height + 80);
  }

  private recomputeStackPositions(dt = 0): {
    stabilityRatio: number;
    toppled: boolean;
    toppleIndex: number;
    toppleDir: number;
  } {
    let curX = this.plateX;
    let curY = this.plateY;

    let maxStabilityRatio = 0;
    let toppled = false;
    let toppleIndex = -1;
    let toppleDir = 1;

    // Cumulative lean from plate center (excluding sway)
    let cumulativeOffset = 0;

    for (let i = 0; i < this.stack.length; i++) {
      const item = this.stack[i];
      if (dt > 0 && item.squashTimer > 0) {
        item.squashTimer = Math.max(0, item.squashTimer - dt * 3.4);
      }

      const heightFactor = i === 0 ? 0 : Math.pow(i, 1.28) * 1.45;
      const swayShift = this.swayAngle * heightFactor * 2.1;

      cumulativeOffset += item.offsetX;
      const stepY = i === 0 ? item.height * 0.44 : item.height * 0.74;
      curY -= stepY;
      curX = this.plateX + cumulativeOffset + swayShift;

      item.worldX = curX;
      item.worldY = curY;

      // Subtle visual tilt combining local overhang + dynamic tower sway
      const localTilt = clamp(item.offsetX * 0.0026 + this.swayAngle * (0.28 + i * 0.04), -0.32, 0.32);
      item.tilt = localTilt;

      // Evaluate local overhang stability for stacks >= 3
      if (i >= 2) {
        // Weighted overhang from base + upper sway
        const baseDeviation = Math.abs(cumulativeOffset + swayShift * 0.85);
        const safeLimit = item.width * 0.84;
        const ratio = baseDeviation / safeLimit;
        if (ratio > maxStabilityRatio) {
          maxStabilityRatio = ratio;
        }
        if (ratio >= 1.0 && !toppled) {
          toppled = true;
          toppleIndex = Math.max(1, i - 1);
          toppleDir = Math.sign(cumulativeOffset + swayShift) || 1;
        }
      }
    }

    return {
      stabilityRatio: clamp(maxStabilityRatio, 0, 1),
      toppled,
      toppleIndex,
      toppleDir,
    };
  }

  private updateFallingDoughnuts(dt: number, endingRun: boolean): void {
    const catchTarget = this.getTopCatchTarget();
    const toRemove = new Set<number>();

    for (const d of this.falling) {
      const prevY = d.y;

      // Gentle wind drift while falling
      if (!d.missed) {
        const targetVx = this.windStrength * 52;
        d.vx += (targetVx - d.vx) * Math.min(1, dt * 3.5);
      } else {
        d.vy += 940 * dt;
      }

      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rotation += d.angularVelocity * dt;

      // Keep active falling doughnuts gently inside viewport edges during wind
      if (!d.missed) {
        const minX = d.width * 0.5 + 14;
        const maxX = this.width - d.width * 0.5 - 14;
        if (d.x < minX) {
          d.x = minX;
          d.vx = Math.abs(d.vx) * 0.3;
        } else if (d.x > maxX) {
          d.x = maxX;
          d.vx = -Math.abs(d.vx) * 0.3;
        }
      }

      // Check landing against top of stack (or plate)
      if (!endingRun && !d.missed) {
        const bottomPrev = prevY + d.height * 0.36;
        const bottomNow = d.y + d.height * 0.36;

        if (bottomPrev <= catchTarget.y + 22 && bottomNow >= catchTarget.y) {
          const dx = d.x - catchTarget.x;
          const allowedHalf =
            this.stack.length === 0
              ? this.plateWidth * 0.48
              : (catchTarget.width * 0.5 + d.width * 0.24) * 0.82;

          if (Math.abs(dx) <= allowedHalf) {
            this.handleDoughnutCatch(d, dx);
            toRemove.add(d.id);
            continue;
          } else if (Math.abs(dx) <= allowedHalf + d.width * 0.36) {
            // Rim graze — knocks off edge and falls!
            d.missed = true;
            d.vx = Math.sign(dx) * (120 + Math.random() * 50);
            d.vy = -85;
            d.angularVelocity = Math.sign(dx) * 5.2;
            this.triggerMissGameOver(d);
            continue;
          }
        }

        // Clean miss: slipped completely past the catch plane!
        if (bottomNow > catchTarget.y + 42) {
          d.missed = true;
          this.triggerMissGameOver(d);
        }
      }

      // Splat burst when a missed doughnut hits the bakery counter
      if (d.missed && d.y + d.height * 0.4 >= this.groundY - 12 && prevY + d.height * 0.4 < this.groundY - 12) {
        this.spawnSplatParticles(d.x, this.groundY - 14, d.flavor.glazeColor);
        toRemove.add(d.id);
      }

      if (d.y + this.cameraY > this.height + 140) {
        toRemove.add(d.id);
      }
    }

    if (toRemove.size > 0) {
      this.falling = this.falling.filter((d) => !toRemove.has(d.id));
    }
  }

  private handleDoughnutCatch(d: FallingDoughnut, rawDx: number): void {
    const perfectThreshold = this.stack.length === 0 ? 18 : 13;
    const isPerfect = Math.abs(rawDx) <= perfectThreshold;

    // On a Perfect catch, gently settle closer to center so skilled play stabilizes the tower
    const offsetX = isPerfect ? rawDx * 0.24 : rawDx;

    const stackedItem: StackedDoughnut = {
      id: d.id,
      flavor: d.flavor,
      width: d.width,
      height: d.height,
      offsetX,
      worldX: d.x,
      worldY: d.y,
      squashTimer: 1.0,
      tilt: 0,
      seed: d.seed,
      wasPerfect: isPerfect,
    };

    // Ripple tiny cushion compression down top 3 doughnuts
    for (let i = Math.max(0, this.stack.length - 3); i < this.stack.length; i++) {
      const depth = this.stack.length - i;
      this.stack[i].squashTimer = Math.max(this.stack[i].squashTimer, 0.55 / depth);
    }

    this.stack.push(stackedItem);
    this.peakStacked = Math.max(this.peakStacked, this.stack.length);
    this.recomputeStackPositions();

    const newCount = this.stack.length;
    const bonusBase = d.flavor.isBonus ? 3 : 1;

    if (isPerfect) {
      this.streak += 1;
      this.perfectCount += 1;
      const streakBonus = Math.min(this.streak, 5);
      this.score += bonusBase + streakBonus;
      // Rewarding stabilization on Perfect catch
      this.swayVelocity *= 0.45;
      this.swayAngle *= 0.65;
      this.happyTimer = 0.65;
      soundEngine.playPerfectCatch(this.streak);
      this.spawnCatchParticles(
        stackedItem.worldX,
        stackedItem.worldY - stackedItem.height * 0.35,
        [d.flavor.glazeColor, ...d.flavor.toppingColors],
        true
      );
      this.addCallout(
        stackedItem.worldX,
        stackedItem.worldY - 34,
        d.flavor.isBonus ? 'GOLDEN PERFECT!' : 'PERFECT!',
        '#FFE169',
        this.streak > 1 ? `${this.streak}x STREAK` : undefined
      );
    } else {
      this.streak = 0;
      this.score += bonusBase;
      // Add subtle catch impulse to tower sway proportional to off-center landing
      this.swayVelocity += clamp(rawDx * 0.0022, -0.09, 0.09);
      soundEngine.playCatch(newCount);
      this.spawnCatchParticles(
        stackedItem.worldX,
        stackedItem.worldY - stackedItem.height * 0.35,
        [d.flavor.glazeColor, ...d.flavor.toppingColors],
        false
      );
      if (d.flavor.isBonus) {
        this.addCallout(stackedItem.worldX, stackedItem.worldY - 32, 'GOLDEN +3!', '#FFE169');
      }
    }

    // Milestone chime & callout every 5 doughnuts
    if (newCount > 0 && newCount % 5 === 0) {
      soundEngine.playMilestone();
      this.happyTimer = 0.9;
      this.addCallout(
        stackedItem.worldX,
        stackedItem.worldY - 64,
        `${newCount} STACKED!`,
        '#FF9EB5'
      );
    }

    // Update personal bests live
    if (newCount > this.bestStacked) {
      this.bestStacked = newCount;
      this.saveRecords();
    }
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.saveRecords();
    }

    // Ensure next doughnut arrives smoothly with zero dead-air feeling
    if (this.falling.length <= 1) {
      this.spawnCooldown = Math.min(this.spawnCooldown, Math.max(0.22, 0.52 - newCount * 0.01));
    }

    this.hudDirty = true;
    this.pushHud(true);
  }

  private triggerMissGameOver(missedDoughnut: FallingDoughnut): void {
    if (this.pendingGameOverTimer > 0) return;
    soundEngine.playDropGameOver();
    this.bakerMood = 'shocked';
    this.shakeMagnitude = 6.5;
    this.pendingGameOverTimer = 0.55;

    const isNewBest = this.peakStacked > 0 && this.peakStacked > this.previousBestStacked;
    this.pendingGameOverDetail = {
      reason: 'missed',
      flavorName: missedDoughnut.flavor.name,
      message: `A ${missedDoughnut.flavor.name.toLowerCase()} doughnut slipped past your stack.`,
      isNewBest,
    };
  }

  private triggerToppleGameOver(toppleIndex: number, dir: number): void {
    if (this.pendingGameOverTimer > 0) return;
    soundEngine.playDropGameOver();
    this.bakerMood = 'shocked';
    this.shakeMagnitude = 8.5;
    this.pendingGameOverTimer = 0.65;

    // Detach upper doughnuts into physics-tumbled pieces
    const fallingPieces = this.stack.splice(toppleIndex);
    fallingPieces.forEach((item, idx) => {
      this.tumbled.push({
        x: item.worldX,
        y: item.worldY,
        vx: dir * (85 + idx * 34 + Math.random() * 40),
        vy: -75 - idx * 24,
        width: item.width,
        height: item.height,
        rotation: item.tilt,
        vr: dir * (3.2 + Math.random() * 2.5),
        flavor: item.flavor,
        seed: item.seed,
      });
    });

    const isNewBest = this.peakStacked > 0 && this.peakStacked > this.previousBestStacked;
    this.pendingGameOverDetail = {
      reason: 'toppled',
      flavorName: fallingPieces[fallingPieces.length - 1]?.flavor.name ?? 'doughnut',
      message: 'The tower leaned too far and lost its balance.',
      isNewBest,
    };
  }

  private finalizeGameOver(detail: GameOverDetail): void {
    this.state = 'GAME_OVER';
    this.gameOverDetail = detail;
    this.pendingGameOverTimer = 0;
    this.pendingGameOverDetail = null;
    this.keys.left = false;
    this.keys.right = false;
    this.pushHud(true);
  }

  private updateTumbled(dt: number): void {
    if (this.tumbled.length === 0) return;
    for (const t of this.tumbled) {
      t.vy += 980 * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.rotation += t.vr * dt;
    }
    this.tumbled = this.tumbled.filter((t) => t.y + this.cameraY < this.height + 160);
  }

  private updateEffects(dt: number): void {
    for (const p of this.particles) {
      p.vy += 460 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;
      p.life -= dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const c of this.callouts) {
      c.life -= dt;
    }
    this.callouts = this.callouts.filter((c) => c.life > 0);
  }

  private getAltitudeMeters(): number {
    if (this.stack.length === 0) return 0;
    const top = this.stack[this.stack.length - 1];
    const pxHeight = Math.max(0, this.plateY - (top.worldY - top.height * 0.5));
    return Number((pxHeight / 100).toFixed(1));
  }

  private pushHud(force: boolean): void {
    if (!force && !this.hudDirty && this.elapsedTime - this.lastHudPushTime < 0.12) return;
    this.hudDirty = false;
    this.lastHudPushTime = this.elapsedTime;

    this.onHudUpdate({
      state: this.state,
      stacked: this.peakStacked,
      score: this.score,
      bestStacked: this.bestStacked,
      bestScore: this.bestScore,
      streak: this.streak,
      perfectCount: this.perfectCount,
      altitudeMeters: this.getAltitudeMeters(),
      windStrength: this.windStrength,
      stabilityWarning: this.state === 'PLAYING' && this.stabilityRatio > 0.66,
      gameOverDetail: this.gameOverDetail,
      character: this.character,
    });
  }

  private render(): void {
    renderGameFrame(this.ctx, {
      width: this.width,
      height: this.height,
      time: this.elapsedTime,
      cameraY: this.cameraY,
      groundY: this.groundY,
      plateX: this.plateX,
      plateY: this.plateY,
      plateWidth: this.plateWidth,
      plateVx: this.plateVx,
      bakerMood: this.bakerMood,
      character: this.character,
      stack: this.stack,
      falling: this.falling,
      tumbled: this.tumbled,
      particles: this.particles,
      callouts: this.callouts,
      clouds: this.clouds,
      windStreaks: this.windStreaks,
      windStrength: this.windStrength,
      stabilityRatio: this.stabilityRatio,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      isTitleDemo: this.state === 'TITLE_MENU',
    });
  }
}
