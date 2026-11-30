export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type ToppingStyle = 'sprinkles' | 'drizzle' | 'crumbs' | 'pearls' | 'none';

export interface DoughnutFlavor {
  id: string;
  name: string;
  doughTop: string;
  doughBase: string;
  doughShadow: string;
  glazeColor: string;
  glazeHighlight: string;
  glazeShadow: string;
  toppingStyle: ToppingStyle;
  toppingColors: string[];
  widthFactor: number; // 1.0 standard, slightly varied for personality
  isBonus?: boolean;
}

export interface FallingDoughnut {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  rotation: number;
  angularVelocity: number;
  flavor: DoughnutFlavor;
  seed: number;
  missed: boolean; // true once it slips below catch plane or knocks off
}

export interface StackedDoughnut {
  id: number;
  flavor: DoughnutFlavor;
  width: number;
  height: number;
  /** Horizontal offset from the center of the doughnut directly below (or plate for index 0) */
  offsetX: number;
  /** World X computed every frame from plate + cumulative offsets + sway */
  worldX: number;
  /** World Y computed every frame from plate surface upward */
  worldY: number;
  /** Subtle squash & stretch animation progress (0 = settled, >0 = fresh landing) */
  squashTimer: number;
  /** Visual tilt in radians caused by sway + offset overhang */
  tilt: number;
  seed: number;
  wasPerfect: boolean;
}

export interface TumbledDoughnut {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  rotation: number;
  vr: number;
  flavor: DoughnutFlavor;
  seed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  shape: 'circle' | 'sprinkle' | 'star';
  rotation: number;
  vr: number;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
  layer: number; // 0 = far, 1 = mid
}

export interface WindStreak {
  x: number;
  y: number;
  length: number;
  speed: number;
  alpha: number;
}

export interface GameOverDetail {
  reason: 'missed' | 'toppled';
  flavorName: string;
  message: string;
  isNewBest: boolean;
}

export type BakerCharacter = 'pip' | 'sunny' | 'mochi';

export interface HudSnapshot {
  state: GameState;
  stacked: number;
  score: number;
  bestStacked: number;
  bestScore: number;
  streak: number;
  perfectCount: number;
  altitudeMeters: number;
  windStrength: number; // -1 to 1
  stabilityWarning: boolean;
  gameOverDetail: GameOverDetail | null;
  character: BakerCharacter;
}

export type BakerMood = 'calm' | 'happy' | 'nervous' | 'shocked';
