import type { ComponentChildren } from "preact";
import { useCallback, useEffect, useRef, useState } from "preact/hooks";

interface MobileSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ComponentChildren;
}

const COLLAPSED_HEIGHT = 64;
const MAX_OPEN_HEIGHT = 720;
const OPEN_HEIGHT_RATIO = 0.78;
const VELOCITY_THRESHOLD = 0.5;
const POSITION_THRESHOLD = 0.35;

const getOpenHeight = () =>
  Math.min(window.innerHeight * OPEN_HEIGHT_RATIO, MAX_OPEN_HEIGHT);
const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, max));

export default function MobileSheet({
  open,
  onOpenChange,
  children,
}: MobileSheetProps) {
  const [height, setHeight] = useState(
    open ? getOpenHeight() : COLLAPSED_HEIGHT,
  );
  const [dragging, setDragging] = useState(false);

  const heightRef = useRef(height);
  const dragRef = useRef<{
    pointerId: number;
    startY: number;
    startHeight: number;
    lastY: number;
    lastTime: number;
    velocity: number;
  } | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    heightRef.current = height;
  }, [height]);

  const animateTo = useCallback((targetHeight: number) => {
    const target = clamp(targetHeight, COLLAPSED_HEIGHT, getOpenHeight());

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);

      animationFrameRef.current = null;
    }

    const start = heightRef.current;
    const distance = target - start;

    if (Math.abs(distance) < 1) {
      heightRef.current = target;

      setHeight(target);

      return;
    }

    const duration = 280;
    const startTime = performance.now();
    const easeOutCubic = (value: number) => 1 - Math.pow(1 - value, 3);
    const frame = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = clamp(elapsed / duration, 0, 1);
      const eased = easeOutCubic(progress);
      const nextHeight = start + distance * eased;

      heightRef.current = nextHeight;
      setHeight(nextHeight);

      if (progress < 1)
        animationFrameRef.current = requestAnimationFrame(frame);
      else {
        animationFrameRef.current = null;

        heightRef.current = target;
        setHeight(target);
      }
    };

    animationFrameRef.current = requestAnimationFrame(frame);
  }, []);

  useEffect(() => {
    setDragging(false);

    const targetHeight = open ? getOpenHeight() : COLLAPSED_HEIGHT;

    animateTo(targetHeight);
  }, [open, animateTo]);

  useEffect(() => {
    const handleResize = () => {
      const targetHeight = open ? getOpenHeight() : COLLAPSED_HEIGHT;

      if (!dragRef.current) {
        heightRef.current = targetHeight;

        setHeight(targetHeight);

        return;
      }

      const nextHeight = clamp(
        heightRef.current,
        COLLAPSED_HEIGHT,
        getOpenHeight(),
      );

      heightRef.current = nextHeight;

      setHeight(nextHeight);
    };

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);
  }, [open]);

  const finishDrag = useCallback(
    (velocity: number) => {
      const currentHeight = heightRef.current;
      const openHeight = getOpenHeight();
      const collapsedHeight = COLLAPSED_HEIGHT;
      const availableHeight = openHeight - collapsedHeight;
      const ratio =
        availableHeight > 0
          ? (currentHeight - collapsedHeight) / availableHeight
          : 0;

      let shouldOpen: boolean;

      if (velocity < -VELOCITY_THRESHOLD) shouldOpen = true;
      else if (velocity > VELOCITY_THRESHOLD) shouldOpen = false;
      else shouldOpen = ratio > POSITION_THRESHOLD;

      const targetHeight = shouldOpen ? openHeight : collapsedHeight;

      onOpenChange(shouldOpen);
      animateTo(targetHeight);
    },
    [animateTo, onOpenChange],
  );

  const handlePointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;

    event.preventDefault();

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);

      animationFrameRef.current = null;
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: heightRef.current,
      lastY: event.clientY,
      lastTime: performance.now(),
      velocity: 0,
    };

    setDragging(true);

    const target = event.currentTarget as HTMLElement;
    try {
      target.setPointerCapture(event.pointerId);
    } catch {}
  };

  const handlePointerMove = (event: PointerEvent) => {
    const drag = dragRef.current;

    if (!drag || event.pointerId !== drag.pointerId) return;

    const now = performance.now();
    const deltaY = event.clientY - drag.startY;
    const nextHeight = clamp(
      drag.startHeight - deltaY,
      COLLAPSED_HEIGHT,
      getOpenHeight(),
    );
    const deltaTime = now - drag.lastTime;

    if (deltaTime > 0) drag.velocity = (event.clientY - drag.lastY) / deltaTime;

    drag.lastY = event.clientY;
    drag.lastTime = now;
    heightRef.current = nextHeight;

    setHeight(nextHeight);
  };

  const handlePointerUp = (event: PointerEvent) => {
    const drag = dragRef.current;

    if (!drag) return;

    if (event.pointerId !== drag.pointerId) return;

    dragRef.current = null;

    setDragging(false);

    try {
      const target = event.currentTarget as HTMLElement;

      target.releasePointerCapture(event.pointerId);
    } catch {}

    finishDrag(drag.velocity);
  };

  const handlePointerCancel = (event: PointerEvent) => {
    const drag = dragRef.current;

    if (!drag || event.pointerId !== drag.pointerId) return;

    dragRef.current = null;

    setDragging(false);
    animateTo(open ? getOpenHeight() : COLLAPSED_HEIGHT);
  };

  useEffect(
    () => () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);

        animationFrameRef.current = null;
      }
    },
    [],
  );

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-90 lg:hidden"
      style={{
        height: `${height}px`,
        paddingBottom: "env(safe-area-inset-bottom)",
        pointerEvents: "none",
      }}
    >
      <div
        className={[
          "relative flex h-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-[0_-8px_30px_rgba(15,23,42,0.12)]",
          dragging ? "" : "will-change-[height]",
        ].join(" ")}
        style={{ pointerEvents: "auto" }}
      >
        <div
          className={[
            "flex h-12 shrink-0 touch-none select-none items-center justify-center",
            dragging ? "cursor-grabbing" : "cursor-grab",
          ].join(" ")}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <div className="h-1.5 w-12 rounded-full bg-slate-300" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </div>
    </div>
  );
}
