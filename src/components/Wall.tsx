import type {
  CardinalResizeHandle,
  DirectionKind,
  Wall as WallType,
} from "../types";

interface WallProps {
  wall: WallType;
  selected: boolean;
  showResizeHandles?: boolean;
  onSelect: () => void;
  onPointerDown: (event: PointerEvent) => void;
  onResizeStart: (handle: CardinalResizeHandle, event: PointerEvent) => void;
}

const RESIZE_HANDLES: CardinalResizeHandle[] = ["n", "e", "s", "w"];
const HANDLE_CLASSES: Record<CardinalResizeHandle, string> = {
  n: "left-1/2 -top-4.5 -translate-x-1/2 cursor-ns-resize",
  e: "-right-4.5 top-1/2 -translate-y-1/2 cursor-ew-resize",
  s: "-bottom-4.5 left-1/2 -translate-x-1/2 cursor-ns-resize",
  w: "-left-4.5 top-1/2 -translate-y-1/2 cursor-ew-resize",
};

export function DoorGraphic({ side, color }: { side: DirectionKind; color: string }) {
  const isLeft = side === "left";
  const hingeX = isLeft ? 0 : 100;
  const bottomY = 100;
  const topY = 0;
  const oppositeX = isLeft ? 100 : 0;
  const leafPath = `M ${hingeX} ${topY} L ${hingeX} ${bottomY}`;
  const arcPath = isLeft
    ? `M ${hingeX} ${topY} A 100 100 0 0 1 ${oppositeX} ${bottomY}`
    : `M ${hingeX} ${topY} A 100 100 0 0 0 ${oppositeX} ${bottomY}`;

  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="-2 -2 104 104"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={leafPath} fill="none" stroke={color} strokeWidth="5" />
      <path d={arcPath} fill="none" stroke={color} strokeWidth="5" />
    </svg>
  );
}

function WallGraphic({ color }: { color: string }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        backgroundColor: color,
        borderRadius: 2,
        minWidth: 1,
        minHeight: 1,
      }}
    />
  );
}

export default function Wall({
  wall,
  selected,
  showResizeHandles = false,
  onSelect,
  onPointerDown,
  onResizeStart,
}: WallProps) {
  return (
    <div
      className={["absolute", selected ? "ring-2 ring-blue-500" : ""].join(" ")}
      style={{
        left: wall.x,
        top: wall.y,
        width: `${Math.max(1, wall.width)}px`,
        height: `${Math.max(1, wall.height)}px`,
        transform: `rotate(${wall.rotation}deg)`,
        transformOrigin: "center center",
        touchAction: "none",
        userSelect: "none",
        zIndex: selected ? 30 : 10,
      }}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      {wall.kind === "door" ? (
        <DoorGraphic side={wall.doorSide} color={wall.color} />
      ) : (
        <WallGraphic color={wall.color} />
      )}
      {selected &&
        showResizeHandles &&
        RESIZE_HANDLES.map((handle) => (
          <div
            key={handle}
            className={["absolute z-20 h-7 w-7", HANDLE_CLASSES[handle]].join(
              " ",
            )}
            onPointerDown={(event) => {
              event.preventDefault();
              event.stopPropagation();

              onResizeStart(handle, event);
            }}
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-blue-500 bg-white shadow-sm" />
          </div>
        ))}
    </div>
  );
}
