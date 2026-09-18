import { useEffect, useState } from "preact/hooks";
import {
  AlignCenter,
  Circle,
  Minus,
  MoveDown,
  MoveDownLeft,
  MoveDownRight,
  MoveLeft,
  MoveRight,
  MoveUp,
  MoveUpLeft,
  MoveUpRight,
  Plus,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
} from "lucide-preact";

import {
  ROOM_ICONS,
  type DirectionKind,
  type Guest,
  type Room,
  type RoomIconName,
  type Table,
  type TableKind,
  type TextElement,
  type TextHorizontalAlign,
  type TextShadowSize,
  type TextVerticalAlign,
  type Wall,
} from "../types";
import { getIconComponent } from "../icons";
import { getSeatPositions } from "./Table";
import { DoorGraphic } from "./Wall";

interface PropertiesPanelProps {
  room: Room;
  selectedTable: Table | null;
  selectedWall: Wall | null;
  selectedText: TextElement | null;
  onRoomNameChange: (name: string) => void;
  onRoomSizeChange: (width: number, height: number) => void;
  onRoomIconChange: (icon: RoomIconName) => void;
  onTableNameChange: (tableId: string, name: string) => void;
  onShapeChange: (tableId: string, shape: TableKind) => void;
  onSizeChange: (
    tableId: string,
    width: number,
    height: number,
    x?: number,
    y?: number,
  ) => void;
  onRotateTable: (tableId: string, direction: DirectionKind) => void;
  onWallSizeChange: (
    wallId: string,
    width: number,
    height: number,
    x?: number,
    y?: number,
  ) => void;
  onWallColorChange: (wallId: string, color: string) => void;
  onWallDoorSideChange: (wallId: string, side: DirectionKind) => void;
  onRotateWall: (wallId: string, direction: DirectionKind) => void;
  onAddSeat: (tableId: string) => void;
  onRemoveSeat: (tableId: string) => void;
  onDeleteTable: (tableId: string) => void;
  onDeleteTables: () => void;
  onDeleteWall: (wallId: string) => void;
  onSelectTable: (tableId: string) => void;
  onSelectSeat: (tableId: string, seatId: string) => void;
  onTextChange: (textId: string, patch: Partial<TextElement>) => void;
  onRotateText: (textId: string, direction: DirectionKind) => void;
  onDeleteText: (textId: string) => void;
  onDeleteEverything: () => void;
}

const inputClass =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100";
const sectionTitleClass =
  "text-xs font-semibold uppercase tracking-wide text-slate-400";
const rotateButtonClass =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 active:bg-slate-100";

function getGuest(guests: Guest[], personId: string | null) {
  if (!personId) return null;

  return guests.find((guest) => guest.id === personId) ?? null;
}

const TEXT_SHADOW_OPTIONS: {
  id: TextShadowSize;
  label: string;
}[] = [
  { id: "sm", label: "S" },
  { id: "md", label: "M" },
  { id: "lg", label: "L" },
] as const;
const TEXT_ALIGNMENT_OPTIONS = [
  {
    id: "top-left",
    horizontal: "left" as TextHorizontalAlign,
    vertical: "top" as TextVerticalAlign,
    label: "Arriba izquierda",
    icon: MoveUpLeft,
  },
  {
    id: "top-center",
    horizontal: "center" as TextHorizontalAlign,
    vertical: "top" as TextVerticalAlign,
    label: "Arriba centro",
    icon: MoveUp,
  },
  {
    id: "top-right",
    horizontal: "right" as TextHorizontalAlign,
    vertical: "top" as TextVerticalAlign,
    label: "Arriba derecha",
    icon: MoveUpRight,
  },
  {
    id: "middle-left",
    horizontal: "left" as TextHorizontalAlign,
    vertical: "center" as TextVerticalAlign,
    label: "Centro izquierda",
    icon: MoveLeft,
  },
  {
    id: "middle-center",
    horizontal: "center" as TextHorizontalAlign,
    vertical: "center" as TextVerticalAlign,
    label: "Centro centro",
    icon: AlignCenter,
  },
  {
    id: "middle-right",
    horizontal: "right" as TextHorizontalAlign,
    vertical: "center" as TextVerticalAlign,
    label: "Centro derecha",
    icon: MoveRight,
  },
  {
    id: "bottom-left",
    horizontal: "left" as TextHorizontalAlign,
    vertical: "bottom" as TextVerticalAlign,
    label: "Abajo izquierda",
    icon: MoveDownLeft,
  },
  {
    id: "bottom-center",
    horizontal: "center" as TextHorizontalAlign,
    vertical: "bottom" as TextVerticalAlign,
    label: "Abajo centro",
    icon: MoveDown,
  },
  {
    id: "bottom-right",
    horizontal: "right" as TextHorizontalAlign,
    vertical: "bottom" as TextVerticalAlign,
    label: "Abajo derecha",
    icon: MoveDownRight,
  },
] as const;

const getTextFontSize = (size: TextElement["size"]) => {
  switch (size) {
    case "sm":
      return 14;

    case "lg":
      return 28;

    case "xl":
      return 36;

    case "md":
    default:
      return 20;
  }
};

const getTextShadow = (text: TextElement) => {
  if (!text.shadow) return "none";

  switch (text.shadowSize) {
    case "sm":
      return `1px 1px 2px ${text.shadowColor}`;

    case "lg":
      return `3px 3px 8px ${text.shadowColor}`;

    case "md":
    default:
      return `2px 2px 4px ${text.shadowColor}`;
  }
};

function RotationControls({
  onLeft,
  onRight,
}: {
  onLeft: () => void;
  onRight: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <button
        type="button"
        onClick={onLeft}
        className={rotateButtonClass}
        aria-label="Rotar hacia la izquierda"
        title="Rotar izquierda"
      >
        <RotateCcw className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onRight}
        className={rotateButtonClass}
        aria-label="Rotar hacia la derecha"
        title="Rotar derecha"
      >
        <RotateCw className="h-4 w-4" />
      </button>
    </div>
  );
}

function Preview({
  room,
  selectedTable,
  selectedWall,
  selectedText,
  onRotateTable,
  onRotateWall,
  onRotateText,
}: {
  room: Room;
  selectedTable: Table | null;
  selectedWall: Wall | null;
  selectedText: TextElement | null;
  onRotateTable: (tableId: string, direction: DirectionKind) => void;
  onRotateWall: (wallId: string, direction: DirectionKind) => void;
  onRotateText: (textId: string, direction: DirectionKind) => void;
}) {
  const SEAT_SIZE = 20 as const;

  if (selectedTable) {
    const maxWidth = 180;
    const maxHeight = 120;
    const scale = Math.min(
      maxWidth / Math.max(1, selectedTable.width),
      maxHeight / Math.max(1, selectedTable.height),
      1,
    );
    const width = selectedTable.width * scale;
    const height = selectedTable.height * scale;
    const seatPositions = getSeatPositions(selectedTable);

    return (
      <div className="mx-4 mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 pb-5 pt-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Vista previa
            </div>

            <div className="mt-1 truncate text-sm font-semibold text-slate-800">
              {selectedTable.name}
            </div>
          </div>

          <RotationControls
            onLeft={() => onRotateTable(selectedTable.id, "left")}
            onRight={() => onRotateTable(selectedTable.id, "right")}
          />
        </div>

        <div className="flex min-h-40 items-center justify-center overflow-visible rounded-2xl border border-slate-200 bg-white px-8 py-8">
          <div
            className={[
              "relative flex items-center justify-center",
              selectedTable.kind === "round" ? "rounded-full" : "rounded-2xl",
            ].join(" ")}
            style={{
              width,
              height,
              backgroundColor: "#e2e8f0",
              border: "2px solid #94a3b8",
              transform: `rotate(${selectedTable.rotation}deg)`,
              margin: 16,
            }}
          >
            <span
              className="pointer-events-none select-none text-center text-xs font-semibold text-slate-700"
              style={{
                transform: `rotate(${-selectedTable.rotation}deg)`,
              }}
            >
              {selectedTable.name}
            </span>

            {seatPositions.map((position, index) => {
              const seat = selectedTable.seats[index];
              const guest = getGuest(room.guests, seat.personId);
              const label = guest
                ? guest.name.trim().slice(0, 1).toUpperCase()
                : index + 1;

              return (
                <div
                  key={seat.id}
                  className="absolute flex items-center justify-center rounded-full border border-slate-300 bg-white text-[8px] font-semibold text-slate-600 shadow-sm"
                  style={{
                    width: SEAT_SIZE,
                    height: SEAT_SIZE,
                    left: `${position.left}%`,
                    top: `${position.top}%`,
                    transform: `translate(-50%, -50%) rotate(${-selectedTable.rotation}deg)`,
                  }}
                >
                  {label}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (selectedWall) {
    const isDoor = selectedWall.kind === "door";
    const maxWidth = 220;
    const maxHeight = 100;
    const scale = Math.min(
      maxWidth / Math.max(1, selectedWall.width),
      maxHeight / Math.max(1, selectedWall.height),
      1,
    );
    const width = selectedWall.width * scale;
    const height = selectedWall.height * scale;

    return (
      <div className="mx-4 mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 pb-5 pt-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Vista previa
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-800">
              {isDoor ? "Puerta" : "Pared"}
            </div>
          </div>
          <RotationControls
            onLeft={() => onRotateWall(selectedWall.id, "left")}
            onRight={() => onRotateWall(selectedWall.id, "right")}
          />
        </div>
        <div className="flex min-h-32 items-center justify-center overflow-visible rounded-2xl border border-slate-200 bg-white p-7">
          {isDoor ? (
            <div
              className="relative"
              style={{
                width,
                height,
                transform: `rotate(${selectedWall.rotation}deg)`,
              }}
            >
              <DoorGraphic
                side={selectedWall.doorSide}
                color={selectedWall.color}
              />
            </div>
          ) : (
            <div
              className="rounded-md"
              style={{
                width,
                height,
                backgroundColor: selectedWall.color,
                transform: `rotate(${selectedWall.rotation}deg)`,
              }}
            />
          )}
        </div>
      </div>
    );
  }

  if (selectedText) {
    const fontSize = getTextFontSize(selectedText.size);
    const horizontalAlign = selectedText.horizontalAlign ?? "center";
    const verticalAlign = selectedText.verticalAlign ?? "center";
    const justifyContent =
      horizontalAlign === "left"
        ? "flex-start"
        : horizontalAlign === "right"
          ? "flex-end"
          : "center";
    const alignItems =
      verticalAlign === "top"
        ? "flex-start"
        : verticalAlign === "bottom"
          ? "flex-end"
          : "center";

    return (
      <div className="mx-4 mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 pb-5 pt-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Vista previa
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-800">
              Texto
            </div>
          </div>
          <RotationControls
            onLeft={() => onRotateText(selectedText.id, "left")}
            onRight={() => onRotateText(selectedText.id, "right")}
          />
        </div>
        <div className="flex min-h-32 items-center justify-center overflow-visible rounded-2xl border border-slate-200 bg-white p-7">
          <div
            className="relative flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
            style={{
              width: Math.min(Math.max(selectedText.width ?? 120, 40), 220),
              height: Math.min(Math.max(selectedText.height ?? 50, 30), 110),
              justifyContent,
              alignItems,
              transform: `rotate(${selectedText.rotation ?? 0}deg)`,
            }}
          >
            <span
              className="max-w-full whitespace-pre-wrap px-3 py-2"
              style={{
                fontSize,
                fontWeight: selectedText.bold ? 700 : 400,
                fontStyle: selectedText.italic ? "italic" : "normal",
                textDecoration: selectedText.underline ? "underline" : "none",
                color: selectedText.color,
                textShadow: getTextShadow(selectedText),
                lineHeight: 1.2,
                textAlign: horizontalAlign,
                overflowWrap: "break-word",
                wordBreak: "break-word",
              }}
            >
              {selectedText.text || "Texto"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-2 mb-3 rounded-2xl border border-slate-200 bg-slate-50 px-5 pb-5 pt-5">
      <div className="mb-4">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Vista previa
        </div>
        <div className="mt-1 text-sm font-semibold text-slate-800">Sala</div>
      </div>
      <div className="flex min-h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white p-7">
        <div
          className="relative overflow-hidden rounded-2xl border border-slate-300 bg-slate-50"
          style={{
            width: "100%",
            maxWidth: 240,
            aspectRatio: `${room.width} / ${room.height}`,
          }}
        >
          {room.walls.map((wall) => (
            <div
              key={wall.id}
              className={
                wall.kind === "door"
                  ? "absolute rounded-md"
                  : "absolute rounded-sm"
              }
              style={{
                left: `${(wall.x / room.width) * 100}%`,
                top: `${(wall.y / room.height) * 100}%`,
                width: `${(wall.width / room.width) * 100}%`,
                height: `${(wall.height / room.height) * 100}%`,
                backgroundColor:
                  wall.kind === "door" ? "transparent" : wall.color,
                border:
                  wall.kind === "door" ? `1px solid ${wall.color}` : undefined,
                transform: `rotate(${wall.rotation}deg)`,
              }}
            />
          ))}
          {room.tables.map((table) => (
            <div
              key={table.id}
              className={[
                "absolute flex items-center justify-center border border-slate-400 bg-slate-200",

                table.kind === "round" ? "rounded-full" : "rounded-2xl",
              ].join(" ")}
              style={{
                left: `${(table.x / room.width) * 100}%`,
                top: `${(table.y / room.height) * 100}%`,
                width: `${(table.width / room.width) * 100}%`,
                height: `${(table.height / room.height) * 100}%`,
                transform: `rotate(${table.rotation}deg)`,
              }}
            />
          ))}
          {room.texts.map((text) => {
            const horizontalAlign = text.horizontalAlign ?? "center";
            const verticalAlign = text.verticalAlign ?? "center";
            const justifyContent =
              horizontalAlign === "left"
                ? "flex-start"
                : horizontalAlign === "right"
                  ? "flex-end"
                  : "center";
            const alignItems =
              verticalAlign === "top"
                ? "flex-start"
                : verticalAlign === "bottom"
                  ? "flex-end"
                  : "center";
            return (
              <div
                key={text.id}
                className="absolute flex overflow-hidden"
                style={{
                  left: `${(text.x / room.width) * 100}%`,
                  top: `${(text.y / room.height) * 100}%`,
                  width: `${(Math.max(20, text.width) / room.width) * 100}%`,
                  height: `${(Math.max(20, text.height) / room.height) * 100}%`,
                  justifyContent,
                  alignItems,
                  color: text.color,
                  fontWeight: text.bold ? 700 : 400,
                  transform: `rotate(${text.rotation}deg)`,
                  fontSize: 7,
                  textAlign: horizontalAlign,
                  whiteSpace: "pre-wrap",
                }}
              >
                {text.text}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPanel({
  room,
  selectedTable,
  selectedWall,
  selectedText,
  onRoomNameChange,
  onRoomSizeChange,
  onRoomIconChange,
  onTableNameChange,
  onShapeChange,
  onSizeChange,
  onRotateTable,
  onWallSizeChange,
  onWallColorChange,
  onWallDoorSideChange,
  onRotateWall,
  onAddSeat,
  onRemoveSeat,
  onDeleteTable,
  onDeleteTables,
  onDeleteWall,
  onSelectTable,
  onSelectSeat,
  onTextChange,
  onRotateText,
  onDeleteText,
  onDeleteEverything,
}: PropertiesPanelProps) {
  const showTable =
    selectedTable !== null && selectedWall === null && selectedText === null;
  const showWall =
    selectedWall !== null && selectedTable === null && selectedText === null;
  const showText =
    selectedText !== null && selectedTable === null && selectedWall === null;

  const showRoom = !showTable && !showWall && !showText;
  const [roomWidthInput, setRoomWidthInput] = useState("");
  const [roomHeightInput, setRoomHeightInput] = useState("");
  const [tableWidthInput, setTableWidthInput] = useState("");
  const [tableHeightInput, setTableHeightInput] = useState("");
  const [wallWidthInput, setWallWidthInput] = useState("");
  const [wallHeightInput, setWallHeightInput] = useState("");

  useEffect(() => {
    setRoomWidthInput(String(Math.round(room.width)));
    setRoomHeightInput(String(Math.round(room.height)));
  }, [room.width, room.height]);

  useEffect(() => {
    if (!selectedTable) {
      setTableWidthInput("");
      setTableHeightInput("");

      return;
    }

    setTableWidthInput(String(Math.round(selectedTable.width)));
    setTableHeightInput(String(Math.round(selectedTable.height)));
  }, [selectedTable?.id, selectedTable?.width, selectedTable?.height]);

  useEffect(() => {
    if (!selectedWall) {
      setWallWidthInput("");
      setWallHeightInput("");

      return;
    }

    setWallWidthInput(String(Math.round(selectedWall.width)));
    setWallHeightInput(String(Math.round(selectedWall.height)));
  }, [selectedWall?.id, selectedWall?.width, selectedWall?.height]);

  const renderRoom = () => (
    <div className="flex flex-col gap-6 p-5">
      <div>
        <div className={sectionTitleClass}>Sala</div>
        <input
          type="text"
          value={room.name}
          onInput={(event) => onRoomNameChange(event.currentTarget.value)}
          className={`${inputClass} mt-2`}
          placeholder="Nombre de la sala"
        />
      </div>
      <div>
        <div className={sectionTitleClass}>Icono</div>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {ROOM_ICONS.map(({ id, label }) => {
            const Icon = getIconComponent(id);
            const active = room.icon === id;

            return (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={label}
                aria-pressed={active}
                onClick={() => onRoomIconChange(id)}
                className={[
                  "flex h-10 items-center justify-center rounded-xl border transition",
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100",
                ].join(" ")}
              >
                <Icon className="h-5 w-5" />
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div className={sectionTitleClass}>Tamaño de la sala</div>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <label>
            <span className="mb-1 block text-xs text-slate-500">Ancho</span>
            <input
              type="number"
              min="0"
              step="1"
              value={roomWidthInput}
              onInput={(event) => {
                const value = event.currentTarget.value;

                setRoomWidthInput(value);

                if (value === "") return;

                const width = Number(value);

                if (Number.isFinite(width) && width > 0)
                  onRoomSizeChange(width, room.height);
              }}
              onBlur={() => {
                if (roomWidthInput === "" || Number(roomWidthInput) <= 0)
                  setRoomWidthInput(String(Math.round(room.width)));
              }}
              className={inputClass}
            />
          </label>
          <label>
            <span className="mb-1 block text-xs text-slate-500">Alto</span>
            <input
              type="number"
              min="0"
              step="1"
              value={roomHeightInput}
              onInput={(event) => {
                const value = event.currentTarget.value;

                setRoomHeightInput(value);

                if (value === "") return;

                const height = Number(value);

                if (Number.isFinite(height) && height > 0)
                  onRoomSizeChange(room.width, height);
              }}
              onBlur={() => {
                if (roomHeightInput === "" || Number(roomHeightInput) <= 0)
                  setRoomHeightInput(String(Math.round(room.height)));
              }}
              className={inputClass}
            />
          </label>
        </div>
      </div>
      <div>
        <div className={sectionTitleClass}>Mesas</div>
        <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {room.tables.length === 0 ? (
            <div className="px-3 py-4 text-center text-sm text-slate-400">
              No hay mesas
            </div>
          ) : (
            room.tables.map((table) => (
              <div
                key={table.id}
                className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5 last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => onSelectTable(table.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  {table.kind === "round" ? (
                    <Circle className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-800">
                      {table.name}
                    </div>
                    <div className="text-xs text-slate-400">
                      {table.seats.length}{" "}
                      {table.seats.length === 1 ? "asiento" : "asientos"}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTable(table.id)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  aria-label={`Eliminar ${table.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
        <button
          type="button"
          disabled={room.tables.length === 0}
          onClick={onDeleteTables}
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 className="h-4 w-4" />
          Eliminar mesas
        </button>
      </div>
      <button
        type="button"
        onClick={onDeleteEverything}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-3 text-sm font-semibold text-white transition hover:bg-red-700"
      >
        <Trash2 className="h-4 w-4" />
        Eliminar todo
      </button>
    </div>
  );

  const renderTable = () => {
    if (!selectedTable) return null;

    const round = selectedTable.kind === "round";
    const handleTableWidthInput = (value: string) => {
      setTableWidthInput(value);

      if (value === "") return;

      const width = Number(value);

      if (!Number.isFinite(width) || width <= 0) return;

      if (round) {
        setTableHeightInput(String(width));

        onSizeChange(selectedTable.id, width, width);

        return;
      }

      onSizeChange(selectedTable.id, width, selectedTable.height);
    };

    const handleTableHeightInput = (value: string) => {
      setTableHeightInput(value);

      if (value === "") return;

      const height = Number(value);

      if (!Number.isFinite(height) || height <= 0) return;

      if (round) {
        setTableWidthInput(String(height));

        onSizeChange(selectedTable.id, height, height);

        return;
      }

      onSizeChange(selectedTable.id, selectedTable.width, height);
    };

    const handleTableWidthBlur = () => {
      if (tableWidthInput === "" || Number(tableWidthInput) <= 0) {
        const value = String(Math.round(selectedTable.width));

        setTableWidthInput(value);

        if (round) setTableHeightInput(value);
      }
    };

    const handleTableHeightBlur = () => {
      if (tableHeightInput === "" || Number(tableHeightInput) <= 0) {
        const value = String(Math.round(selectedTable.height));

        setTableHeightInput(value);

        if (round) setTableWidthInput(value);
      }
    };

    return (
      <div className="flex flex-col gap-6 p-5">
        <div>
          <div className={sectionTitleClass}>Mesa</div>
          <input
            type="text"
            value={selectedTable.name}
            onInput={(event) =>
              onTableNameChange(selectedTable.id, event.currentTarget.value)
            }
            className={`${inputClass} mt-2`}
          />
        </div>
        <div>
          <div className={sectionTitleClass}>Asientos</div>
          <div className="mt-2 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-2">
            <button
              type="button"
              disabled={selectedTable.seats.length === 0}
              onClick={() => onRemoveSeat(selectedTable.id)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Quitar asiento"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-slate-800">
              {selectedTable.seats.length}
            </span>
            <button
              type="button"
              onClick={() => onAddSeat(selectedTable.id)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50"
              aria-label="Añadir asiento"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Forma</div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onShapeChange(selectedTable.id, "round")}
              className={[
                "flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition",
                round
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              <Circle className="h-4 w-4" />
              Redonda
            </button>
            <button
              type="button"
              onClick={() => onShapeChange(selectedTable.id, "square")}
              className={[
                "flex h-10 items-center justify-center gap-2 rounded-xl border text-sm font-medium transition",
                !round
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              <Square className="h-4 w-4" />
              Cuadrada
            </button>
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Dimensiones</div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label>
              <span className="mb-1 block text-xs text-slate-500">Ancho</span>
              <input
                type="number"
                min="0"
                step="1"
                value={tableWidthInput}
                onInput={(event) =>
                  handleTableWidthInput(event.currentTarget.value)
                }
                onBlur={handleTableWidthBlur}
                className={inputClass}
              />
            </label>
            <label>
              <span className="mb-1 block text-xs text-slate-500">Alto</span>
              <input
                type="number"
                min="0"
                step="1"
                value={tableHeightInput}
                onInput={(event) =>
                  handleTableHeightInput(event.currentTarget.value)
                }
                onBlur={handleTableHeightBlur}
                className={inputClass}
              />
            </label>
          </div>
          {round && (
            <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-400">
              Las mesas redondas mantienen el mismo ancho y alto.
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDeleteTable(selectedTable.id)}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-3 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <Trash2 className="h-4 w-4" />
          Eliminar mesa
        </button>
        <div>
          <div className={sectionTitleClass}>Ocupación</div>
          <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {selectedTable.seats.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-slate-400">
                No hay asientos
              </div>
            ) : (
              selectedTable.seats.map((seat, index) => {
                const guest = getGuest(room.guests, seat.personId);

                return (
                  <button
                    key={seat.id}
                    type="button"
                    onClick={() => onSelectSeat(selectedTable.id, seat.id)}
                    className="flex w-full items-center justify-between border-b border-slate-100 px-3 py-3 text-left transition last:border-b-0 hover:bg-slate-50 active:bg-slate-100"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-400">
                        Asiento {index + 1}
                      </div>
                      <div
                        className={[
                          "truncate text-sm font-medium",

                          guest ? "text-slate-800" : "text-slate-400",
                        ].join(" ")}
                      >
                        {guest ? guest.name : "Vacío"}
                      </div>
                    </div>
                    <span className="ml-3 shrink-0 text-xs font-medium text-slate-400">
                      Ver
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderWall = () => {
    if (!selectedWall) return null;

    const isDoor = selectedWall.kind === "door";

    const handleWallWidthInput = (value: string) => {
      setWallWidthInput(value);

      if (value === "") return;

      const width = Number(value);

      if (!Number.isFinite(width) || width <= 0) return;

      if (isDoor) {
        const ratio =
          selectedWall.height > 0
            ? selectedWall.width / selectedWall.height
            : 1;

        const height = Math.max(1, Math.round(width / Math.max(ratio, 0.01)));

        setWallHeightInput(String(height));
        onWallSizeChange(selectedWall.id, width, height);

        return;
      }

      onWallSizeChange(selectedWall.id, width, selectedWall.height);
    };

    const handleWallHeightInput = (value: string) => {
      setWallHeightInput(value);

      if (value === "") return;

      const height = Number(value);

      if (!Number.isFinite(height) || height <= 0) return;

      if (isDoor) {
        const ratio =
          selectedWall.height > 0
            ? selectedWall.width / selectedWall.height
            : 1;

        const width = Math.max(1, Math.round(height * ratio));

        setWallWidthInput(String(width));
        onWallSizeChange(selectedWall.id, width, height);

        return;
      }

      onWallSizeChange(selectedWall.id, selectedWall.width, height);
    };

    const handleWallWidthBlur = () => {
      if (wallWidthInput === "" || Number(wallWidthInput) <= 0) {
        const value = String(Math.round(selectedWall.width));

        setWallWidthInput(value);

        if (isDoor) setWallHeightInput(String(Math.round(selectedWall.height)));
      }
    };

    const handleWallHeightBlur = () => {
      if (wallHeightInput === "" || Number(wallHeightInput) <= 0) {
        const value = String(Math.round(selectedWall.height));

        setWallHeightInput(value);

        if (isDoor) setWallWidthInput(String(Math.round(selectedWall.width)));
      }
    };

    return (
      <div className="flex flex-col gap-6 p-5">
        {isDoor && (
          <div>
            <div className={sectionTitleClass}>Apertura</div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onWallDoorSideChange(selectedWall.id, "left")}
                className={[
                  "flex h-10 items-center justify-center rounded-xl border text-sm font-medium transition-colors",
                  selectedWall.doorSide === "left"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                ].join(" ")}
              >
                Izquierda
              </button>
              <button
                type="button"
                onClick={() => onWallDoorSideChange(selectedWall.id, "right")}
                className={[
                  "flex h-10 items-center justify-center rounded-xl border text-sm font-medium transition-colors",

                  selectedWall.doorSide === "right"
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                ].join(" ")}
              >
                Derecha
              </button>
            </div>
          </div>
        )}
        <div>
          <div className={sectionTitleClass}>Dimensiones</div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label>
              <span className="mb-1 block text-xs text-slate-500">Ancho</span>
              <input
                type="number"
                min="0"
                step="1"
                value={wallWidthInput}
                onInput={(event) =>
                  handleWallWidthInput(event.currentTarget.value)
                }
                onBlur={handleWallWidthBlur}
                className={inputClass}
              />
            </label>
            <label>
              <span className="mb-1 block text-xs text-slate-500">Alto</span>
              <input
                type="number"
                min="0"
                step="1"
                value={wallHeightInput}
                onInput={(event) =>
                  handleWallHeightInput(event.currentTarget.value)
                }
                onBlur={handleWallHeightBlur}
                className={inputClass}
              />
            </label>
          </div>
          {isDoor && (
            <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-400">
              Las puertas mantienen su proporción al modificar ancho o alto.
            </div>
          )}
        </div>
        <div>
          <div className={sectionTitleClass}>Color</div>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="color"
              value={selectedWall.color}
              onInput={(event) =>
                onWallColorChange(selectedWall.id, event.currentTarget.value)
              }
              className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            />
            <input
              type="text"
              value={selectedWall.color}
              onInput={(event) =>
                onWallColorChange(selectedWall.id, event.currentTarget.value)
              }
              className={inputClass}
              placeholder="#64748b"
            />
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Posición</div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-xs text-slate-400">X</div>
              <div className="mt-1 text-sm font-medium text-slate-700">
                {Math.round(selectedWall.x)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-xs text-slate-400">Y</div>
              <div className="mt-1 text-sm font-medium text-slate-700">
                {Math.round(selectedWall.y)}
              </div>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onDeleteWall(selectedWall.id)}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-3 text-sm font-semibold text-white transition hover:bg-red-700"
        >
          <Trash2 className="h-4 w-4" />
          {isDoor ? "Eliminar puerta" : "Eliminar pared"}
        </button>
      </div>
    );
  };

  const renderText = () => {
    if (!selectedText) return null;

    const currentHorizontal = selectedText.horizontalAlign ?? "center";
    const currentVertical = selectedText.verticalAlign ?? "center";

    return (
      <div className="flex flex-col gap-6 p-5">
        <div>
          <div className={sectionTitleClass}>Texto</div>
          <textarea
            value={selectedText.text}
            onInput={(event) =>
              onTextChange(selectedText.id, { text: event.currentTarget.value })
            }
            className="mt-2 min-h-24 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            placeholder="Escribe el texto..."
          />
        </div>
        <div>
          <div className={sectionTitleClass}>Tamaño</div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {(
              [
                ["sm", "S"],
                ["md", "M"],
                ["lg", "L"],
                ["xl", "XL"],
              ] as const
            ).map(([size, label]) => (
              <button
                key={size}
                type="button"
                onClick={() => onTextChange(selectedText.id, { size })}
                className={[
                  "flex h-10 items-center justify-center rounded-xl border text-sm font-medium transition-colors",
                  selectedText.size === size
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Alineación</div>
          <div className="mt-2 rounded-xl border border-slate-200 bg-white p-2">
            <div className="grid grid-cols-3 gap-1.5">
              {TEXT_ALIGNMENT_OPTIONS.map(
                ({ id, horizontal, vertical, label, icon: Icon }) => {
                  const active =
                    currentHorizontal === horizontal &&
                    currentVertical === vertical;

                  return (
                    <button
                      key={id}
                      type="button"
                      title={label}
                      aria-label={label}
                      aria-pressed={active}
                      onClick={() =>
                        onTextChange(selectedText.id, {
                          horizontalAlign: horizontal,
                          verticalAlign: vertical,
                        })
                      }
                      className={[
                        "flex h-11 items-center justify-center rounded-lg border transition-colors",
                        active
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800",
                      ].join(" ")}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                },
              )}
            </div>
            <div className="mt-2 text-center text-[11px] text-slate-400">
              {TEXT_ALIGNMENT_OPTIONS.find(
                (option) =>
                  option.horizontal === currentHorizontal &&
                  option.vertical === currentVertical,
              )?.label ?? "Centro centro"}
            </div>
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Estilo</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                onTextChange(selectedText.id, {
                  bold: !selectedText.bold,
                })
              }
              className={[
                "h-10 rounded-xl border text-sm font-bold",
                selectedText.bold
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              B
            </button>
            <button
              type="button"
              onClick={() =>
                onTextChange(selectedText.id, {
                  italic: !selectedText.italic,
                })
              }
              className={[
                "h-10 rounded-xl border text-sm italic",
                selectedText.italic
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              I
            </button>

            <button
              type="button"
              onClick={() =>
                onTextChange(selectedText.id, {
                  underline: !selectedText.underline,
                })
              }
              className={[
                "h-10 rounded-xl border text-sm underline",

                selectedText.underline
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
              ].join(" ")}
            >
              U
            </button>
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Color</div>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="color"
              value={selectedText.color}
              onInput={(event) =>
                onTextChange(selectedText.id, {
                  color: event.currentTarget.value,
                })
              }
              className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            />
            <input
              type="text"
              value={selectedText.color}
              onInput={(event) =>
                onTextChange(selectedText.id, {
                  color: event.currentTarget.value,
                })
              }
              className={inputClass}
              placeholder="#0f172a"
            />
          </div>
        </div>
        <div>
          <div className={sectionTitleClass}>Sombra</div>
          <label className="mt-2 flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-3">
            <div>
              <div className="text-sm font-medium text-slate-800">
                Usar sombra
              </div>
              <div className="mt-0.5 text-xs text-slate-400">
                Añade profundidad al texto
              </div>
            </div>
            <input
              type="checkbox"
              checked={selectedText.shadow}
              onChange={(event) =>
                onTextChange(selectedText.id, {
                  shadow: event.currentTarget.checked,
                })
              }
              className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-slate-900"
            />
          </label>
          {selectedText.shadow && (
            <div className="mt-3 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div>
                <div className="mb-2 text-xs font-medium text-slate-500">
                  Intensidad
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {TEXT_SHADOW_OPTIONS.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() =>
                        onTextChange(selectedText.id, { shadowSize: id })
                      }
                      className={[
                        "flex h-9 items-center justify-center rounded-lg border text-sm font-medium transition-colors",

                        selectedText.shadowSize === id
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100",
                      ].join(" ")}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 text-xs font-medium text-slate-500">
                  Color
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={selectedText.shadowColor}
                    onInput={(event) =>
                      onTextChange(selectedText.id, {
                        shadowColor: event.currentTarget.value,
                      })
                    }
                    className="h-10 w-14 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                  />

                  <input
                    type="text"
                    value={selectedText.shadowColor}
                    onInput={(event) =>
                      onTextChange(selectedText.id, {
                        shadowColor: event.currentTarget.value,
                      })
                    }
                    className={inputClass}
                    placeholder="#000000"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDeleteText(selectedText.id)}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700"
        >
          <Trash2 className="h-4 w-4" />
          Eliminar texto
        </button>
      </div>
    );
  };

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <aside className="h-full w-full overflow-y-auto bg-white">
      <Preview
        room={room}
        selectedTable={selectedTable}
        selectedWall={selectedWall}
        selectedText={selectedText}
        onRotateTable={onRotateTable}
        onRotateWall={onRotateWall}
        onRotateText={onRotateText}
      />

      {showRoom && renderRoom()}

      {showTable && renderTable()}

      {showWall && renderWall()}

      {showText && renderText()}
    </aside>
  );
}
