import { useCallback } from "preact/hooks";

import type {
  DirectionKind,
  Room,
  SelectionKind,
  StateSetter,
  Table,
  TableKind,
  TextElement,
  Wall,
} from "../types";
import {
  DEFAULT_DOOR_SIZE,
  MIN_DOOR_SIZE,
  ROOM_EDGE_MARGIN,
  TEXT_EDGE_MARGIN,
} from "./constants";
import { clamp, createId, createSeat, getRotatedBounds } from "./helpers";

interface UseElementActionsOptions {
  room: Room | null;
  updateRoom: (
    updater: (current: Room) => Room,
    options?: {
      history?: boolean;
    },
  ) => void;
  selectedTableIds: string[];
  selectedWallId: string | null;
  selectedTextId: string | null;
  setSelectedTableIds: StateSetter<string[]>;
  setSelectedWallId: StateSetter<string | null>;
  setSelectedTextId: StateSetter<string | null>;
  setSelectedSeat: StateSetter<{
    tableId: string;
    seatId: string;
  } | null>;
  setFocusTableId: StateSetter<string | null>;
  setMobilePanelOpen: StateSetter<boolean>;
  resetPropertyNavigation: () => void;
}

export function useElementActions({
  room,
  updateRoom,
  selectedTableIds,
  selectedWallId,
  selectedTextId,
  setSelectedTableIds,
  setSelectedWallId,
  setSelectedTextId,
  setSelectedSeat,
  setFocusTableId,
  setMobilePanelOpen,
  resetPropertyNavigation,
}: UseElementActionsOptions) {
  const addTable = useCallback(
    (kind: TableKind) => {
      if (!room) return;

      const usedNumbers = new Set(room.tables.map((table) => table.number));

      let number = 1;
      while (usedNumbers.has(number)) number += 1;

      const width = kind === "round" ? 180 : 220;
      const height = kind === "round" ? 180 : 140;
      const table: Table = {
        id: createId(),
        number,
        name: `Mesa ${number}`,
        kind,
        x: clamp((room.width - width) / 2, 0, Math.max(0, room.width - width)),
        y: clamp(
          (room.height - height) / 2,
          0,
          Math.max(0, room.height - height),
        ),
        width,
        height,
        rotation: 0,
        seats: Array.from({ length: 4 }, createSeat),
      };

      updateRoom((current) => ({
        ...current,
        tables: [...current.tables, table],
      }));

      setSelectedTableIds([table.id]);
      setSelectedWallId(null);
      setSelectedTextId(null);
      setSelectedSeat(null);
      setFocusTableId(table.id);
    },
    [
      room,
      setFocusTableId,
      setSelectedSeat,
      setSelectedTableIds,
      setSelectedTextId,
      setSelectedWallId,
      updateRoom,
    ],
  );

  const moveTables = useCallback(
    (
      positions: {
        id: string;
        x: number;
        y: number;
      }[],
    ) => {
      if (!positions.length) return;

      const positionMap = new Map(
        positions.map((position) => [position.id, position]),
      );

      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) => {
          const position = positionMap.get(table.id);

          return position
            ? {
                ...table,
                x: position.x,
                y: position.y,
              }
            : table;
        }),
      }));
    },
    [updateRoom],
  );

  const resizeTable = useCallback(
    (
      tableId: string,
      width: number,
      height: number,
      x?: number,
      y?: number,
    ) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                width: Math.max(1, Math.round(width)),
                height: Math.max(1, Math.round(height)),
                ...(x !== undefined ? { x } : {}),
                ...(y !== undefined ? { y } : {}),
              }
            : table,
        ),
      }));
    },
    [updateRoom],
  );

  const renameTable = useCallback(
    (tableId: string, name: string) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId ? { ...table, name } : table,
        ),
      }));
    },
    [updateRoom],
  );

  const changeTableShape = useCallback(
    (tableId: string, shape: TableKind) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) => {
          if (table.id !== tableId) return table;

          if (shape === "round") {
            const size = Math.min(table.width, table.height);
            const bounds = getRotatedBounds(
              table.x,
              table.y,
              table.width,
              table.height,
              table.rotation,
            );

            return {
              ...table,
              kind: shape,
              width: size,
              height: size,
              x: clamp(
                bounds.x + bounds.width / 2 - size / 2,
                0,
                Math.max(0, current.width - size),
              ),
              y: clamp(
                bounds.y + bounds.height / 2 - size / 2,
                0,
                Math.max(0, current.height - size),
              ),
            };
          }

          return { ...table, kind: shape };
        }),
      }));
    },
    [updateRoom],
  );

  const rotateTable = useCallback(
    (tableId: string, direction: DirectionKind) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) => {
          if (table.id !== tableId) return table;

          const oldBounds = getRotatedBounds(
            table.x,
            table.y,
            table.width,
            table.height,
            table.rotation,
          );
          const rotation =
            direction === "right"
              ? (((table.rotation + 90) % 360) as Table["rotation"])
              : (((table.rotation + 270) % 360) as Table["rotation"]);
          const newBounds = getRotatedBounds(
            0,
            0,
            table.width,
            table.height,
            rotation,
          );

          return {
            ...table,
            rotation,
            x: clamp(
              oldBounds.x + oldBounds.width / 2 - newBounds.width / 2,
              0,
              Math.max(0, current.width - newBounds.width),
            ),
            y: clamp(
              oldBounds.y + oldBounds.height / 2 - newBounds.height / 2,
              0,
              Math.max(0, current.height - newBounds.height),
            ),
          };
        }),
      }));
    },
    [updateRoom],
  );

  const addSeat = useCallback(
    (tableId: string) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId
            ? { ...table, seats: [...table.seats, createSeat()] }
            : table,
        ),
      }));
    },
    [updateRoom],
  );

  const removeSeat = useCallback(
    (tableId: string) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                seats:
                  table.seats.length > 0
                    ? table.seats.slice(0, -1)
                    : table.seats,
              }
            : table,
        ),
      }));
    },
    [updateRoom],
  );

  const deleteTable = useCallback(
    (tableId: string) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.filter((table) => table.id !== tableId),
      }));

      setSelectedTableIds((ids) => ids.filter((id) => id !== tableId));
      setSelectedSeat((seat) => (seat?.tableId === tableId ? null : seat));
      setMobilePanelOpen(false);
      setFocusTableId(null);
      resetPropertyNavigation();
    },
    [
      resetPropertyNavigation,
      setFocusTableId,
      setMobilePanelOpen,
      setSelectedSeat,
      setSelectedTableIds,
      updateRoom,
    ],
  );

  const deleteAllTables = useCallback(() => {
    if (!room || room.tables.length === 0) return;

    updateRoom((current) => ({ ...current, tables: [] }));

    setSelectedTableIds([]);
    setSelectedSeat(null);
    setFocusTableId(null);
    setMobilePanelOpen(false);
    resetPropertyNavigation();
  }, [
    resetPropertyNavigation,
    room,
    setFocusTableId,
    setMobilePanelOpen,
    setSelectedSeat,
    setSelectedTableIds,
    updateRoom,
  ]);

  const addWall = useCallback(() => {
    if (!room) return;

    const width = 200;
    const height = 20;
    const wall: Wall = {
      id: createId(),
      kind: "wall",
      doorSide: "left",
      x: clamp(
        (room.width - width) / 2,
        ROOM_EDGE_MARGIN,
        Math.max(ROOM_EDGE_MARGIN, room.width - ROOM_EDGE_MARGIN - width),
      ),
      y: clamp(
        (room.height - height) / 2,
        ROOM_EDGE_MARGIN,
        Math.max(ROOM_EDGE_MARGIN, room.height - ROOM_EDGE_MARGIN - height),
      ),
      width,
      height,
      rotation: 0,
      color: "#475569",
    };

    updateRoom((current) => ({ ...current, walls: [...current.walls, wall] }));

    setSelectedWallId(wall.id);
    setSelectedTableIds([]);
    setSelectedTextId(null);
    setSelectedSeat(null);
  }, [
    room,
    setSelectedSeat,
    setSelectedTableIds,
    setSelectedTextId,
    setSelectedWallId,
    updateRoom,
  ]);

  const addDoor = useCallback(() => {
    if (!room) return;

    const maxSize = Math.max(
      MIN_DOOR_SIZE,
      Math.min(
        DEFAULT_DOOR_SIZE,
        room.width - ROOM_EDGE_MARGIN * 2,
        room.height - ROOM_EDGE_MARGIN * 2,
      ),
    );
    const size = Math.round(maxSize);
    const door: Wall = {
      id: createId(),
      kind: "door",
      doorSide: "left",
      x: clamp(
        (room.width - size) / 2,
        ROOM_EDGE_MARGIN,
        Math.max(ROOM_EDGE_MARGIN, room.width - ROOM_EDGE_MARGIN - size),
      ),
      y: clamp(
        (room.height - size) / 2,
        ROOM_EDGE_MARGIN,
        Math.max(ROOM_EDGE_MARGIN, room.height - ROOM_EDGE_MARGIN - size),
      ),
      width: size,
      height: size,
      rotation: 0,
      color: "#475569",
    };

    updateRoom((current) => ({ ...current, walls: [...current.walls, door] }));

    setSelectedWallId(door.id);
    setSelectedTableIds([]);
    setSelectedTextId(null);
    setSelectedSeat(null);
  }, [
    room,
    setSelectedSeat,
    setSelectedTableIds,
    setSelectedTextId,
    setSelectedWallId,
    updateRoom,
  ]);

  const moveWall = useCallback(
    (wallId: string, x: number, y: number) => {
      updateRoom((current) => ({
        ...current,
        walls: current.walls.map((wall) =>
          wall.id === wallId ? { ...wall, x, y } : wall,
        ),
      }));
    },
    [updateRoom],
  );

  const resizeWall = useCallback(
    (wallId: string, width: number, height: number, x?: number, y?: number) => {
      updateRoom((current) => ({
        ...current,
        walls: current.walls.map((wall) => {
          if (wall.id !== wallId) return wall;

          if (wall.kind === "door") {
            const maxSize = Math.max(
              MIN_DOOR_SIZE,
              Math.min(
                current.width - ROOM_EDGE_MARGIN * 2,
                current.height - ROOM_EDGE_MARGIN * 2,
              ),
            );
            const size = clamp(
              Math.round(Math.max(width, height)),
              MIN_DOOR_SIZE,
              maxSize,
            );

            return {
              ...wall,
              width: size,
              height: size,
              x: clamp(
                x ?? wall.x + (wall.width - size) / 2,
                ROOM_EDGE_MARGIN,
                Math.max(
                  ROOM_EDGE_MARGIN,
                  current.width - ROOM_EDGE_MARGIN - size,
                ),
              ),
              y: clamp(
                y ?? wall.y + (wall.height - size) / 2,
                ROOM_EDGE_MARGIN,
                Math.max(
                  ROOM_EDGE_MARGIN,
                  current.height - ROOM_EDGE_MARGIN - size,
                ),
              ),
            };
          }

          return {
            ...wall,
            width: Math.max(1, Math.round(width)),
            height: Math.max(1, Math.round(height)),
            ...(x !== undefined ? { x } : {}),
            ...(y !== undefined ? { y } : {}),
          };
        }),
      }));
    },
    [updateRoom],
  );

  const changeWallColor = useCallback(
    (wallId: string, color: string) => {
      updateRoom((current) => ({
        ...current,
        walls: current.walls.map((wall) =>
          wall.id === wallId ? { ...wall, color } : wall,
        ),
      }));
    },
    [updateRoom],
  );

  const changeWallDoorSide = useCallback(
    (wallId: string, side: DirectionKind) => {
      updateRoom((current) => ({
        ...current,
        walls: current.walls.map((wall) =>
          wall.id === wallId ? { ...wall, doorSide: side } : wall,
        ),
      }));
    },
    [updateRoom],
  );

  const rotateWall = useCallback(
    (wallId: string, direction: DirectionKind) => {
      updateRoom((current) => ({
        ...current,
        walls: current.walls.map((wall) =>
          wall.id === wallId
            ? {
                ...wall,
                rotation:
                  direction === "right"
                    ? (((wall.rotation + 90) % 360) as Wall["rotation"])
                    : (((wall.rotation + 270) % 360) as Wall["rotation"]),
              }
            : wall,
        ),
      }));
    },
    [updateRoom],
  );

  const deleteWall = useCallback(
    (wallId: string) => {
      updateRoom((current) => ({
        ...current,
        walls: current.walls.filter((wall) => wall.id !== wallId),
      }));
      setSelectedWallId(null);
      setMobilePanelOpen(false);
      resetPropertyNavigation();
    },
    [
      resetPropertyNavigation,
      setMobilePanelOpen,
      setSelectedWallId,
      updateRoom,
    ],
  );

  const addText = useCallback(() => {
    if (!room) return;

    const text: TextElement = {
      id: createId(),
      text: "Texto",
      x: Math.max(TEXT_EDGE_MARGIN, room.width / 2 - 50),
      y: Math.max(TEXT_EDGE_MARGIN, room.height / 2 - 20),
      width: 120,
      height: 48,
      horizontalAlign: "center",
      verticalAlign: "center",
      rotation: 0,
      size: "md",
      bold: false,
      italic: false,
      underline: false,
      color: "#0f172a",
      shadow: false,
      shadowSize: "md",
      shadowColor: "#000000",
    };

    updateRoom((current) => ({
      ...current,
      texts: [...current.texts, text],
    }));
    setSelectedTextId(text.id);
    setSelectedTableIds([]);
    setSelectedWallId(null);
    setSelectedSeat(null);
  }, [
    room,
    setSelectedSeat,
    setSelectedTableIds,
    setSelectedTextId,
    setSelectedWallId,
    updateRoom,
  ]);

  const moveText = useCallback(
    (textId: string, x: number, y: number) => {
      updateRoom((current) => ({
        ...current,
        texts: current.texts.map((text) =>
          text.id === textId ? { ...text, x, y } : text,
        ),
      }));
    },
    [updateRoom],
  );

  const updateText = useCallback(
    (textId: string, patch: Partial<TextElement>) => {
      updateRoom((current) => ({
        ...current,
        texts: current.texts.map((text) =>
          text.id === textId ? { ...text, ...patch } : text,
        ),
      }));
    },
    [updateRoom],
  );

  const rotateText = useCallback(
    (textId: string, direction: DirectionKind) => {
      updateRoom((current) => ({
        ...current,
        texts: current.texts.map((text) =>
          text.id === textId
            ? {
                ...text,
                rotation:
                  direction === "right"
                    ? (((text.rotation + 90) % 360) as TextElement["rotation"])
                    : (((text.rotation + 270) %
                        360) as TextElement["rotation"]),
              }
            : text,
        ),
      }));
    },
    [updateRoom],
  );

  const deleteText = useCallback(
    (textId: string) => {
      updateRoom((current) => ({
        ...current,
        texts: current.texts.filter((text) => text.id !== textId),
      }));

      setSelectedTextId(null);
      setMobilePanelOpen(false);
      resetPropertyNavigation();
    },
    [
      resetPropertyNavigation,
      setMobilePanelOpen,
      setSelectedTextId,
      updateRoom,
    ],
  );

  const addElement = useCallback(
    (kind: TableKind | "wall" | "door" | "text") => {
      switch (kind) {
        case "square":
        case "round":
          addTable(kind);
          break;

        case "wall":
          addWall();
          break;

        case "door":
          addDoor();
          break;

        case "text":
          addText();
          break;
      }
    },
    [addDoor, addTable, addText, addWall],
  );

  const rotateElement = useCallback(
    (kind: SelectionKind, id: string, direction: DirectionKind) => {
      switch (kind) {
        case "table":
          rotateTable(id, direction);
          break;

        case "wall":
          rotateWall(id, direction);
          break;

        case "text":
          rotateText(id, direction);
          break;
      }
    },
    [rotateTable, rotateText, rotateWall],
  );

  const rotateSelected = useCallback(
    (direction: DirectionKind) => {
      if (selectedTableIds.length > 0) {
        const selectedIds = new Set(selectedTableIds);

        updateRoom((current) => ({
          ...current,

          tables: current.tables.map((table) => {
            if (!selectedIds.has(table.id)) return table;

            const oldBounds = getRotatedBounds(
              table.x,
              table.y,
              table.width,
              table.height,
              table.rotation,
            );
            const rotation =
              direction === "right"
                ? (((table.rotation + 90) % 360) as Table["rotation"])
                : (((table.rotation + 270) % 360) as Table["rotation"]);
            const newBounds = getRotatedBounds(
              0,
              0,
              table.width,
              table.height,
              rotation,
            );

            return {
              ...table,
              rotation,
              x: clamp(
                oldBounds.x + oldBounds.width / 2 - newBounds.width / 2,
                0,
                Math.max(0, current.width - newBounds.width),
              ),
              y: clamp(
                oldBounds.y + oldBounds.height / 2 - newBounds.height / 2,
                0,
                Math.max(0, current.height - newBounds.height),
              ),
            };
          }),
        }));

        return;
      }

      if (selectedWallId) {
        rotateWall(selectedWallId, direction);

        return;
      }

      if (selectedTextId) rotateText(selectedTextId, direction);
    },
    [
      rotateText,
      rotateWall,
      selectedTableIds,
      selectedTextId,
      selectedWallId,
      updateRoom,
    ],
  );

  const copyElement = useCallback(
    (kind: SelectionKind, id: string) => {
      const OFFSET = 20;

      updateRoom((current) => {
        if (kind === "table") {
          const source = current.tables.find((table) => table.id === id);

          if (!source) return current;

          const numbers = new Set(current.tables.map((table) => table.number));

          let number = 1;
          while (numbers.has(number)) number += 1;

          const copy: Table = {
            ...source,
            id: createId(),
            number,
            name: `Mesa ${number}`,
            x: clamp(
              source.x + OFFSET,
              0,
              Math.max(0, current.width - source.width),
            ),
            y: clamp(
              source.y + OFFSET,
              0,
              Math.max(0, current.height - source.height),
            ),
            seats: source.seats.map((seat) => ({
              ...seat,
              id: createId(),
              personId: null,
            })),
          };

          return {
            ...current,
            tables: [...current.tables, copy],
          };
        }

        if (kind === "wall") {
          const source = current.walls.find((wall) => wall.id === id);

          if (!source) return current;

          return {
            ...current,
            walls: [
              ...current.walls,
              {
                ...source,
                id: createId(),
                x: source.x + OFFSET,
                y: source.y + OFFSET,
              },
            ],
          };
        }

        const source = current.texts.find((text) => text.id === id);

        if (!source) return current;

        return {
          ...current,
          texts: [
            ...current.texts,
            {
              ...source,
              id: createId(),
              x: source.x + OFFSET,
              y: source.y + OFFSET,
            },
          ],
        };
      });
    },
    [updateRoom],
  );

  const copySelected = useCallback(() => {
    if (selectedTableIds.length > 0) {
      for (const tableId of selectedTableIds) copyElement("table", tableId);

      return;
    }

    if (selectedWallId !== null) {
      copyElement("wall", selectedWallId);

      return;
    }

    if (selectedTextId !== null) copyElement("text", selectedTextId);
  }, [copyElement, selectedTableIds, selectedTextId, selectedWallId]);

  const deleteElement = useCallback(
    (kind: SelectionKind, id: string) => {
      switch (kind) {
        case "table":
          deleteTable(id);
          break;

        case "wall":
          deleteWall(id);
          break;

        case "text":
          deleteText(id);
          break;
      }
    },
    [deleteTable, deleteText, deleteWall],
  );

  const deleteEverything = useCallback(() => {
    updateRoom((current) => ({
      ...current,
      tables: [],
      walls: [],
      texts: [],
      guests: [],
    }));

    setSelectedTableIds([]);
    setSelectedWallId(null);
    setSelectedTextId(null);
    setSelectedSeat(null);
    setFocusTableId(null);
    setMobilePanelOpen(false);
    resetPropertyNavigation();
  }, [
    resetPropertyNavigation,
    setFocusTableId,
    setMobilePanelOpen,
    setSelectedSeat,
    setSelectedTableIds,
    setSelectedTextId,
    setSelectedWallId,
    updateRoom,
  ]);

  return {
    addTable,
    moveTables,
    resizeTable,
    renameTable,
    changeTableShape,
    rotateTable,
    addSeat,
    removeSeat,
    deleteTable,
    deleteAllTables,
    addWall,
    addDoor,
    moveWall,
    resizeWall,
    changeWallColor,
    changeWallDoorSide,
    rotateWall,
    deleteWall,
    addText,
    moveText,
    updateText,
    rotateText,
    deleteText,
    addElement,
    rotateElement,
    rotateSelected,
    copyElement,
    copySelected,
    deleteElement,
    deleteEverything,
  };
}
