import type { CSSProperties } from "preact";

import type { Guest, ResizeHandle, Table } from "../types";

interface TableProps {
  table: Table;
  selected: boolean;
  showResizeHandles?: boolean;
  guests: Guest[];
  onSelect: (event: PointerEvent) => void;
  onSeatClick: (tableId: string, seatId: string) => void;
  onResizeStart: (handle: ResizeHandle, event: PointerEvent) => void;
}

type SeatPosition = {
  left: number;
  top: number;
};

const RESIZE_HANDLES: ResizeHandle[] = [
  "nw",
  "n",
  "ne",
  "e",
  "se",
  "s",
  "sw",
  "w",
] as const;
const SIDE_INSET = 20 as const;
const SEAT_OUTSET = 4 as const;
const ROUND_SEAT_RADIUS = 54 as const;

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return "";

  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();

  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function getSeatPositions(table: Table): SeatPosition[] {
  const count = table.seats.length;

  if (count === 0) return [];

  if (table.kind === "round") {
    const center = 50;
    const radius = ROUND_SEAT_RADIUS;

    return table.seats.map((_, index) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * index) / count;

      return {
        left: center + Math.cos(angle) * radius,
        top: center + Math.sin(angle) * radius,
      };
    });
  }

  if (count === 1) return [{ left: 50, top: -SEAT_OUTSET }];

  if (count === 2) {
    return [
      {
        left: 50,
        top: -SEAT_OUTSET,
      },
      {
        left: 50,
        top: 100 + SEAT_OUTSET,
      },
    ];
  }

  if (count === 3) {
    return [
      {
        left: 50,
        top: -SEAT_OUTSET,
      },
      {
        left: 100 + SEAT_OUTSET,
        top: 50,
      },
      {
        left: -SEAT_OUTSET,
        top: 50,
      },
    ];
  }

  const width = Math.max(table.width, 1);
  const height = Math.max(table.height, 1);
  const sideLengths = [width, height, width, height];
  const total = sideLengths.reduce((sum, value) => sum + value, 0);
  const rawCounts = sideLengths.map((length) => (count * length) / total);
  const sideCounts = rawCounts.map((value) => Math.floor(value));

  let remaining = count - sideCounts.reduce((sum, value) => sum + value, 0);

  const fractions = rawCounts.map((value, index) => ({
    index,
    fraction: value - sideCounts[index],
  }));

  fractions.sort((a, b) => b.fraction - a.fraction);

  for (let index = 0; index < fractions.length && remaining > 0; index += 1) {
    sideCounts[fractions[index].index] += 1;
    remaining -= 1;
  }

  const positions: SeatPosition[] = [];

  const addTopSeats = () => {
    const seats = sideCounts[0];

    if (seats <= 0) return;

    for (let index = 0; index < seats; index += 1) {
      const t = seats === 1 ? 0.5 : index / (seats - 1);

      positions.push({
        left: SIDE_INSET + t * (100 - SIDE_INSET * 2),
        top: -SEAT_OUTSET,
      });
    }
  };

  const addRightSeats = () => {
    const seats = sideCounts[1];

    if (seats <= 0) return;

    for (let index = 0; index < seats; index += 1) {
      const t = seats === 1 ? 0.5 : index / (seats - 1);

      positions.push({
        left: 100 + SEAT_OUTSET,
        top: SIDE_INSET + t * (100 - SIDE_INSET * 2),
      });
    }
  };

  const addBottomSeats = () => {
    const seats = sideCounts[2];

    if (seats <= 0) return;

    for (let index = 0; index < seats; index += 1) {
      const t = seats === 1 ? 0.5 : index / (seats - 1);

      positions.push({
        left: 100 - SIDE_INSET - t * (100 - SIDE_INSET * 2),
        top: 100 + SEAT_OUTSET,
      });
    }
  };

  const addLeftSeats = () => {
    const seats = sideCounts[3];

    if (seats <= 0) return;

    for (let index = 0; index < seats; index += 1) {
      const t = seats === 1 ? 0.5 : index / (seats - 1);

      positions.push({
        left: -SEAT_OUTSET,
        top: 100 - SIDE_INSET - t * (100 - SIDE_INSET * 2),
      });
    }
  };

  addTopSeats();
  addRightSeats();
  addBottomSeats();
  addLeftSeats();

  return positions;
}

function getHandleStyle(handle: ResizeHandle): CSSProperties {
  const base: CSSProperties = {
    position: "absolute",
    width: "28px",
    height: "28px",
    zIndex: 20,
    touchAction: "none",
  };

  switch (handle) {
    case "nw":
      return {
        ...base,
        left: "-14px",
        top: "-14px",
        cursor: "nwse-resize",
      };

    case "n":
      return {
        ...base,
        left: "50%",
        top: "-14px",
        transform: "translateX(-50%)",
        cursor: "ns-resize",
      };

    case "ne":
      return {
        ...base,
        right: "-14px",
        top: "-14px",
        cursor: "nesw-resize",
      };

    case "e":
      return {
        ...base,
        right: "-14px",
        top: "50%",
        transform: "translateY(-50%)",
        cursor: "ew-resize",
      };

    case "se":
      return {
        ...base,
        right: "-14px",
        bottom: "-14px",
        cursor: "nwse-resize",
      };

    case "s":
      return {
        ...base,
        left: "50%",
        bottom: "-14px",
        transform: "translateX(-50%)",
        cursor: "ns-resize",
      };

    case "sw":
      return {
        ...base,
        left: "-14px",
        bottom: "-14px",
        cursor: "nesw-resize",
      };

    case "w":
      return {
        ...base,
        left: "-14px",
        top: "50%",
        transform: "translateY(-50%)",
        cursor: "ew-resize",
      };

    default:
      return base;
  }
}

export default function TableView({
  table,
  selected,
  showResizeHandles = false,
  guests,
  onSelect,
  onSeatClick,
  onResizeStart,
}: TableProps) {
  const seatPositions = getSeatPositions(table);
  const rotation = table.rotation ?? 0;
  const tableStyle: CSSProperties = {
    position: "absolute",
    left: `${table.x}px`,
    top: `${table.y}px`,
    width: `${table.width}px`,
    height: `${table.height}px`,
    transform: `rotate(${rotation}deg)`,
    transformOrigin: "center center",
    touchAction: "none",
    userSelect: "none",
    zIndex: selected ? 30 : 10,
  };
  const contentStyle: CSSProperties = {
    width: "100%",
    height: "100%",
    position: "relative",
  };

  return (
    <div style={tableStyle} onPointerDown={onSelect}>
      <div
        className={[
          "relative h-full w-full",
          table.kind === "round" ? "rounded-full" : "rounded-2xl",
          selected ? "ring-2 ring-blue-500 ring-offset-2" : "",
        ].join(" ")}
      >
        <div
          className={[
            "absolute inset-0 border-2 shadow-sm",
            table.kind === "round" ? "rounded-full" : "rounded-2xl",
            selected ? "border-blue-500 bg-white" : "border-slate-300 bg-white",
          ].join(" ")}
        />
        <div className="relative z-10 h-full w-full" style={contentStyle}>
          <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
            <span
              className="pointer-events-none inline-block max-w-full truncate text-sm font-semibold text-slate-700"
              style={{
                transform: `rotate(${-rotation}deg)`,
                transformOrigin: "center center",
              }}
            >
              {table.name}
            </span>
          </div>
          {seatPositions.map((position, index) => {
            const seat = table.seats[index];

            if (!seat) return null;

            const guest = seat.personId
              ? guests.find((item) => item.id === seat.personId)
              : null;
            const hasDescription = Boolean(seat.description?.trim());
            const hasGuest = Boolean(guest);
            const seatColorClass = hasGuest
              ? hasDescription
                ? "border-blue-200 bg-blue-100 text-blue-700"
                : "border-emerald-200 bg-emerald-100 text-emerald-700"
              : hasDescription
                ? "border-amber-200 bg-amber-100 text-amber-700"
                : "border-slate-200 bg-slate-100 text-slate-500";
            const label = guest ? getInitials(guest.name) : String(index + 1);
            const seatDescription = seat.description?.trim();

            return (
              <button
                key={seat.id}
                type="button"
                className={[
                  "absolute flex h-12 w-12 items-center justify-center rounded-full border-2 text-xs font-semibold shadow-sm transition",
                  seatColorClass,
                  "hover:scale-105 active:scale-95",
                ].join(" ")}
                style={{
                  left: `${position.left}%`,
                  top: `${position.top}%`,
                  transform: "translate(-50%, -50%)",
                  zIndex: 30,
                  touchAction: "manipulation",
                }}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();

                  onSeatClick(table.id, seat.id);
                }}
                aria-label={
                  guest
                    ? `${label}, asiento ${index + 1}${
                        seatDescription ? `, ${seatDescription}` : ""
                      }`
                    : `Asiento ${index + 1}${
                        seatDescription ? `, ${seatDescription}` : ""
                      }`
                }
                title={seatDescription || undefined}
              >
                <span
                  className="pointer-events-none inline-block"
                  style={{
                    transform: `rotate(${-rotation}deg)`,
                    transformOrigin: "center center",
                  }}
                >
                  {label}
                </span>
              </button>
            );
          })}
          {selected &&
            showResizeHandles &&
            RESIZE_HANDLES.map((handle) => (
              <div
                key={handle}
                style={getHandleStyle(handle)}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();

                  onResizeStart(handle, event);
                }}
              >
                <div className="pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-blue-500 bg-white shadow-sm" />
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
