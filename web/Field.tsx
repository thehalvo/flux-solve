import { memo, useEffect, useRef } from "react";
import { attachField } from "./fieldMotion";

export const Field = memo(function Field({ paused }: { paused: boolean }) {
  const field = useRef<HTMLCanvasElement>(null);
  const controller = useRef<ReturnType<typeof attachField>>(undefined);

  useEffect(() => {
    controller.current = attachField(field.current!);
    return () => controller.current?.dispose();
  }, []);
  useEffect(() => controller.current?.pause(paused), [paused]);

  return (
    <canvas
      ref={field}
      className="field"
      tabIndex={0}
      aria-label="Interactive halftone sphere"
      aria-description="Drag or use the arrow keys to rotate. Scroll, pinch or use plus and minus to zoom. Press Home to reset."
    />
  );
});
