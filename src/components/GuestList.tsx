import { useEffect, useRef, useState } from "preact/hooks";
import { Armchair, Square, Trash2, UserRoundX } from "lucide-preact";

import type { Guest } from "../types";

interface GuestListProps {
  guest: Guest;
  tableLabel?: string;
  seatLabel?: string;
  seatDescription?: string;
  onSelect: () => void;
  onDelete: () => void;
}

const SWIPE_THRESHOLD = 72;
const MAX_OFFSET = 88;

export default function GuestList({
  guest,
  tableLabel,
  seatLabel,
  seatDescription,
  onSelect,
  onDelete,
}: GuestListProps) {
  const [offset, setOffset] = useState(0);

  const rowRef = useRef<HTMLDivElement | null>(null);
  const startXRef = useRef<number | null>(null);
  const startOffsetRef = useRef(0);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);

  const initials = guest.name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  const isAssigned = Boolean(tableLabel && seatLabel);
  const hasDescription = Boolean(seatDescription?.trim());
  const statusClasses = hasDescription
    ? {
        avatar: "bg-blue-100 text-blue-700",
        icon: "text-blue-500",
        description: "text-blue-600",
      }
    : {
        avatar: "bg-emerald-100 text-emerald-700",
        icon: "text-emerald-500",
        description: "text-emerald-600",
      };

  useEffect(() => {
    const element = rowRef.current;

    if (!element) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;

        element.dataset.visible = entry.isIntersecting ? "true" : "false";
      },
      {
        root: null,
        rootMargin: "200px",
        threshold: 0,
      },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const handlePointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;

    startXRef.current = event.clientX;
    startOffsetRef.current = offset;
    draggingRef.current = true;
    movedRef.current = false;

    const target = event.currentTarget;

    if (target instanceof HTMLElement)
      try {
        target.setPointerCapture(event.pointerId);
      } catch {}
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!draggingRef.current || startXRef.current === null) return;

    const delta = event.clientX - startXRef.current;

    if (Math.abs(delta) > 5) movedRef.current = true;

    setOffset(
      Math.max(-MAX_OFFSET, Math.min(0, startOffsetRef.current + delta)),
    );
  };

  const finishDrag = (event?: PointerEvent) => {
    if (!draggingRef.current) return;

    const target = event?.currentTarget;

    if (target instanceof HTMLElement && event)
      try {
        target.releasePointerCapture(event.pointerId);
      } catch {}

    draggingRef.current = false;
    startXRef.current = null;

    setOffset((current) => (current <= -SWIPE_THRESHOLD ? -MAX_OFFSET : 0));
  };

  const handleDelete = (event: MouseEvent) => {
    event.stopPropagation();

    setOffset(0);
    onDelete();
  };

  const handleRowClick = (event: MouseEvent) => {
    event.stopPropagation();

    if (movedRef.current) {
      movedRef.current = false;

      return;
    }

    if (offset < 0) {
      setOffset(0);

      return;
    }

    onSelect();
  };

  return (
    <div
      ref={rowRef}
      className="relative h-16 overflow-hidden border-b border-slate-100 last:border-b-0"
    >
      <div className="absolute inset-y-0 right-0 flex w-22 items-center justify-center bg-red-600">
        <button
          type="button"
          onClick={handleDelete}
          className="flex h-full w-full items-center justify-center text-white"
          aria-label={`Eliminar ${guest.name}`}
        >
          <Trash2 className="h-5 w-5" />
        </button>
      </div>
      <div
        className="relative flex h-full items-center gap-3 bg-white px-4 transition-transform"
        style={{
          transform: `translateX(${offset}px)`,
          transitionDuration: draggingRef.current ? "0ms" : "160ms",
          touchAction: "pan-y",
          userSelect: "none",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(event) => finishDrag(event)}
        onPointerCancel={(event) => finishDrag(event)}
        onClick={handleRowClick}
      >
        <div
          className={[
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold",
            isAssigned ? statusClasses.avatar : "bg-slate-100 text-slate-500",
          ].join(" ")}
        >
          {initials || "?"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-800">
            {guest.name}
          </div>
          {isAssigned ? (
            <>
              <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Square className="h-3.5 w-3.5" />
                  {tableLabel}
                </span>
                <span className="flex items-center gap-1">
                  <Armchair className="h-3.5 w-3.5" />
                  {seatLabel}
                </span>
              </div>
              {hasDescription && (
                <div
                  className={[
                    "mt-0.5 truncate text-[11px]",
                    statusClasses.description,
                  ].join(" ")}
                  title={seatDescription}
                >
                  {seatDescription?.trim()}
                </div>
              )}
            </>
          ) : (
            <div className="mt-0.5 flex items-center gap-1 text-xs text-amber-600">
              <UserRoundX className="h-3.5 w-3.5" />
              <span>Sin asignar</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
