export const GRID_LINE_COUNT = 24;
export const RIBBON_COUNT = 18;
export const SPARK_COUNT = 40;
export const CURSOR_LERP_FACTOR = 0.08;
export const DEFLECTION_RADIUS = 280;
export const MAX_DEFLECTION_FORCE = 50;

export type ResolvedTheme = 'light' | 'dark';
export type DeepSpaceTheme = ResolvedTheme | 'auto';
export type RibbonTone = 'amethyst' | 'periwinkle';

export interface LightRibbon {
  index: number;
  baseXRatio: number;
  widthRatio: number;
  opacity: number;
  amplitude: number;
  frequency: number;
  speed: number;
  phase: number;
  hue: number;
  saturation: number;
  lightness: number;
  tone: RibbonTone;
}

export interface RibbonPoint {
  x: number;
  y: number;
  widthScale: number;
}

export interface CursorState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  active: boolean;
}

export interface SparkParticle {
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  radius: number;
  haloRadius: number;
  baseOpacity: number;
  twinkleSpeed: number;
  twinklePhase: number;
  isDiamondStar: boolean;
}

export interface ThemePalette {
  mode: ResolvedTheme;
  backdropStops: [string, string, string];
  topLeftFlare: [string, string, string];
  bottomRightFlare: [string, string, string];
  gridLineColor: string;
  grainPrimary: string;
  grainSecondary: string;
  ribbonBlendMode: GlobalCompositeOperation;
  ribbonSaturationOffset: number;
  ribbonLightness: { amethyst: number; periwinkle: number };
  ribbonAlphaMultiplier: number;
  coreLineStops: [string, string, string];
  sparkBlendMode: GlobalCompositeOperation;
  sparkHaloStops: [string, string, string];
  sparkCoreColor: string;
  sparkGlintColor: string;
}

export function getThemePalette(mode: ResolvedTheme): ThemePalette {
  if (mode === 'light') {
    return {
      mode: 'light',
      backdropStops: ['#ffffff', '#faf8fe', '#f2ecfb'],
      topLeftFlare: [
        'rgba(124, 156, 255, 0.11)',
        'rgba(124, 156, 255, 0.04)',
        'rgba(255, 255, 255, 0)',
      ],
      bottomRightFlare: [
        'rgba(167, 139, 250, 0.095)',
        'rgba(244, 114, 182, 0.03)',
        'rgba(255, 255, 255, 0)',
      ],
      gridLineColor: 'rgba(30, 27, 46, 0.03)',
      grainPrimary: 'rgba(30, 27, 46, 0.014)',
      grainSecondary: 'rgba(124, 58, 237, 0.016)',
      ribbonBlendMode: 'source-over',
      ribbonSaturationOffset: 6,
      ribbonLightness: { amethyst: 70, periwinkle: 74 },
      ribbonAlphaMultiplier: 0.78,
      coreLineStops: [
        'rgba(124, 58, 237, 0)',
        'rgba(124, 58, 237, 0.075)',
        'rgba(124, 58, 237, 0.16)',
      ],
      sparkBlendMode: 'source-over',
      sparkHaloStops: [
        'rgba(139, 92, 246, 0.42)',
        'rgba(124, 156, 255, 0.16)',
        'rgba(139, 92, 246, 0)',
      ],
      sparkCoreColor: 'rgba(109, 40, 217, 0.72)',
      sparkGlintColor: 'rgba(124, 58, 237, 0.42)',
    };
  }

  return {
    mode: 'dark',
    backdropStops: ['#120822', '#0a0416', '#05010c'],
    topLeftFlare: [
      'rgba(124, 156, 255, 0.065)',
      'rgba(124, 156, 255, 0.022)',
      'rgba(0, 0, 0, 0)',
    ],
    bottomRightFlare: [
      'rgba(168, 85, 247, 0.055)',
      'rgba(244, 114, 182, 0.018)',
      'rgba(0, 0, 0, 0)',
    ],
    gridLineColor: 'rgba(255, 255, 255, 0.018)',
    grainPrimary: 'rgba(255, 255, 255, 0.018)',
    grainSecondary: 'rgba(195, 175, 255, 0.018)',
    ribbonBlendMode: 'lighter',
    ribbonSaturationOffset: 0,
    ribbonLightness: { amethyst: 58, periwinkle: 62 },
    ribbonAlphaMultiplier: 0.95,
    coreLineStops: [
      'rgba(255, 255, 255, 0)',
      'rgba(255, 255, 255, 0.10)',
      'rgba(255, 255, 255, 0.28)',
    ],
    sparkBlendMode: 'lighter',
    sparkHaloStops: [
      'rgba(180, 150, 255, 0.72)',
      'rgba(180, 150, 255, 0.22)',
      'rgba(180, 150, 255, 0)',
    ],
    sparkCoreColor: 'rgba(255, 255, 255, 1)',
    sparkGlintColor: 'rgba(235, 226, 255, 0.48)',
  };
}

export function resolveThemeMode(
  requested: DeepSpaceTheme,
  dataTheme?: string | null,
  hasDarkClass?: boolean,
  prefersDark?: boolean,
): ResolvedTheme {
  if (requested === 'light' || requested === 'dark') {
    return requested;
  }
  if (dataTheme === 'light' || dataTheme === 'dark') {
    return dataTheme;
  }
  if (hasDarkClass) {
    return 'dark';
  }
  return prefersDark ? 'dark' : 'light';
}

export function createSeededRandom(seed = 4219): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function lerp(current: number, target: number, factor: number): number {
  return current + (target - current) * factor;
}

export function randomRange(min: number, max: number, rng: () => number): number {
  return min + rng() * (max - min);
}

export function createRibbons(
  count: number = RIBBON_COUNT,
  rng: () => number = Math.random,
): LightRibbon[] {
  const ribbons: LightRibbon[] = [];
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0.5 : i / (count - 1);
    const baseXRatio = 0.05 + t * 0.90;
    const isPeriwinkle = i % 5 === 2;

    ribbons.push({
      index: i,
      baseXRatio,
      widthRatio: randomRange(0.03, 0.11, rng),
      opacity: randomRange(0.09, 0.22, rng),
      amplitude: randomRange(15, 45, rng),
      frequency: randomRange(0.0018, 0.0044, rng),
      speed: randomRange(0.24, 0.56, rng),
      phase: randomRange(0, Math.PI * 2, rng),
      hue: isPeriwinkle ? randomRange(224, 234, rng) : randomRange(260, 275, rng),
      saturation: randomRange(66, 84, rng),
      lightness: randomRange(52, 66, rng),
      tone: isPeriwinkle ? 'periwinkle' : 'amethyst',
    });
  }
  return ribbons;
}

export function createSparks(
  count: number = SPARK_COUNT,
  width: number,
  height: number,
  rng: () => number = Math.random,
): SparkParticle[] {
  const sparks: SparkParticle[] = [];
  for (let i = 0; i < count; i++) {
    const radius = randomRange(1.1, 2.3, rng);
    const isDiamondStar = i % 5 === 0;
    sparks.push({
      x: randomRange(0, Math.max(1, width), rng),
      y: randomRange(0, Math.max(1, height), rng),
      speedX: randomRange(-0.05, 0.05, rng),
      speedY: randomRange(-0.20, -0.05, rng),
      radius,
      haloRadius: radius * (isDiamondStar ? 7.2 : 5.4),
      baseOpacity: randomRange(0.4, 0.92, rng),
      twinkleSpeed: randomRange(0.7, 2.1, rng),
      twinklePhase: randomRange(0, Math.PI * 2, rng),
      isDiamondStar,
    });
  }
  return sparks;
}

export function advanceCursor(
  cursor: CursorState,
  factor: number = CURSOR_LERP_FACTOR,
): CursorState {
  return {
    ...cursor,
    x: lerp(cursor.x, cursor.targetX, factor),
    y: lerp(cursor.y, cursor.targetY, factor),
  };
}

export function computeRibbonDeflection(
  ribbonX: number,
  sampleY: number,
  cursor: CursorState,
  fallbackSign = 1,
): number {
  if (!cursor.active) {
    return 0;
  }

  const dx = ribbonX - cursor.x;
  const dy = sampleY - cursor.y;
  const distance = Math.hypot(dx, dy);

  if (distance >= DEFLECTION_RADIUS) {
    return 0;
  }

  const normalizedProximity = 1 - distance / DEFLECTION_RADIUS;
  const smoothForce =
    MAX_DEFLECTION_FORCE *
    normalizedProximity *
    normalizedProximity *
    (3 - 2 * normalizedProximity);
  const direction = Math.abs(dx) < 0.001 ? fallbackSign : Math.sign(dx);

  return direction * smoothForce;
}

export function computeRibbonWidthScale(yNormalized: number): number {
  const clamped = Math.max(0, Math.min(1, yNormalized));
  return 0.55 + 0.45 * Math.sin(clamped * Math.PI);
}

export function computeDualWaveOffset(
  ribbon: LightRibbon,
  y: number,
  timeSec: number,
): number {
  const primary =
    Math.sin(timeSec * ribbon.speed + y * ribbon.frequency + ribbon.phase) *
    ribbon.amplitude *
    0.76;
  const harmonic =
    Math.sin(
      timeSec * ribbon.speed * 0.55 - y * ribbon.frequency * 0.65 + ribbon.phase * 1.4,
    ) *
    ribbon.amplitude *
    0.24;
  return primary + harmonic;
}

export function computeRibbonCenterPoints(
  ribbon: LightRibbon,
  width: number,
  height: number,
  timeSec: number,
  cursor?: CursorState,
  segments = 10,
): RibbonPoint[] {
  const points: RibbonPoint[] = [];
  const startY = -height * 0.05;
  const endY = height * 1.05;
  const baseX = ribbon.baseXRatio * width;
  const fallbackSign = ribbon.index % 2 === 0 ? 1 : -1;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const y = startY + t * (endY - startY);
    const waveX = computeDualWaveOffset(ribbon, y, timeSec);
    const nominalX = baseX + waveX;
    const deflectionX = cursor
      ? computeRibbonDeflection(nominalX, y, cursor, fallbackSign)
      : 0;

    points.push({
      x: nominalX + deflectionX,
      y,
      widthScale: computeRibbonWidthScale(t),
    });
  }

  return points;
}

export function stepSparks(
  sparks: SparkParticle[],
  width: number,
  height: number,
  dtFrames: number,
): void {
  if (width <= 0 || height <= 0) {
    return;
  }

  for (const spark of sparks) {
    spark.x += spark.speedX * dtFrames;
    spark.y += spark.speedY * dtFrames;

    const margin = spark.haloRadius;
    if (spark.y < -margin) {
      spark.y = height + margin;
    } else if (spark.y > height + margin) {
      spark.y = -margin;
    }

    if (spark.x < -margin) {
      spark.x = width + margin;
    } else if (spark.x > width + margin) {
      spark.x = -margin;
    }
  }
}

export function computeSparkTwinkleAlpha(
  spark: SparkParticle,
  timeSec: number,
): number {
  const wave = 0.5 + 0.5 * Math.sin(timeSec * spark.twinkleSpeed + spark.twinklePhase);
  return spark.baseOpacity * (0.28 + 0.72 * wave);
}

export function computeGridLinePositions(
  width: number,
  count: number = GRID_LINE_COUNT,
): number[] {
  const positions: number[] = [];
  for (let i = 0; i < count; i++) {
    positions.push(((i + 0.5) / count) * width);
  }
  return positions;
}
