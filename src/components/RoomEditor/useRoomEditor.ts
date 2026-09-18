import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import type {
  PanPosition,
  ResizeHandle,
  SelectionKind,
  Table,
  TextElement,
  Wall as WallType,
} from "../../types";
import type {
  ContextItem,
  ContextMenuState,
  DragState,
  Guide,
  LiveDrag,
  ResizeState,
  RoomEditorProps,
} from "./types";
import {
  AUTO_PAN_EDGE,
  AUTO_PAN_MAX_SPEED,
  CONTEXT_MENU_MARGIN,
  DRAG_THRESHOLD,
  LONG_PRESS_MS,
  MAX_ZOOM,
  MIN_DOOR_SIZE,
  MIN_TABLE_SIZE,
  MIN_TEXT_HEIGHT,
  MIN_TEXT_WIDTH,
  MIN_WALL_HEIGHT,
  MIN_WALL_WIDTH,
  MIN_ZOOM,
  ROOM_EDGE_MARGIN,
  SNAP_DISTANCE,
  SNAP_THRESHOLD,
  TEXT_EDGE_MARGIN,
} from "./constants";
import {
  clamp,
  constrainPan,
  fitResizeToRoom,
  getHandleSigns,
  getRotatedBounds,
  getTableBounds,
  getTextApproximateBounds,
  getWallBounds,
  rotatePointToLocal,
} from "./geometry";

export function useRoomEditor({
  room,
  zoom,
  pan: externalPan,
  onViewportChange,
  toolMode,
  selectedTableIds,
  onSelect,
  onSelectWall,
  onSelectText,
  onClearSelection,
  onMoveTables,
  onResizeTable,
  onMoveWall,
  onResizeWall,
  onMoveText,
  onTextChange,
  onRotate,
  onSeatClick,
  onDelete,
  onCopy,
  onOpenProperties,
  focusTableId,
}: RoomEditorProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef(room);
  const panRef = useRef(externalPan);
  const zoomRef = useRef(zoom);
  const dragRef = useRef<DragState | null>(null);
  const resizeRef = useRef<ResizeState | null>(null);
  const activePointersRef = useRef(new Map<number, PointerEvent>());
  const longPressRef = useRef<number | null>(null);
  const longPressTargetRef = useRef<{
    kind: SelectionKind;
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const pinchRef = useRef<{
    startDistance: number;
    startZoom: number;
    worldX: number;
    worldY: number;
  } | null>(null);
  const panningRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);
  const liveDragRef = useRef<LiveDrag>(null);
  const pendingLiveDragRef = useRef<LiveDrag>(null);
  const liveDragFrameRef = useRef<number | null>(null);
  const pendingGuidesRef = useRef<Guide[]>([]);
  const centeredRoomRef = useRef<string | null>(null);
  const lastFocusedTableRef = useRef<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [liveDrag, setLiveDrag] = useState<LiveDrag>(null);
  const [isPanning, setIsPanning] = useState(false);
  const clearLongPressSafe = useCallback(() => {
    if (longPressRef.current !== null) {
      clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
    longPressTargetRef.current = null;
  }, []);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);
  useEffect(() => {
    panRef.current = externalPan;
  }, [externalPan.x, externalPan.y]);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);
  useEffect(() => {
    dragRef.current = null;
    resizeRef.current = null;
    liveDragRef.current = null;
    pendingLiveDragRef.current = null;
    if (liveDragFrameRef.current !== null) {
      cancelAnimationFrame(liveDragFrameRef.current);
      liveDragFrameRef.current = null;
    }
    setLiveDrag(null);
    setGuides([]);
    clearLongPressSafe();
    panningRef.current = null;
    setIsPanning(false);
  }, [clearLongPressSafe, toolMode]);

  const tableMap = useMemo(() => {
    const map = new Map<string, Table>();
    for (const table of room.tables) map.set(table.id, table);
    return map;
  }, [room.tables]);
  const wallMap = useMemo(() => {
    const map = new Map<string, WallType>();
    for (const wall of room.walls) map.set(wall.id, wall);
    return map;
  }, [room.walls]);
  const textMap = useMemo(() => {
    const map = new Map<string, TextElement>();
    for (const text of room.texts) map.set(text.id, text);
    return map;
  }, [room.texts]);
  const selectedTableSet = useMemo(
    () => new Set(selectedTableIds),
    [selectedTableIds],
  );
  const snapTargets = useMemo(() => {
    const xTargets = [0, room.width / 2, room.width];
    const yTargets = [0, room.height / 2, room.height];
    for (const table of room.tables) {
      const bounds = getTableBounds(table);
      xTargets.push(
        bounds.x,
        bounds.x + bounds.width / 2,
        bounds.x + bounds.width,
      );
      yTargets.push(
        bounds.y,
        bounds.y + bounds.height / 2,
        bounds.y + bounds.height,
      );
    }
    for (const wall of room.walls) {
      const bounds = getWallBounds(wall);
      xTargets.push(
        bounds.x,
        bounds.x + bounds.width / 2,
        bounds.x + bounds.width,
      );
      yTargets.push(
        bounds.y,
        bounds.y + bounds.height / 2,
        bounds.y + bounds.height,
      );
    }
    for (const text of room.texts) {
      const bounds = getTextApproximateBounds(text);
      xTargets.push(
        bounds.x,
        bounds.x + bounds.width / 2,
        bounds.x + bounds.width,
      );
      yTargets.push(
        bounds.y,
        bounds.y + bounds.height / 2,
        bounds.y + bounds.height,
      );
    }
    return {
      xTargets,
      yTargets,
    };
  }, [room.width, room.height, room.tables, room.walls, room.texts]);
  const contextItem = useMemo<ContextItem | null>(() => {
    if (!contextMenu) return null;

    if (contextMenu.kind === "table") {
      const item = tableMap.get(contextMenu.id);
      return item ? { kind: "table", item } : null;
    }

    if (contextMenu.kind === "wall") {
      const item = wallMap.get(contextMenu.id);
      return item ? { kind: "wall", item } : null;
    }

    const item = textMap.get(contextMenu.id);
    return item ? { kind: "text", item } : null;
  }, [contextMenu, tableMap, wallMap, textMap]);
  const getViewportRect = useCallback(
    () => viewportRef.current?.getBoundingClientRect() ?? null,
    [],
  );
  const updatePan = useCallback(
    (nextPan: PanPosition, nextZoom = zoomRef.current) => {
      if (
        !Number.isFinite(nextPan.x) ||
        !Number.isFinite(nextPan.y) ||
        !Number.isFinite(nextZoom) ||
        nextZoom <= 0
      )
        return;
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const constrained = constrainPan(
        nextPan,
        nextZoom,
        roomRef.current.width,
        roomRef.current.height,
        rect.width,
        rect.height,
      );
      panRef.current = constrained;
      onViewportChange(constrained, nextZoom);
    },
    [onViewportChange],
  );

  useEffect(() => {
    if (room.viewport === null) centeredRoomRef.current = null;
  }, [room.id, room.viewport]);
  useEffect(() => {
    if (room.viewport !== null || centeredRoomRef.current === room.id) return;

    let cancelled = false;
    let frame = 0;

    const centerRoom = () => {
      if (cancelled) return;

      const viewport = viewportRef.current;
      if (!viewport) {
        frame = requestAnimationFrame(centerRoom);

        return;
      }

      const rect = viewport.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        frame = requestAnimationFrame(centerRoom);

        return;
      }

      const currentZoom = clamp(zoomRef.current, MIN_ZOOM, MAX_ZOOM);
      centeredRoomRef.current = room.id;
      updatePan(
        {
          x: (rect.width - room.width * currentZoom) / 2,
          y: (rect.height - room.height * currentZoom) / 2,
        },
        currentZoom,
      );
    };
    frame = requestAnimationFrame(centerRoom);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [room.id, room.width, room.height, room.viewport, updatePan]);
  useEffect(() => {
    if (!contextMenu) return;
    const frame = requestAnimationFrame(() => {
      const menu = contextMenuRef.current;

      if (!menu) return;

      const rect = menu.getBoundingClientRect();
      const x = clamp(
        contextMenu.x,
        CONTEXT_MENU_MARGIN,
        window.innerWidth - rect.width - CONTEXT_MENU_MARGIN,
      );
      const y = clamp(
        contextMenu.y,
        CONTEXT_MENU_MARGIN,
        window.innerHeight - rect.height - CONTEXT_MENU_MARGIN,
      );

      if (
        Math.abs(x - contextMenu.x) > 0.5 ||
        Math.abs(y - contextMenu.y) > 0.5
      ) {
        setContextMenu((current) => (current ? { ...current, x, y } : null));
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [contextMenu]);
  useEffect(() => {
    if (!contextMenu) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      const menu = contextMenuRef.current;

      if (target && menu?.contains(target)) return;

      setContextMenu(null);
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsidePointerDown,
        true,
      );
    };
  }, [contextMenu]);

  const startLongPress = useCallback(
    (kind: SelectionKind, id: string, event: PointerEvent) => {
      clearLongPressSafe();
      longPressTargetRef.current = {
        kind,
        id,
        x: event.clientX,
        y: event.clientY,
      };
      longPressRef.current = window.setTimeout(() => {
        const target = longPressTargetRef.current;

        if (!target) return;

        setContextMenu({
          x: target.x,
          y: target.y,
          kind: target.kind,
          id: target.id,
        });
        longPressRef.current = null;
      }, LONG_PRESS_MS);
    },
    [clearLongPressSafe],
  );
  const openContextMenu = useCallback(
    (event: MouseEvent, kind: SelectionKind, id: string) => {
      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu({
        x: event.clientX,
        y: event.clientY,
        kind,
        id,
      });
    },
    [clearLongPressSafe],
  );
  const updateLiveDrag = useCallback(
    (next: LiveDrag, nextGuides: Guide[] = []) => {
      liveDragRef.current = next;
      pendingLiveDragRef.current = next;
      pendingGuidesRef.current = nextGuides;

      if (liveDragFrameRef.current !== null) return;

      liveDragFrameRef.current = requestAnimationFrame(() => {
        liveDragFrameRef.current = null;
        setLiveDrag(pendingLiveDragRef.current);
        setGuides(pendingGuidesRef.current);
      });
    },
    [],
  );
  const constrainPosition = useCallback(
    (
      x: number,
      y: number,
      width: number,
      height: number,
      rotation: number,
      margin: number,
    ) => {
      const bounds = getRotatedBounds(0, 0, width, height, rotation);
      const minX = margin - bounds.x;
      const minY = margin - bounds.y;
      const maxX = room.width - margin - bounds.width - bounds.x;
      const maxY = room.height - margin - bounds.height - bounds.y;

      return {
        x: clamp(x, minX, Math.max(minX, maxX)),
        y: clamp(y, minY, Math.max(minY, maxY)),
      };
    },
    [room.width, room.height],
  );
  const getSnap = useCallback(
    (x: number, y: number, width: number, height: number, rotation: number) => {
      const bounds = getRotatedBounds(x, y, width, height, rotation);
      const xSources = [
        bounds.x,
        bounds.x + bounds.width / 2,
        bounds.x + bounds.width,
      ];
      const ySources = [
        bounds.y,
        bounds.y + bounds.height / 2,
        bounds.y + bounds.height,
      ];
      let bestDx = 0;
      let bestDy = 0;
      let bestXDistance = SNAP_DISTANCE;
      let bestYDistance = SNAP_DISTANCE;
      for (const source of xSources)
        for (const target of snapTargets.xTargets) {
          const distance = Math.abs(target - source);
          if (distance < bestXDistance) {
            bestXDistance = distance;
            bestDx = target - source;
          }
        }
      for (const source of ySources)
        for (const target of snapTargets.yTargets) {
          const distance = Math.abs(target - source);
          if (distance < bestYDistance) {
            bestYDistance = distance;
            bestDy = target - source;
          }
        }
      return {
        x: x + bestDx,
        y: y + bestDy,
        dx: bestDx,
        dy: bestDy,
        guides: [
          ...(bestDx !== 0
            ? [
                {
                  axis: "x" as const,
                  position: bounds.x + bestDx,
                },
              ]
            : []),
          ...(bestDy !== 0
            ? [
                {
                  axis: "y" as const,
                  position: bounds.y + bestDy,
                },
              ]
            : []),
        ],
      };
    },
    [snapTargets],
  );
  const updateAutoPan = useCallback(
    (event: PointerEvent, rect: DOMRect) => {
      const currentPan = panRef.current;
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;

      let deltaX = 0;
      let deltaY = 0;

      if (localX < AUTO_PAN_EDGE)
        deltaX = AUTO_PAN_MAX_SPEED * (1 - Math.max(0, localX) / AUTO_PAN_EDGE);
      else if (localX > rect.width - AUTO_PAN_EDGE)
        deltaX =
          -AUTO_PAN_MAX_SPEED *
          (1 - Math.max(0, rect.width - localX) / AUTO_PAN_EDGE);

      if (localY < AUTO_PAN_EDGE)
        deltaY = AUTO_PAN_MAX_SPEED * (1 - Math.max(0, localY) / AUTO_PAN_EDGE);
      else if (localY > rect.height - AUTO_PAN_EDGE)
        deltaY =
          -AUTO_PAN_MAX_SPEED *
          (1 - Math.max(0, rect.height - localY) / AUTO_PAN_EDGE);

      if (deltaX === 0 && deltaY === 0) return currentPan;

      updatePan({
        x: currentPan.x + deltaX,
        y: currentPan.y + deltaY,
      });
      return panRef.current;
    },
    [updatePan],
  );
  const startDragging = useCallback(
    (
      kind: SelectionKind,
      id: string,
      event: PointerEvent,
      tableIdsOverride?: string[],
    ) => {
      const canDrag = toolMode === "select" || toolMode === "combine";
      if (!canDrag) return;

      if (
        event.button !== 0 ||
        activePointersRef.current.size >= 2 ||
        pinchRef.current
      )
        return;

      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);

      const currentPan = panRef.current;
      const currentRoom = roomRef.current;

      if (kind === "table") {
        const table = tableMap.get(id);
        if (!table) return;

        const ids = tableIdsOverride?.length
          ? tableIdsOverride
          : selectedTableIds.includes(id)
            ? [...selectedTableIds]
            : [id];
        const idSet = new Set(ids);
        const tables = currentRoom.tables
          .filter((item) => idSet.has(item.id))
          .map((item) => ({
            id: item.id,
            x: item.x,
            y: item.y,
          }));
        dragRef.current = {
          kind: "table",
          id,
          startPointerX: event.clientX,
          startPointerY: event.clientY,
          startPanX: currentPan.x,
          startPanY: currentPan.y,
          startZoom: zoomRef.current,
          tables,
        };
        startLongPress(kind, id, event);

        return;
      }

      if (kind === "wall") {
        const wall = wallMap.get(id);
        if (!wall) return;
        dragRef.current = {
          kind: "wall",
          id,
          startPointerX: event.clientX,
          startPointerY: event.clientY,
          startPanX: currentPan.x,
          startPanY: currentPan.y,
          startZoom: zoomRef.current,
          startX: wall.x,
          startY: wall.y,
        };
        startLongPress(kind, id, event);
        return;
      }
      const text = textMap.get(id);
      if (!text) return;
      dragRef.current = {
        kind: "text",
        id,
        startPointerX: event.clientX,
        startPointerY: event.clientY,
        startPanX: currentPan.x,
        startPanY: currentPan.y,
        startZoom: zoomRef.current,
        startX: text.x,
        startY: text.y,
      };
      startLongPress(kind, id, event);
    },
    [
      clearLongPressSafe,
      selectedTableIds,
      startLongPress,
      tableMap,
      textMap,
      toolMode,
      wallMap,
    ],
  );
  const startResize = useCallback(
    (
      kind: SelectionKind,
      id: string,
      handle: ResizeHandle,
      event: PointerEvent,
    ) => {
      const canResize = toolMode === "resize" || toolMode === "combine";
      if (!canResize) return;

      if (activePointersRef.current.size >= 2 || pinchRef.current) return;

      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      dragRef.current = null;
      resizeRef.current = null;
      setContextMenu(null);

      if (kind === "table") {
        const table = tableMap.get(id);
        if (!table) return;

        resizeRef.current = {
          kind: "table",
          id,
          handle,
          startPointerX: event.clientX,
          startPointerY: event.clientY,
          startX: table.x,
          startY: table.y,
          startWidth: table.width,
          startHeight: table.height,
          rotation: table.rotation,
        };
        return;
      }

      if (kind === "wall") {
        const wall = wallMap.get(id);
        if (!wall) return;

        resizeRef.current = {
          kind: "wall",
          id,
          handle,
          startPointerX: event.clientX,
          startPointerY: event.clientY,
          startX: wall.x,
          startY: wall.y,
          startWidth: wall.width,
          startHeight: wall.height,
          rotation: wall.rotation,
        };
        return;
      }

      const text = textMap.get(id);
      if (!text) return;

      resizeRef.current = {
        kind: "text",
        id,
        handle,
        startPointerX: event.clientX,
        startPointerY: event.clientY,
        startX: text.x,
        startY: text.y,
        startWidth: Math.max(MIN_TEXT_WIDTH, text.width),
        startHeight: Math.max(MIN_TEXT_HEIGHT, text.height),
        rotation: text.rotation ?? 0,
      };
    },
    [clearLongPressSafe, tableMap, textMap, toolMode, wallMap],
  );
  const getPinchInfo = useCallback(() => {
    const pointers = Array.from(activePointersRef.current.values());
    if (pointers.length < 2) return null;

    const first = pointers[0];
    const second = pointers[1];
    if (!first || !second) return null;

    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return null;

    const firstX = first.clientX - rect.left;
    const firstY = first.clientY - rect.top;
    const secondX = second.clientX - rect.left;
    const secondY = second.clientY - rect.top;
    const dx = secondX - firstX;
    const dy = secondY - firstY;
    const distance = Math.hypot(dx, dy);

    if (distance <= 0) return null;

    return {
      distance,
      centerX: (firstX + secondX) / 2,
      centerY: (firstY + secondY) / 2,
    };
  }, []);
  const beginPinch = useCallback(() => {
    const info = getPinchInfo();
    const currentZoom = zoomRef.current;

    if (!info || currentZoom <= 0) return;

    const currentPan = panRef.current;
    pinchRef.current = {
      startDistance: info.distance,
      startZoom: currentZoom,
      worldX: (info.centerX - currentPan.x) / currentZoom,
      worldY: (info.centerY - currentPan.y) / currentZoom,
    };
    dragRef.current = null;
    resizeRef.current = null;
    panningRef.current = null;
    setIsPanning(false);
    clearLongPressSafe();
  }, [clearLongPressSafe, getPinchInfo]);
  const handlePointerMove = useCallback(
    (event: PointerEvent) => {
      if (!activePointersRef.current.has(event.pointerId)) return;

      activePointersRef.current.set(event.pointerId, event);

      if (activePointersRef.current.size >= 2) {
        event.preventDefault();
        dragRef.current = null;
        resizeRef.current = null;
        panningRef.current = null;
        setIsPanning(false);
        clearLongPressSafe();

        const info = getPinchInfo();
        if (!info) return;

        if (!pinchRef.current) {
          beginPinch();
          return;
        }

        const pinch = pinchRef.current;
        if (pinch.startDistance <= 0 || pinch.startZoom <= 0) return;

        const scale = info.distance / pinch.startDistance;
        const nextZoom = clamp(pinch.startZoom * scale, MIN_ZOOM, MAX_ZOOM);

        updatePan(
          {
            x: info.centerX - pinch.worldX * nextZoom,
            y: info.centerY - pinch.worldY * nextZoom,
          },
          nextZoom,
        );
        return;
      }

      const rect = getViewportRect();

      if (!rect) return;

      if (panningRef.current) {
        const state = panningRef.current;
        if (event.pointerId !== state.pointerId) return;
        updatePan({
          x: state.startPanX + event.clientX - state.startX,
          y: state.startPanY + event.clientY - state.startY,
        });
        return;
      }

      const resize = resizeRef.current;
      if (resize) {
        const pointerDistance = Math.hypot(
          event.clientX - resize.startPointerX,
          event.clientY - resize.startPointerY,
        );
        if (pointerDistance <= DRAG_THRESHOLD) return;

        const currentRoom = roomRef.current;
        const currentZoom = zoomRef.current;
        const pointerDx = (event.clientX - resize.startPointerX) / currentZoom;
        const pointerDy = (event.clientY - resize.startPointerY) / currentZoom;
        const signs = getHandleSigns(resize.handle);
        const localDelta = rotatePointToLocal(
          pointerDx,
          pointerDy,
          resize.rotation,
        );

        if (resize.kind === "wall") {
          const wall = wallMap.get(resize.id);
          if (!wall) return;
          let desiredWidth = resize.startWidth;
          let desiredHeight = resize.startHeight;
          if (wall.kind === "door") {
            const horizontalDelta = localDelta.x * signs.x;
            const verticalDelta = localDelta.y * signs.y;
            const sizeDelta =
              Math.abs(horizontalDelta) >= Math.abs(verticalDelta)
                ? horizontalDelta
                : verticalDelta;
            const desiredSize = Math.max(
              MIN_DOOR_SIZE,
              resize.startWidth + sizeDelta,
            );
            const maxSize = Math.max(
              MIN_DOOR_SIZE,
              Math.min(
                currentRoom.width - ROOM_EDGE_MARGIN * 2,
                currentRoom.height - ROOM_EDGE_MARGIN * 2,
              ),
            );
            desiredWidth = Math.min(desiredSize, maxSize);
            desiredHeight = Math.min(desiredSize, maxSize);
          } else {
            if (signs.x !== 0)
              desiredWidth = resize.startWidth + localDelta.x * signs.x;

            if (signs.y !== 0)
              desiredHeight = resize.startHeight + localDelta.y * signs.y;

            desiredWidth = Math.max(MIN_WALL_WIDTH, desiredWidth);
            desiredHeight = Math.max(MIN_WALL_HEIGHT, desiredHeight);
          }
          const minSize = wall.kind === "door" ? MIN_DOOR_SIZE : MIN_WALL_WIDTH;
          const fitted = fitResizeToRoom({
            startX: resize.startX,
            startY: resize.startY,
            startWidth: resize.startWidth,
            startHeight: resize.startHeight,
            desiredWidth,
            desiredHeight,
            handle: resize.handle,
            rotation: resize.rotation,
            roomWidth: currentRoom.width,
            roomHeight: currentRoom.height,
            margin: ROOM_EDGE_MARGIN,
            minWidth: minSize,
            minHeight: wall.kind === "door" ? MIN_DOOR_SIZE : MIN_WALL_HEIGHT,
          });

          onResizeWall(
            resize.id,
            fitted.width,
            fitted.height,
            fitted.x,
            fitted.y,
          );

          return;
        }
        if (resize.kind === "text") {
          const text = textMap.get(resize.id);
          if (!text) return;

          let desiredWidth = resize.startWidth;
          let desiredHeight = resize.startHeight;

          if (signs.x !== 0)
            desiredWidth = resize.startWidth + localDelta.x * signs.x;

          if (signs.y !== 0)
            desiredHeight = resize.startHeight + localDelta.y * signs.y;

          const fitted = fitResizeToRoom({
            startX: resize.startX,
            startY: resize.startY,
            startWidth: resize.startWidth,
            startHeight: resize.startHeight,
            desiredWidth: Math.max(MIN_TEXT_WIDTH, desiredWidth),
            desiredHeight: Math.max(MIN_TEXT_HEIGHT, desiredHeight),
            handle: resize.handle,
            rotation: resize.rotation,
            roomWidth: currentRoom.width,
            roomHeight: currentRoom.height,
            margin: TEXT_EDGE_MARGIN,
            minWidth: MIN_TEXT_WIDTH,
            minHeight: MIN_TEXT_HEIGHT,
          });
          onTextChange(resize.id, {
            width: fitted.width,
            height: fitted.height,
            x: fitted.x,
            y: fitted.y,
          });

          return;
        }

        const table = tableMap.get(resize.id);
        if (!table) return;

        if (table.kind === "round") {
          const horizontalDelta = localDelta.x * signs.x;
          const verticalDelta = localDelta.y * signs.y;
          const sizeDelta =
            Math.abs(horizontalDelta) >= Math.abs(verticalDelta)
              ? horizontalDelta
              : verticalDelta;
          const desiredSize = Math.max(
            MIN_TABLE_SIZE,
            resize.startWidth + sizeDelta,
          );
          const fitted = fitResizeToRoom({
            startX: resize.startX,
            startY: resize.startY,
            startWidth: resize.startWidth,
            startHeight: resize.startHeight,
            desiredWidth: desiredSize,
            desiredHeight: desiredSize,
            handle: resize.handle,
            rotation: resize.rotation,
            roomWidth: currentRoom.width,
            roomHeight: currentRoom.height,
            margin: 0,
            minWidth: MIN_TABLE_SIZE,
            minHeight: MIN_TABLE_SIZE,
          });
          const size = Math.min(fitted.width, fitted.height);
          const finalGeometry = fitResizeToRoom({
            startX: resize.startX,
            startY: resize.startY,
            startWidth: resize.startWidth,
            startHeight: resize.startHeight,
            desiredWidth: size,
            desiredHeight: size,
            handle: resize.handle,
            rotation: resize.rotation,
            roomWidth: currentRoom.width,
            roomHeight: currentRoom.height,
            margin: 0,
            minWidth: MIN_TABLE_SIZE,
            minHeight: MIN_TABLE_SIZE,
          });

          onResizeTable(
            resize.id,
            finalGeometry.width,
            finalGeometry.height,
            finalGeometry.x,
            finalGeometry.y,
          );

          return;
        }
        let desiredWidth = resize.startWidth;
        let desiredHeight = resize.startHeight;
        if (signs.x !== 0)
          desiredWidth = resize.startWidth + localDelta.x * signs.x;

        if (signs.y !== 0)
          desiredHeight = resize.startHeight + localDelta.y * signs.y;

        const fitted = fitResizeToRoom({
          startX: resize.startX,
          startY: resize.startY,
          startWidth: resize.startWidth,
          startHeight: resize.startHeight,
          desiredWidth: Math.max(MIN_TABLE_SIZE, desiredWidth),
          desiredHeight: Math.max(MIN_TABLE_SIZE, desiredHeight),
          handle: resize.handle,
          rotation: resize.rotation,
          roomWidth: currentRoom.width,
          roomHeight: currentRoom.height,
          margin: 0,
          minWidth: MIN_TABLE_SIZE,
          minHeight: MIN_TABLE_SIZE,
        });
        onResizeTable(
          resize.id,
          fitted.width,
          fitted.height,
          fitted.x,
          fitted.y,
        );
        return;
      }

      const drag = dragRef.current;
      if (!drag) return;

      const canContinueDrag = toolMode === "select" || toolMode === "combine";
      if (!canContinueDrag) return;

      const pointerDistance = Math.hypot(
        event.clientX - drag.startPointerX,
        event.clientY - drag.startPointerY,
      );

      if (pointerDistance <= DRAG_THRESHOLD) return;

      const currentPan = updateAutoPan(event, rect);
      const dx =
        (event.clientX - drag.startPointerX - (currentPan.x - drag.startPanX)) /
        drag.startZoom;
      const dy =
        (event.clientY - drag.startPointerY - (currentPan.y - drag.startPanY)) /
        drag.startZoom;
      clearLongPressSafe();

      if (drag.kind === "table") {
        const primaryStart = drag.tables.find((item) => item.id === drag.id);
        const primaryTable = tableMap.get(drag.id);

        if (!primaryStart || !primaryTable) return;

        const primaryPosition = constrainPosition(
          primaryStart.x + dx,
          primaryStart.y + dy,
          primaryTable.width,
          primaryTable.height,
          primaryTable.rotation,
          0,
        );
        const snap = getSnap(
          primaryPosition.x,
          primaryPosition.y,
          primaryTable.width,
          primaryTable.height,
          primaryTable.rotation,
        );
        const snapDx =
          Math.abs(snap.x - primaryPosition.x) <= SNAP_THRESHOLD
            ? snap.x - primaryPosition.x
            : 0;
        const snapDy =
          Math.abs(snap.y - primaryPosition.y) <= SNAP_THRESHOLD
            ? snap.y - primaryPosition.y
            : 0;
        const positions = drag.tables.map((start) => {
          const table = tableMap.get(start.id);
          if (!table)
            return {
              id: start.id,
              x: start.x,
              y: start.y,
            };

          const target = constrainPosition(
            start.x + dx + snapDx,
            start.y + dy + snapDy,
            table.width,
            table.height,
            table.rotation,
            0,
          );

          return {
            id: table.id,
            x: target.x,
            y: target.y,
          };
        });

        updateLiveDrag(
          { kind: "table", positions },
          snapDx !== 0 || snapDy !== 0 ? snap.guides : [],
        );

        return;
      }
      if (drag.kind === "wall") {
        const wall = wallMap.get(drag.id);
        if (!wall) return;

        const constrained = constrainPosition(
          drag.startX + dx,
          drag.startY + dy,
          wall.width,
          wall.height,
          wall.rotation,
          ROOM_EDGE_MARGIN,
        );
        const snap = getSnap(
          constrained.x,
          constrained.y,
          wall.width,
          wall.height,
          wall.rotation,
        );
        const snapDx =
          Math.abs(snap.x - constrained.x) <= SNAP_THRESHOLD
            ? snap.x - constrained.x
            : 0;
        const snapDy =
          Math.abs(snap.y - constrained.y) <= SNAP_THRESHOLD
            ? snap.y - constrained.y
            : 0;
        const finalPosition = constrainPosition(
          constrained.x + snapDx,
          constrained.y + snapDy,
          wall.width,
          wall.height,
          wall.rotation,
          ROOM_EDGE_MARGIN,
        );

        updateLiveDrag(
          {
            kind: "wall",
            id: wall.id,
            x: finalPosition.x,
            y: finalPosition.y,
          },
          snapDx !== 0 || snapDy !== 0 ? snap.guides : [],
        );

        return;
      }

      const text = textMap.get(drag.id);
      if (!text) return;

      const textWidth = Math.max(MIN_TEXT_WIDTH, text.width);
      const textHeight = Math.max(MIN_TEXT_HEIGHT, text.height);
      const textRotation = text.rotation ?? 0;
      const constrained = constrainPosition(
        drag.startX + dx,
        drag.startY + dy,
        textWidth,
        textHeight,
        textRotation,
        TEXT_EDGE_MARGIN,
      );
      const snap = getSnap(
        constrained.x,
        constrained.y,
        textWidth,
        textHeight,
        textRotation,
      );
      const snapDx =
        Math.abs(snap.x - constrained.x) <= SNAP_THRESHOLD
          ? snap.x - constrained.x
          : 0;
      const snapDy =
        Math.abs(snap.y - constrained.y) <= SNAP_THRESHOLD
          ? snap.y - constrained.y
          : 0;
      const finalPosition = constrainPosition(
        constrained.x + snapDx,
        constrained.y + snapDy,
        textWidth,
        textHeight,
        textRotation,
        TEXT_EDGE_MARGIN,
      );

      updateLiveDrag(
        {
          kind: "text",
          id: text.id,
          x: finalPosition.x,
          y: finalPosition.y,
        },
        snapDx !== 0 || snapDy !== 0 ? snap.guides : [],
      );
    },
    [
      beginPinch,
      clearLongPressSafe,
      getPinchInfo,
      getSnap,
      getViewportRect,
      onResizeTable,
      onResizeWall,
      onTextChange,
      tableMap,
      textMap,
      toolMode,
      updateAutoPan,
      updatePan,
      updateLiveDrag,
      wallMap,
    ],
  );
  const handlePointerUp = useCallback(
    (event: PointerEvent) => {
      activePointersRef.current.delete(event.pointerId);

      if (activePointersRef.current.size < 2) pinchRef.current = null;

      if (panningRef.current?.pointerId === event.pointerId) {
        panningRef.current = null;
        setIsPanning(false);
      }
      const live = liveDragRef.current;
      const drag = dragRef.current;

      if (live && drag)
        if (live.kind === "table" && drag.kind === "table")
          onMoveTables(live.positions);
        else if (live.kind === "wall" && drag.kind === "wall")
          onMoveWall(drag.id, live.x, live.y);
        else if (live.kind === "text" && drag.kind === "text")
          onMoveText(drag.id, live.x, live.y);

      dragRef.current = null;
      resizeRef.current = null;
      liveDragRef.current = null;
      pendingLiveDragRef.current = null;

      if (liveDragFrameRef.current !== null) {
        cancelAnimationFrame(liveDragFrameRef.current);
        liveDragFrameRef.current = null;
      }

      setLiveDrag(null);
      setGuides([]);
      clearLongPressSafe();
    },
    [clearLongPressSafe, onMoveTables, onMoveText, onMoveWall],
  );
  useEffect(() => {
    const handleDown = (event: PointerEvent) => {
      const viewport = viewportRef.current;
      const target = event.target;

      if (!viewport || !(target instanceof Node) || !viewport.contains(target))
        return;

      activePointersRef.current.set(event.pointerId, event);
      if (activePointersRef.current.size === 2) beginPinch();
    };
    const handleMove = (event: PointerEvent) => {
      if (!activePointersRef.current.has(event.pointerId)) return;

      if (activePointersRef.current.size >= 2) event.preventDefault();

      handlePointerMove(event);
    };
    const handleUp = (event: PointerEvent) => {
      if (!activePointersRef.current.has(event.pointerId)) return;

      handlePointerUp(event);
    };
    window.addEventListener("pointerdown", handleDown, true);
    window.addEventListener("pointermove", handleMove, { passive: false });
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointerdown", handleDown, true);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [beginPinch, handlePointerMove, handlePointerUp]);
  useEffect(() => {
    return () => {
      clearLongPressSafe();
      activePointersRef.current.clear();
      pinchRef.current = null;

      if (liveDragFrameRef.current !== null)
        cancelAnimationFrame(liveDragFrameRef.current);
    };
  }, [clearLongPressSafe]);
  const startPanning = useCallback(
    (event: PointerEvent) => {
      if (
        event.button !== 0 ||
        activePointersRef.current.size !== 1 ||
        pinchRef.current
      )
        return;

      event.preventDefault();
      event.stopPropagation();
      dragRef.current = null;
      resizeRef.current = null;
      clearLongPressSafe();
      setContextMenu(null);
      panningRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
      };
      setIsPanning(true);
      onClearSelection();
    },
    [clearLongPressSafe, onClearSelection],
  );
  const handleCanvasPointerDown = useCallback(
    (event: PointerEvent) => {
      setContextMenu(null);
      const target = event.target as HTMLElement | null;
      const currentTarget = event.currentTarget as HTMLElement;
      const isCanvas =
        target === currentTarget || target?.dataset.roomSurface === "true";

      if (!isCanvas) return;

      startPanning(event);
    },
    [startPanning],
  );
  const handleWheel = useCallback(
    (event: WheelEvent) => {
      event.preventDefault();

      const rect = getViewportRect();
      if (!rect) return;

      const currentPan = panRef.current;
      const currentZoom = zoomRef.current;
      const mouseX = event.clientX - rect.left;
      const mouseY = event.clientY - rect.top;
      const worldX = (mouseX - currentPan.x) / currentZoom;
      const worldY = (mouseY - currentPan.y) / currentZoom;
      const factor = event.deltaY > 0 ? 0.9 : 1.1;
      const nextZoom = clamp(currentZoom * factor, MIN_ZOOM, MAX_ZOOM);

      updatePan(
        {
          x: mouseX - worldX * nextZoom,
          y: mouseY - worldY * nextZoom,
        },
        nextZoom,
      );
    },
    [getViewportRect, updatePan],
  );
  useEffect(() => {
    if (!focusTableId || focusTableId === lastFocusedTableRef.current) return;

    const table = tableMap.get(focusTableId);
    const rect = getViewportRect();
    if (!table || !rect) return;

    const bounds = getTableBounds(table);
    const currentZoom = zoomRef.current;
    lastFocusedTableRef.current = focusTableId;

    updatePan({
      x: rect.width / 2 - (bounds.x + bounds.width / 2) * currentZoom,
      y: rect.height / 2 - (bounds.y + bounds.height / 2) * currentZoom,
    });
  }, [focusTableId, getViewportRect, tableMap, updatePan]);
  useEffect(() => {
    if (!focusTableId) lastFocusedTableRef.current = null;
  }, [focusTableId]);
  const beginTableInteraction = useCallback(
    (table: Table, event: PointerEvent) => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);

      let dragTableIds: string[];

      const multi = event.shiftKey;
      if (!multi) dragTableIds = [table.id];
      else if (selectedTableIds.includes(table.id))
        dragTableIds = [...selectedTableIds];
      else dragTableIds = [...selectedTableIds, table.id];

      onSelect(table.id, multi);
      startDragging("table", table.id, event, dragTableIds);
    },
    [clearLongPressSafe, onSelect, selectedTableIds, startDragging, toolMode],
  );
  const handleWallPointerDown = useCallback(
    (wallId: string, event: PointerEvent) => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);
      onSelectWall(wallId);

      if (toolMode === "select" || toolMode === "combine")
        startDragging("wall", wallId, event);
    },
    [clearLongPressSafe, onSelectWall, startDragging, toolMode],
  );
  const handleTextPointerDown = useCallback(
    (textId: string, event: PointerEvent) => {
      if (event.button !== 0) return;

      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);
      onSelectText(textId);

      if (toolMode === "select" || toolMode === "combine")
        startDragging("text", textId, event);
    },
    [clearLongPressSafe, onSelectText, startDragging, toolMode],
  );
  const handleCopy = useCallback(
    (kind: SelectionKind, id: string) => {
      onCopy(kind, id);
      setContextMenu(null);
    },
    [onCopy],
  );
  const handleTableDoubleClick = useCallback(
    (event: MouseEvent, tableId: string) => {
      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);
      onSelect(tableId, false);
      onOpenProperties("table", tableId);
    },
    [clearLongPressSafe, onOpenProperties, onSelect],
  );
  const handleWallDoubleClick = useCallback(
    (event: MouseEvent, wallId: string) => {
      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);
      onSelectWall(wallId);
      onOpenProperties("wall", wallId);
    },
    [clearLongPressSafe, onOpenProperties, onSelectWall],
  );
  const handleTextDoubleClick = useCallback(
    (event: MouseEvent, textId: string) => {
      event.preventDefault();
      event.stopPropagation();
      clearLongPressSafe();
      setContextMenu(null);
      onSelectText(textId);
      onOpenProperties("text", textId);
    },
    [clearLongPressSafe, onOpenProperties, onSelectText],
  );
  const closeContextMenu = useCallback(() => setContextMenu(null), []);
  return {
    viewportRef,
    contextMenuRef,
    room,
    zoom,
    externalPan,
    isPanning,
    contextMenu,
    contextItem,
    guides,
    liveDrag,
    selectedTableSet,
    handleCanvasPointerDown,
    handleWheel,
    openContextMenu,
    closeContextMenu,
    handleWallDoubleClick,
    handleWallPointerDown,
    startResize,
    handleTableDoubleClick,
    beginTableInteraction,
    handleTextDoubleClick,
    handleTextPointerDown,
    onSeatClick,
    onSelectWall,
    onSelectText,
    startPanning,
    onRotate,
    handleCopy,
    onDelete,
  };
}
