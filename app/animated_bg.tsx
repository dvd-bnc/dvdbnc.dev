"use client";

import { useEffect, useRef } from "react";
import Canvas from "./canvas";
import parse from "color-parse";

type MousePoint = {
  center: Point;
  radius: number;
  alphaLifetime: number;
  radiusLifetime: number;
};

type Point = {
  x: number;
  y: number;
};

type Color = {
  r: number;
  g: number;
  b: number;
};

export abstract class SdfFactory {
  abstract compute(center: Point, width: number, height: number): number;
}

export abstract class RadialSdfFactory extends SdfFactory {
  compute(center: Point, width: number, height: number): number {
    return this.computeRadial(center, Math.max(width, height));
  }

  abstract computeRadial(center: Point, radius: number): number;
}

export class RectSdf extends SdfFactory {
  compute(center: Point, width: number, height: number): number {
    const d = {
      x: Math.abs(center.x) - width,
      y: Math.abs(center.y) - height,
    };

    return (
      vecLen({ x: Math.max(d.x, 0), y: Math.max(d.y, 0) }) +
      Math.min(Math.max(d.x, d.y), 0)
    );
  }
}

export class CircleSdf extends RadialSdfFactory {
  computeRadial(center: Point, radius: number): number {
    const vec = vecLen({ x: center.x, y: center.y });
    return vec - radius;
  }
}

const CIRCLE_COLORS = [
  { r: 125, g: 199, b: 40 },
  { r: 135, g: 207, b: 67 },
  { r: 135, g: 207, b: 67 },
  { r: 181, g: 241, b: 123 },
];
// TODO: horrendous, vile, shameful negligence of frame rate and display density. unfortunately for now i could not care less.
// TODO: another one! consider using a webgl shader for this effect.
export default function AnimatedBackground({
  className,
  drawGrid = false,
  gridCellSize = 20,
  minSize = 60,
  maxSize = 160,
  maxPointerSpeed = 400.0,
  reductionConstant = 0.04,
  sdf = "circle",
}: Readonly<{
  className: string | undefined;
  drawGrid?: boolean;
  gridCellSize?: number;
  minSize?: number;
  maxSize?: number;
  maxPointerSpeed?: number;
  mouseAccelConstant?: number;
  reductionConstant?: number;
  sdf?: "circle" | "rect";
}>) {
  const prevMousePos = useRef<Point>({ x: 0, y: 0 });
  const mousePos = useRef<Point>({ x: 0, y: 0 });
  const mouseTimestamp = useRef<number>(0);

  const points = useRef<Array<MousePoint>>([]);
  const mousePoint = useRef<MousePoint>({
    center: { x: 0, y: 0 },
    radius: 0,
    alphaLifetime: 0,
    radiusLifetime: 0,
  });

  let sdfFactory: SdfFactory;
  switch (sdf) {
    case "circle":
      sdfFactory = new CircleSdf();
      break;
    case "rect":
      sdfFactory = new RectSdf();
      break;
  }

  useEffect(() => {
    const onMouseMove = (event: MouseEvent) => {
      mousePos.current = { x: event.clientX, y: event.clientY };
    };

    document.onmousemove = onMouseMove;
  }, []);

  const draw = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
  ) => {
    // const { devicePixelRatio: ratio = 1 } = window;
    const cssBgColor = window
      .getComputedStyle(document.getElementById("body")!)
      .getPropertyValue("background-color")!;
    const parsedBgColor = parse(cssBgColor);
    // TODO: in rgb we trust. this could be hsl or whatever else for what we're concerned, handle that.
    const bgColor = {
      r: parsedBgColor.values[0],
      g: parsedBgColor.values[1],
      b: parsedBgColor.values[2],
    };

    const { x: mouseX, y: mouseY } = mousePos.current;
    const { x: pmouseX, y: pmouseY } = prevMousePos.current;
    const pointTs = mouseTimestamp.current;

    const speedX = Math.round(((mouseX - pmouseX) / 16) * 100);
    const speedY = Math.round(((mouseY - pmouseY) / 16) * 100);
    const pointerSpeed = Math.max(speedX, speedY);

    let speedT = Math.max(
      0,
      Math.min(pointerSpeed, maxPointerSpeed) / maxPointerSpeed,
    );
    speedT = cubic(0.34, 0.87, 0.9, 0.79, speedT);

    const mouseRadius = (1 - speedT) * (maxSize - minSize) + minSize;

    mousePoint.current.center = { x: mouseX, y: mouseY };
    mousePoint.current.radius = maxSize;

    if (Date.now() - pointTs > 100) {
      mousePoint.current.alphaLifetime -= reductionConstant / 2;
      if (mousePoint.current.alphaLifetime < 0) {
        mousePoint.current.alphaLifetime = 0;
      }
      mousePoint.current.radiusLifetime -= reductionConstant / 4;
      if (mousePoint.current.radiusLifetime < 0) {
        mousePoint.current.radiusLifetime = 0;
      }
    } else {
      if (mousePoint.current.alphaLifetime == 0) {
        mousePoint.current.alphaLifetime = 0;
        mousePoint.current.radiusLifetime = 0;
      }

      mousePoint.current.alphaLifetime += 0.2;
      if (mousePoint.current.alphaLifetime > 1) {
        mousePoint.current.alphaLifetime = 1;
      }

      mousePoint.current.radiusLifetime = mouseRadius / maxSize;
    }

    let pointSlice = points.current.slice();
    for (let i = 0; i < points.current.length; i++) {
      const point = points.current[i];
      point.alphaLifetime -= reductionConstant;
      point.radiusLifetime -= reductionConstant;

      if (point.alphaLifetime <= 0) {
        pointSlice.splice(points.current.indexOf(point), 1);
      }
    }
    points.current = pointSlice;

    pointSlice = [...pointSlice, mousePoint.current];

    for (let y = 0; y < height / gridCellSize; y++) {
      for (let x = 0; x < width / gridCellSize; x++) {
        let i = pointSlice.length;
        for (const point of pointSlice) {
          i--;
          const scaledPoint = {
            x: Math.floor(point.center.x / gridCellSize),
            y: Math.floor(point.center.y / gridCellSize),
          };
          const radius =
            (point.radius - point.radius * (1 - point.radiusLifetime)) /
            gridCellSize;

          const sdf = sdfFactory.compute(
            {
              x: scaledPoint.x - x,
              y: scaledPoint.y - y,
            },
            radius,
            radius,
          );

          if (sdf > 0) continue;

          let centerGradient = radius > 0 ? -sdf / radius : 0;
          centerGradient = 1 - Math.pow(1 - centerGradient, 3);

          let pixelColor;
          if (i == 0) {
            pixelColor = colorListLerp(CIRCLE_COLORS, centerGradient);
          } else {
            pixelColor = CIRCLE_COLORS[0];
          }

          pixelColor = lerpColor(pixelColor, bgColor, 1 - point.alphaLifetime);

          ctx.fillStyle = `rgb(${pixelColor.r}, ${pixelColor.g}, ${pixelColor.b}, ${255 * point.alphaLifetime * centerGradient})`;

          if (sdf <= 0) {
            ctx.fillRect(
              x * gridCellSize,
              y * gridCellSize,
              gridCellSize,
              gridCellSize,
            );
          }
        }
      }
    }

    if (drawGrid) {
      ctx.strokeStyle = cssBgColor;
      ctx.lineWidth = 0.4;
      for (let y = gridCellSize; y < height; y += gridCellSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      for (let x = gridCellSize; x < width; x += gridCellSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
    }

    prevMousePos.current = Object.assign({}, mousePos.current);

    if (pointerSpeed > 0) {
      mouseTimestamp.current = Date.now();
    }

    if (pointerSpeed <= 4) return;

    const newPoint = {
      center: { x: mouseX, y: mouseY },
      radius: mouseRadius,
      radiusLifetime: 1,
      alphaLifetime: 1,
    };
    points.current.push(newPoint);
  };

  return <Canvas draw={draw} className={className} />;
}

function _evaluateCubic(a: number, b: number, m: number): number {
  return 3 * a * (1 - m) * (1 - m) * m + 3 * b * (1 - m) * m * m + m * m * m;
}

function cubic(a: number, b: number, c: number, d: number, t: number): number {
  let start = 0.0;
  let end = 1.0;
  while (true) {
    const midpoint = (start + end) / 2;
    const estimate = _evaluateCubic(a, c, midpoint);
    if (Math.abs(t - estimate) < 0.001) {
      return _evaluateCubic(b, d, midpoint);
    }
    if (estimate < t) {
      start = midpoint;
    } else {
      end = midpoint;
    }
  }
}

function colorListLerp(colors: Array<Color>, t: number): Color {
  if (t <= 0) return colors[0];
  if (t >= 1) return colors[colors.length - 1];

  const scaledTime = t * (colors.length - 1);
  const oldColor = colors[Math.floor(scaledTime)];
  const newColor = colors[Math.floor(scaledTime + 1)];
  const newT = scaledTime - Math.floor(scaledTime);

  return lerpColor(oldColor, newColor, newT);
}

function lerpColor(a: Color, b: Color, t: number): Color {
  return {
    r: lerp(a.r, b.r, t),
    g: lerp(a.g, b.g, t),
    b: lerp(a.b, b.b, t),
  };
}

function lerp(a: number, b: number, t: number): number {
  return (b - a) * t + a;
}

function vecLen(v: Point): number {
  return Math.sqrt(v.x * v.x + v.y * v.y);
}
