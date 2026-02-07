import { useRef, useEffect } from "react";

export default function Canvas({
  draw,
  canvasRef,
  ...rest
}: {
  draw: (
    context: CanvasRenderingContext2D,
    width: number,
    height: number,
  ) => void;
  canvasRef?: React.RefObject<HTMLCanvasElement>;
  [key: string]: unknown;
}) {
  const internalCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRefActual = canvasRef ?? internalCanvasRef;

  function resizeCanvas(context: CanvasRenderingContext2D) {
    const canvas = context.canvas;
    const { width, height } = canvas.getBoundingClientRect();

    if (canvas.width !== width || canvas.height !== height) {
      const { devicePixelRatio: ratio = 1 } = window;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.scale(ratio, ratio);
      return true;
    }
    return false;
  }

  useEffect(() => {
    const canvas = canvasRefActual.current!;
    const context = canvas.getContext("2d");
    let animationFrameId: number;

    const render = () => {
      resizeCanvas(context!);
      draw(context!, canvas.width, canvas.height);
      animationFrameId = requestAnimationFrame(render);
    };
    render();

    return () => cancelAnimationFrame(animationFrameId);
  }, [canvasRefActual, draw]);

  return <canvas ref={canvasRefActual} {...rest} />;
}
