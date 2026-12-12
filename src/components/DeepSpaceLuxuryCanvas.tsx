import { useEffect, useRef, useState } from 'react';
import {
  GRID_LINE_COUNT,
  RIBBON_COUNT,
  SPARK_COUNT,
  computeGridLinePositions,
  computeRibbonCenterPoints,
  computeSparkTwinkleAlpha,
  createRibbons,
  createSparks,
  getThemePalette,
  resolveThemeMode,
  stepSparks,
  type DeepSpaceTheme,
  type LightRibbon,
  type ResolvedTheme,
  type RibbonPoint,
  type SparkParticle,
  type ThemePalette,
} from '../utils/deepSpaceEngine';

export interface DeepSpaceLuxuryCanvasProps {
  className?: string;
  theme?: DeepSpaceTheme;
}

function readResolvedTheme(requested: DeepSpaceTheme): ResolvedTheme {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return requested === 'light' ? 'light' : 'dark';
  }
  const root = document.documentElement;
  const dataTheme = root.dataset.theme ?? null;
  const hasDarkClass = root.classList.contains('dark');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return resolveThemeMode(requested, dataTheme, hasDarkClass, prefersDark);
}

function traceSmoothSpline(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  moveToFirst: boolean,
): void {
  if (points.length < 2) {
    return;
  }

  if (moveToFirst) {
    ctx.moveTo(points[0].x, points[0].y);
  } else {
    ctx.lineTo(points[0].x, points[0].y);
  }

  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }

  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}

function createSparkSprite(
  palette: ThemePalette,
  withDiamondGlint: boolean,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') {
    return null;
  }
  const size = 64;
  const half = size * 0.5;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const sCtx = sprite.getContext('2d');
  if (!sCtx) {
    return null;
  }

  const halo = sCtx.createRadialGradient(half, half, 0, half, half, half);
  halo.addColorStop(0, palette.sparkHaloStops[0]);
  halo.addColorStop(0.32, palette.sparkHaloStops[1]);
  halo.addColorStop(1, palette.sparkHaloStops[2]);
  sCtx.fillStyle = halo;
  sCtx.beginPath();
  sCtx.arc(half, half, half, 0, Math.PI * 2);
  sCtx.fill();

  if (withDiamondGlint) {
    sCtx.save();
    sCtx.strokeStyle = palette.sparkGlintColor;
    sCtx.lineWidth = 1;
    sCtx.beginPath();
    sCtx.moveTo(half - 11, half);
    sCtx.lineTo(half + 11, half);
    sCtx.moveTo(half, half - 11);
    sCtx.lineTo(half, half + 11);
    sCtx.stroke();
    sCtx.restore();
  }

  sCtx.fillStyle = palette.sparkCoreColor;
  sCtx.beginPath();
  sCtx.arc(half, half, withDiamondGlint ? 3.2 : 2.6, 0, Math.PI * 2);
  sCtx.fill();

  return sprite;
}

function paintStaticBackdropCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  dpr: number,
  palette: ThemePalette,
): void {
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    return;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Radial gradient backdrop
  const maxRadius = Math.hypot(width, height) * 0.58;
  const backdrop = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    0,
    width * 0.5,
    height * 0.5,
    maxRadius,
  );
  backdrop.addColorStop(0, palette.backdropStops[0]);
  backdrop.addColorStop(0.55, palette.backdropStops[1]);
  backdrop.addColorStop(1, palette.backdropStops[2]);
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, width, height);

  // 2. Top-left periwinkle radial flare
  const topLeftFlareRadius = Math.max(width, height) * 0.58;
  const topLeftFlare = ctx.createRadialGradient(
    width * 0.06,
    height * 0.06,
    0,
    width * 0.06,
    height * 0.06,
    topLeftFlareRadius,
  );
  topLeftFlare.addColorStop(0, palette.topLeftFlare[0]);
  topLeftFlare.addColorStop(0.45, palette.topLeftFlare[1]);
  topLeftFlare.addColorStop(1, palette.topLeftFlare[2]);
  ctx.fillStyle = topLeftFlare;
  ctx.fillRect(0, 0, width, height);

  // 3. Bottom-right amethyst / rose radial flare
  const bottomRightFlareRadius = Math.max(width, height) * 0.52;
  const bottomRightFlare = ctx.createRadialGradient(
    width * 0.94,
    height * 0.94,
    0,
    width * 0.94,
    height * 0.94,
    bottomRightFlareRadius,
  );
  bottomRightFlare.addColorStop(0, palette.bottomRightFlare[0]);
  bottomRightFlare.addColorStop(0.45, palette.bottomRightFlare[1]);
  bottomRightFlare.addColorStop(1, palette.bottomRightFlare[2]);
  ctx.fillStyle = bottomRightFlare;
  ctx.fillRect(0, 0, width, height);

  // 4. 24 subtle full-height vertical grid lines
  const gridPositions = computeGridLinePositions(width, GRID_LINE_COUNT);
  ctx.strokeStyle = palette.gridLineColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const x of gridPositions) {
    const crispX = Math.round(x) + 0.5;
    ctx.moveTo(crispX, 0);
    ctx.lineTo(crispX, height);
  }
  ctx.stroke();

  // 5. Subtle static film grain specks baked once on resize
  const tileSize = 144;
  const grainTile = document.createElement('canvas');
  grainTile.width = tileSize;
  grainTile.height = tileSize;
  const gCtx = grainTile.getContext('2d');
  if (gCtx) {
    for (let i = 0; i < 180; i++) {
      const gx = Math.random() * tileSize;
      const gy = Math.random() * tileSize;
      const size = Math.random() < 0.8 ? 1 : 1.5;
      gCtx.fillStyle =
        Math.random() < 0.35 ? palette.grainSecondary : palette.grainPrimary;
      gCtx.fillRect(gx, gy, size, size);
    }
    const pattern = ctx.createPattern(grainTile, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    }
  }
}

export function DeepSpaceLuxuryCanvas({
  className = '',
  theme = 'auto',
}: DeepSpaceLuxuryCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const backdropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ribbonsRef = useRef<LightRibbon[]>(createRibbons(RIBBON_COUNT));
  const sparksRef = useRef<SparkParticle[]>([]);

  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    readResolvedTheme(theme),
  );

  useEffect(() => {
    const syncTheme = () => {
      setResolvedTheme(readResolvedTheme(theme));
    };
    syncTheme();

    if (theme !== 'auto' || typeof document === 'undefined') {
      return;
    }

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    mediaQuery.addEventListener('change', syncTheme);

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener('change', syncTheme);
    };
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    const backdropCanvas = backdropCanvasRef.current;
    const canvas = canvasRef.current;
    if (!container || !backdropCanvas || !canvas) {
      return;
    }

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) {
      return;
    }

    const palette = getThemePalette(resolvedTheme);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(1, container.clientWidth || window.innerWidth);
    let height = Math.max(1, container.clientHeight || window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let renderedWidth = 0;
    let renderedHeight = 0;
    let renderedDpr = 0;

    const sparkSprite = createSparkSprite(palette, false);
    const diamondSparkSprite = createSparkSprite(palette, true);

    let cachedRibbonGrads: CanvasGradient[] = [];
    let cachedCoreGrad: CanvasGradient | null = null;

    const rebuildGradients = () => {
      cachedRibbonGrads = ribbonsRef.current.map((ribbon) => {
        const hue = ribbon.hue;
        const sat = Math.min(100, ribbon.saturation + palette.ribbonSaturationOffset);
        const light = palette.ribbonLightness[ribbon.tone];
        const alpha = ribbon.opacity * palette.ribbonAlphaMultiplier;

        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, `hsla(${hue}, ${sat}%, ${light}%, 0)`);
        grad.addColorStop(0.18, `hsla(${hue}, ${sat}%, ${light}%, ${alpha * 0.42})`);
        grad.addColorStop(0.5, `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`);
        grad.addColorStop(0.82, `hsla(${hue}, ${sat}%, ${light}%, ${alpha * 0.42})`);
        grad.addColorStop(1, `hsla(${hue}, ${sat}%, ${light}%, 0)`);
        return grad;
      });

      const coreGrad = ctx.createLinearGradient(0, 0, 0, height);
      coreGrad.addColorStop(0, palette.coreLineStops[0]);
      coreGrad.addColorStop(0.18, palette.coreLineStops[1]);
      coreGrad.addColorStop(0.5, palette.coreLineStops[2]);
      coreGrad.addColorStop(0.82, palette.coreLineStops[1]);
      coreGrad.addColorStop(1, palette.coreLineStops[0]);
      cachedCoreGrad = coreGrad;
    };

    const syncCanvasSize = () => {
      const nextWidth = Math.max(1, container.clientWidth || window.innerWidth);
      const nextHeight = Math.max(1, container.clientHeight || window.innerHeight);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      if (nextWidth === renderedWidth && nextHeight === renderedHeight && nextDpr === renderedDpr) return;
      dpr = nextDpr;
      renderedWidth = nextWidth;
      renderedHeight = nextHeight;
      renderedDpr = nextDpr;

      const prevWidth = width;
      const prevHeight = height;
      width = nextWidth;
      height = nextHeight;

      paintStaticBackdropCanvas(backdropCanvas, width, height, dpr, palette);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      rebuildGradients();

      if (sparksRef.current.length === 0) {
        sparksRef.current = createSparks(SPARK_COUNT, width, height);
      } else if (prevWidth > 0 && prevHeight > 0) {
        const scaleX = width / prevWidth;
        const scaleY = height / prevHeight;
        for (const spark of sparksRef.current) {
          spark.x *= scaleX;
          spark.y *= scaleY;
        }
      }
    };

    syncCanvasSize();

    const resizeObserver = new ResizeObserver(() => {
      syncCanvasSize();
    });
    resizeObserver.observe(container);
    window.addEventListener('resize', syncCanvasSize);

    let animationFrameId = 0;
    let intersectsViewport = true;
    const startTime = performance.now();
    let lastTime = startTime;

    const segments = 10;
    const makeEdge = () => Array.from({ length: segments + 1 }, () => ({ x: 0, y: 0 }));
    const leftEdge = makeEdge();
    const rightEdge = makeEdge();

    const renderFrame = (now: number) => {
      const dtMs = Math.min(50, Math.max(0, now - lastTime));
      const dtFrames = prefersReducedMotion ? 0 : dtMs / 16.6667;
      const timeSec = prefersReducedMotion ? 0 : (now - startTime) * 0.001;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Curved glowing silk light ribbons with tapered profile & delicate core thread
      ctx.save();
      ctx.globalCompositeOperation = palette.ribbonBlendMode;

      for (let rIdx = 0; rIdx < ribbonsRef.current.length; rIdx++) {
        const ribbon = ribbonsRef.current[rIdx];
        const ribbonGrad = cachedRibbonGrads[rIdx];
        if (!ribbonGrad) {
          continue;
        }

        const centerPoints: RibbonPoint[] = computeRibbonCenterPoints(
          ribbon,
          width,
          height,
          timeSec,
          undefined,
          segments,
        );
        const halfBaseWidth = ribbon.widthRatio * width * 0.5;

        for (let i = 0; i < centerPoints.length; i++) {
          const point = centerPoints[i];
          const offset = halfBaseWidth * point.widthScale;
          leftEdge[i].x = point.x - offset;
          leftEdge[i].y = point.y;
          const right = rightEdge[segments - i];
          right.x = point.x + offset;
          right.y = point.y;
        }

        ctx.beginPath();
        traceSmoothSpline(ctx, leftEdge, true);
        traceSmoothSpline(ctx, rightEdge, false);
        ctx.closePath();
        ctx.fillStyle = ribbonGrad;
        ctx.fill();

        if (cachedCoreGrad) {
          ctx.beginPath();
          traceSmoothSpline(ctx, centerPoints, true);
          ctx.strokeStyle = cachedCoreGrad;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      ctx.restore();

      // 2. 40 drifting twinkling sparks / lavender motes
      stepSparks(sparksRef.current, width, height, dtFrames);

      if (sparkSprite) {
        ctx.save();
        ctx.globalCompositeOperation = palette.sparkBlendMode;
        for (const spark of sparksRef.current) {
          const sprite =
            spark.isDiamondStar && diamondSparkSprite ? diamondSparkSprite : sparkSprite;
          const alpha = computeSparkTwinkleAlpha(spark, timeSec);
          const drawSize = spark.haloRadius * 2;
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            sprite,
            spark.x - spark.haloRadius,
            spark.y - spark.haloRadius,
            drawSize,
            drawSize,
          );
        }
        ctx.restore();
      }

      animationFrameId = window.requestAnimationFrame(renderFrame);
    };

    const syncPlayback = () => {
      if (document.hidden || !intersectsViewport) {
        window.cancelAnimationFrame(animationFrameId);
        animationFrameId = 0;
      } else if (!animationFrameId) {
        lastTime = performance.now();
        renderFrame(lastTime);
      }
    };

    const visibilityObserver = new IntersectionObserver(([entry]) => {
      intersectsViewport = entry.isIntersecting;
      syncPlayback();
    });
    visibilityObserver.observe(container);
    document.addEventListener('visibilitychange', syncPlayback);
    syncPlayback();

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      resizeObserver.disconnect();
      window.removeEventListener('resize', syncCanvasSize);
    };
  }, [resolvedTheme]);

  return (
    <div
      ref={containerRef}
      data-testid="deep-space-canvas-wrapper"
      data-theme={resolvedTheme}
      className={`deep-space-canvas-wrapper ${className}`}
    >
      <canvas
        ref={backdropCanvasRef}
        aria-hidden="true"
        className="deep-space-backdrop"
      />
      <canvas
        ref={canvasRef}
        data-testid="deep-space-canvas"
        aria-hidden="true"
        className="deep-space-motion"
      />
      <div
        aria-hidden="true"
        className="deep-space-vignette"
      />
    </div>
  );
}
