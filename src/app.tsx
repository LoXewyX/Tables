import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import { App as CapacitorApp } from "@capacitor/app";

import { MIN_ROOM_SIZE, ZOOM_REFERENCE } from "./app/constants";
import { clampZoom, createInitialRoom } from "./app/helpers";
import { useRoomHistory } from "./app/useRoomHistory";
import { useRoomPersistence } from "./app/useRoomPersistence";
import { useRoomNavigation } from "./app/useRoomNavigation";
import { useElementActions } from "./app/useElementActions";
import { useGuestActions } from "./app/useGuestActions";
import { useFileActions } from "./app/useFileActions";
import Navbar from "./components/Navbar";
import RoomEditor from "./components/RoomEditor";
import PropertiesPanel from "./components/PropertiesPanel";
import MobileSheet from "./components/MobileSheet";
import SeatEditor from "./components/SeatEditor";
import Toolbar from "./components/Toolbar";
import GuestsPanel from "./components/GuestsPanel";
import NewRoomDialog from "./components/NewRoomDialog";
import Toast from "./components/Toast";
import { loadAppSettings, saveAppSettings } from "./storage/config";
import type {
  Room,
  RoomIconName,
  SelectionKind,
  ToastState,
  ToolMode,
} from "./types";

export default function App() {
  const [room, setRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(ZOOM_REFERENCE);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([]);
  const [selectedWallId, setSelectedWallId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<{
    tableId: string;
    seatId: string;
  } | null>(null);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [guestsPanelOpen, setGuestsPanelOpen] = useState(false);
  const [toolbarCloseSignal, setToolbarCloseSignal] = useState(0);
  const [focusTableId, setFocusTableId] = useState<string | null>(null);
  const [guestSearch, setGuestSearch] = useState("");
  const [pendingRoom, setPendingRoom] = useState<{
    name: string;
    width: number;
    height: number;
    icon: RoomIconName;
  } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [toolMode, setToolMode] = useState<ToolMode>(
    () => loadAppSettings().defaultToolMode,
  );

  const updatePanState = useCallback(
    (nextPan: { x: number; y: number }) => setPan(nextPan),
    [],
  );
  const showToast = useCallback((data: ToastState) => {
    setToast(data);

    if (toastTimerRef.current !== null)
      window.clearTimeout(toastTimerRef.current);

    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  }, []);
  const navigation = useRoomNavigation({
    setSelectedTableIds,
    setSelectedWallId,
    setSelectedTextId,
    setSelectedSeat,
    setGuestsPanelOpen,
    setMobilePanelOpen,
  });
  const resetEditorState = useCallback(() => {
    setSelectedTableIds([]);
    setSelectedWallId(null);
    setSelectedTextId(null);
    setSelectedSeat(null);
    setMobilePanelOpen(false);
    setGuestsPanelOpen(false);
    setFocusTableId(null);
    setToolMode(loadAppSettings().defaultToolMode);

    navigation.resetPropertyNavigation();
  }, [navigation.resetPropertyNavigation]);

  useEffect(
    () =>
      saveAppSettings({
        defaultToolMode: toolMode,
      }),
    [toolMode],
  );

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null)
        window.clearTimeout(toastTimerRef.current);
    },
    [],
  );

  const {
    updateRoom,
    undo,
    redo,
    canUndo,
    canRedo,
    restoreViewport,
    clearHistory,
    undoStackRef,
  } = useRoomHistory({
    setRoom,
    updatePanState,
    setZoom,
    resetEditorState,
  });

  useRoomPersistence({
    room,
    setRoom,
    updatePanState,
    setZoom,
    resetHistory: clearHistory,
    resetNavigation: navigation.resetPropertyNavigation,
    showToast,
    setLoading,
  });

  const tableById = useMemo(() => {
    const map = new Map<string, Room["tables"][number]>();

    for (const table of room?.tables ?? []) map.set(table.id, table);

    return map;
  }, [room?.tables]);

  const wallById = useMemo(() => {
    const map = new Map<string, Room["walls"][number]>();

    for (const wall of room?.walls ?? []) map.set(wall.id, wall);

    return map;
  }, [room?.walls]);

  const textById = useMemo(() => {
    const map = new Map<string, Room["texts"][number]>();

    for (const text of room?.texts ?? []) map.set(text.id, text);

    return map;
  }, [room?.texts]);

  const updateViewport = useCallback(
    (nextPan: { x: number; y: number }, nextZoom: number) => {
      const safeZoom = clampZoom(nextZoom);

      updatePanState(nextPan);
      setZoom(safeZoom);
      setRoom((current) => {
        if (!current) return current;

        return {
          ...current,
          viewport: {
            x: nextPan.x,
            y: nextPan.y,
            zoom: safeZoom,
          },
        };
      });
    },
    [updatePanState],
  );

  const handleViewportChange = useCallback(
    (nextPan: { x: number; y: number }, nextZoom: number) => {
      if (
        !Number.isFinite(nextPan.x) ||
        !Number.isFinite(nextPan.y) ||
        !Number.isFinite(nextZoom)
      )
        return;

      updateViewport(nextPan, nextZoom);
    },
    [updateViewport],
  );

  const handleEditorZoomChange = useCallback(
    (nextZoom: number) => {
      if (!Number.isFinite(nextZoom)) return;

      handleViewportChange(pan, nextZoom);
    },
    [handleViewportChange, pan],
  );

  const selectTable = useCallback((tableId: string, multi = false) => {
    setSelectedWallId(null);
    setSelectedTextId(null);
    setSelectedSeat(null);
    setGuestsPanelOpen(false);
    setSelectedTableIds((current) => {
      if (!multi) return [tableId];

      return current.includes(tableId)
        ? current.filter((id) => id !== tableId)
        : [...current, tableId];
    });
  }, []);
  const selectWall = useCallback((wallId: string) => {
    setSelectedTableIds([]);
    setSelectedTextId(null);
    setSelectedSeat(null);
    setGuestsPanelOpen(false);
    setSelectedWallId(wallId);
  }, []);
  const selectText = useCallback((textId: string) => {
    setSelectedTableIds([]);
    setSelectedWallId(null);
    setSelectedSeat(null);
    setGuestsPanelOpen(false);
    setSelectedTextId(textId);
  }, []);
  const clearSelection = useCallback(() => {
    setSelectedTableIds([]);
    setSelectedWallId(null);
    setSelectedTextId(null);
    setSelectedSeat(null);
    setMobilePanelOpen(false);
    setGuestsPanelOpen(false);

    navigation.resetPropertyNavigation();
  }, [navigation.resetPropertyNavigation]);
  const handleSeatClick = useCallback(
    (tableId: string, seatId: string) => {
      navigation.navigationStackRef.current = [
        { type: "room" },
        { type: "table", tableId },
      ];
      navigation.currentNavigationRef.current = {
        type: "seat",
        tableId,
        seatId,
      };

      setSelectedTableIds([tableId]);
      setSelectedWallId(null);
      setSelectedTextId(null);
      setSelectedSeat({
        tableId,
        seatId,
      });
      setGuestsPanelOpen(false);
      setMobilePanelOpen(true);
    },
    [navigation],
  );

  const elementActions = useElementActions({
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
    resetPropertyNavigation: navigation.resetPropertyNavigation,
  });

  const guestActions = useGuestActions({
    room,
    updateRoom,
    openSeat: handleSeatClick,
    setFocusTableId,
    setGuestsPanelOpen,
  });

  const renameRoom = useCallback(
    (name: string) => updateRoom((current) => ({ ...current, name })),
    [updateRoom],
  );

  const changeRoomIcon = useCallback(
    (icon: RoomIconName) => updateRoom((current) => ({ ...current, icon })),
    [updateRoom],
  );

  const resizeRoom = useCallback(
    (width: number, height: number) =>
      updateRoom((current) => ({
        ...current,
        width: Math.max(MIN_ROOM_SIZE, Math.round(width)),
        height: Math.max(MIN_ROOM_SIZE, Math.round(height)),
      })),
    [updateRoom],
  );

  const openRoomPanel = useCallback(() => {
    navigation.resetPropertyNavigation();

    setSelectedTableIds([]);
    setSelectedWallId(null);
    setSelectedTextId(null);
    setSelectedSeat(null);
    setGuestsPanelOpen(false);
    setMobilePanelOpen(true);
  }, [navigation.resetPropertyNavigation]);

  const openProperties = useCallback(
    (kind: SelectionKind, id: string) => {
      navigation.resetPropertyNavigation();
      navigation.navigationStackRef.current = [{ type: "room" }];

      setSelectedTableIds([]);
      setSelectedWallId(null);
      setSelectedTextId(null);
      setSelectedSeat(null);

      switch (kind) {
        case "table":
          navigation.currentNavigationRef.current = {
            type: "table",
            tableId: id,
          };

          setSelectedTableIds([id]);

          break;

        case "wall":
          navigation.currentNavigationRef.current = {
            type: "wall",
            wallId: id,
          };

          setSelectedWallId(id);

          break;

        case "text":
          navigation.currentNavigationRef.current = {
            type: "text",
            textId: id,
          };

          setSelectedTextId(id);

          break;
      }

      setGuestsPanelOpen(false);
      setMobilePanelOpen(true);
    },
    [navigation],
  );

  const selectSeatFromOccupancy = useCallback(
    (tableId: string, seatId: string) => {
      navigation.navigateProperties({
        type: "seat",
        tableId,
        seatId,
      });

      setSelectedTableIds([tableId]);
      setSelectedSeat({ tableId, seatId });
      setMobilePanelOpen(true);
    },
    [navigation],
  );

  const selectTableFromProperties = useCallback(
    (tableId: string) => {
      navigation.navigateProperties({
        type: "table",
        tableId,
      });

      setSelectedTableIds([tableId]);
      setSelectedWallId(null);
      setSelectedTextId(null);
      setSelectedSeat(null);
      setMobilePanelOpen(true);
    },
    [navigation],
  );

  const createNewRoom = useCallback(
    (name: string, width: number, height: number, icon: RoomIconName) => {
      const trimmedName = name.trim();

      if (!trimmedName) {
        showToast({
          type: "error",
          message: "Nombre no válido",
          detail: "Introduce un nombre para la sala.",
        });

        return false;
      }

      if (!Number.isFinite(width) || !Number.isFinite(height)) {
        showToast({
          type: "error",
          message: "Tamaño no válido",
          detail: "Introduce una anchura y una altura válidas.",
        });

        return false;
      }

      const roundedWidth = Math.round(width);
      const roundedHeight = Math.round(height);

      if (roundedWidth < MIN_ROOM_SIZE || roundedHeight < MIN_ROOM_SIZE) {
        showToast({
          type: "error",
          message: "Sala demasiado pequeña",
          detail: `El tamaño mínimo es ${MIN_ROOM_SIZE} × ${MIN_ROOM_SIZE}.`,
        });

        return false;
      }

      setPendingRoom({
        name: trimmedName,
        width: roundedWidth,
        height: roundedHeight,
        icon,
      });

      return true;
    },
    [showToast],
  );

  const confirmCreateNewRoom = useCallback(() => {
    if (!pendingRoom) return;

    const name = pendingRoom.name.trim();
    const width = Math.round(Number(pendingRoom.width));
    const height = Math.round(Number(pendingRoom.height));

    if (!name) {
      showToast({
        type: "error",
        message: "Nombre no válido",
        detail: "Introduce un nombre para la sala.",
      });

      return;
    }

    if (!Number.isFinite(width) || !Number.isFinite(height)) {
      showToast({
        type: "error",
        message: "Tamaño no válido",
        detail: "Introduce una anchura y una altura válidas.",
      });

      return;
    }

    if (width < MIN_ROOM_SIZE || height < MIN_ROOM_SIZE) {
      showToast({
        type: "error",
        message: "Sala demasiado pequeña",
        detail: `El tamaño mínimo es ${MIN_ROOM_SIZE} × ${MIN_ROOM_SIZE}.`,
      });

      return;
    }

    const nextRoom: Room = {
      ...createInitialRoom(),
      name,
      icon: pendingRoom.icon,
      width,
      height,
      tables: [],
      walls: [],
      texts: [],
      guests: [],
      viewport: null,
    };

    updateRoom(() => nextRoom, { history: true });
    resetEditorState();

    navigation.resetPropertyNavigation();

    setGuestsPanelOpen(false);
    setMobilePanelOpen(false);
    updatePanState({ x: 0, y: 0 });
    setZoom(ZOOM_REFERENCE);
    setPendingRoom(null);
    showToast({
      type: "success",
      message: "Nueva sala creada",
      detail: `${name} · ${width} × ${height}`,
    });
  }, [
    navigation.resetPropertyNavigation,
    pendingRoom,
    resetEditorState,
    resetEditorState,
    showToast,
    updatePanState,
    updateRoom,
  ]);

  const fileActions = useFileActions({
    room,
    updateRoom,
    resetEditorState,
    restoreViewport,
    showToast,
  });

  const selectedSeatData = useMemo(() => {
    if (!selectedSeat) return null;

    const table = tableById.get(selectedSeat.tableId);

    if (!table) return null;

    const seat = table.seats.find((item) => item.id === selectedSeat.seatId);

    if (!seat) return null;

    return { table, seat };
  }, [selectedSeat, tableById]);

  const selectedTableForProperties =
    selectedTableIds.length === 1
      ? (tableById.get(selectedTableIds[0]) ?? null)
      : null;
  const selectedWallForProperties =
    selectedWallId !== null ? (wallById.get(selectedWallId) ?? null) : null;
  const selectedTextForProperties =
    selectedTextId !== null ? (textById.get(selectedTextId) ?? null) : null;
  const isSelected =
    selectedTableIds.some((id) => tableById.has(id)) ||
    (selectedWallId !== null && wallById.has(selectedWallId)) ||
    (selectedTextId !== null && textById.has(selectedTextId));

  const handleMobilePanelChange = useCallback(
    (open: boolean) => {
      setMobilePanelOpen(open);

      if (!open) {
        setSelectedTableIds([]);
        setSelectedWallId(null);
        setSelectedTextId(null);
        setSelectedSeat(null);

        navigation.resetPropertyNavigation();
      }
    },
    [navigation.resetPropertyNavigation],
  );

  const handleBack = useCallback(() => {
    if (pendingRoom) {
      setPendingRoom(null);

      return;
    }

    if (guestsPanelOpen) {
      setGuestsPanelOpen(false);

      return;
    }

    if (navigation.navigatePropertiesBack()) return;

    if (mobilePanelOpen) {
      setMobilePanelOpen(false);
      resetEditorState();

      return;
    }

    if (
      selectedSeat ||
      selectedTableIds.length > 0 ||
      selectedWallId !== null ||
      selectedTextId !== null
    ) {
      resetEditorState();

      return;
    }

    if (undoStackRef.current.length > 0) undo();
  }, [
    guestsPanelOpen,
    mobilePanelOpen,
    navigation.navigatePropertiesBack,
    pendingRoom,
    resetEditorState,
    selectedSeat,
    selectedTableIds.length,
    selectedTextId,
    selectedWallId,
    undo,
    undoStackRef,
  ]);

  useEffect(() => {
    let listener: { remove: () => Promise<void> } | null = null;

    const setup = async () => {
      listener = await CapacitorApp.addListener("backButton", handleBack);
    };

    void setup();

    return () => {
      void listener?.remove();
    };
  }, [handleBack]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && pendingRoom) {
        event.preventDefault();

        setPendingRoom(null);

        return;
      }

      const target = event.target as HTMLElement | null;

      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      )
        return;

      const modifier = event.ctrlKey || event.metaKey;

      if (!modifier) return;

      if (event.key.toLowerCase() === "z") {
        event.preventDefault();

        if (event.shiftKey) redo();
        else undo();

        return;
      }

      if (event.key.toLowerCase() === "y") {
        event.preventDefault();

        redo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [pendingRoom, redo, undo]);

  if (loading || !room) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100 text-sm text-slate-500">
        Cargando...
      </div>
    );
  }

  const navbarZoom = zoom / ZOOM_REFERENCE;
  const handleNavbarZoomChange = (visualZoom: number) => {
    if (!Number.isFinite(visualZoom)) return;

    handleEditorZoomChange(visualZoom * ZOOM_REFERENCE);
  };

  return (
    <div className="relative flex h-screen min-h-0 flex-col overflow-hidden bg-slate-100">
      <Navbar
        room={room}
        onGuestsClick={() => {
          setGuestsPanelOpen((open) => !open);
          setToolbarCloseSignal((value) => value + 1);
        }}
      />
      <input
        ref={importInputRef}
        type="file"
        accept=".msgpack,application/msgpack,application/octet-stream"
        className="hidden"
        onChange={fileActions.handleImportFile}
      />
      <GuestsPanel
        open={guestsPanelOpen}
        guests={room.guests}
        guestSearch={guestSearch}
        guestAssignments={guestActions.guestAssignments}
        onSearchChange={setGuestSearch}
        onSelectGuest={guestActions.selectGuest}
        onDeleteGuest={guestActions.deleteGuest}
        onClose={() => setGuestsPanelOpen(false)}
      />
      <div className="relative flex min-h-0 flex-1">
        <main className="relative min-h-0 min-w-0 flex-1">
          <RoomEditor
            room={room}
            zoom={zoom}
            pan={pan}
            toolMode={toolMode}
            onViewportChange={handleViewportChange}
            selectedTableIds={selectedTableIds}
            selectedWallId={selectedWallId}
            selectedTextId={selectedTextId}
            onSelect={selectTable}
            onSelectWall={selectWall}
            onSelectText={selectText}
            onClearSelection={clearSelection}
            onMoveTables={elementActions.moveTables}
            onResizeTable={elementActions.resizeTable}
            onMoveWall={elementActions.moveWall}
            onResizeWall={elementActions.resizeWall}
            onMoveText={elementActions.moveText}
            onTextChange={elementActions.updateText}
            onRotate={elementActions.rotateElement}
            onDelete={elementActions.deleteElement}
            onSeatClick={handleSeatClick}
            onCopy={elementActions.copyElement}
            onOpenProperties={openProperties}
            focusTableId={focusTableId}
          />
          <div className="pointer-events-none absolute inset-y-0 left-2 z-50 flex items-center lg:hidden">
            <div className="pointer-events-auto">
              <Toolbar
                zoom={navbarZoom}
                onZoomChange={handleNavbarZoomChange}
                toolMode={toolMode}
                onToolModeChange={setToolMode}
                onAdd={elementActions.addElement}
                onRotateSelected={elementActions.rotateSelected}
                onCopySelected={elementActions.copySelected}
                onNewRoom={createNewRoom}
                onImport={() => importInputRef.current?.click()}
                onDownload={() => void fileActions.downloadMap()}
                onShare={() => void fileActions.shareMap()}
                onOpenRoomPanel={openRoomPanel}
                canUndo={canUndo}
                canRedo={canRedo}
                onUndo={undo}
                onRedo={redo}
                isSelected={isSelected}
                closeSignal={toolbarCloseSignal}
              />
            </div>
          </div>
        </main>
        <aside className="hidden h-full w-80 shrink-0 border-l border-slate-200 bg-white lg:block">
          <div className="h-full overflow-y-auto overscroll-contain">
            <PropertiesPanel
              room={room}
              selectedTable={selectedTableForProperties}
              selectedWall={selectedWallForProperties}
              selectedText={selectedTextForProperties}
              onRoomNameChange={renameRoom}
              onRoomSizeChange={resizeRoom}
              onRoomIconChange={changeRoomIcon}
              onRotateTable={elementActions.rotateTable}
              onRotateWall={elementActions.rotateWall}
              onRotateText={elementActions.rotateText}
              onTableNameChange={elementActions.renameTable}
              onShapeChange={elementActions.changeTableShape}
              onSizeChange={elementActions.resizeTable}
              onWallSizeChange={elementActions.resizeWall}
              onWallColorChange={elementActions.changeWallColor}
              onWallDoorSideChange={elementActions.changeWallDoorSide}
              onAddSeat={elementActions.addSeat}
              onRemoveSeat={elementActions.removeSeat}
              onDeleteTable={elementActions.deleteTable}
              onDeleteTables={elementActions.deleteAllTables}
              onDeleteWall={elementActions.deleteWall}
              onSelectTable={selectTableFromProperties}
              onSelectSeat={selectSeatFromOccupancy}
              onTextChange={elementActions.updateText}
              onDeleteText={elementActions.deleteText}
              onDeleteEverything={elementActions.deleteEverything}
            />
          </div>
        </aside>
        <aside className="hidden w-18 shrink-0 items-center justify-center border-l border-slate-200 bg-white lg:flex">
          <Toolbar
            zoom={navbarZoom}
            onZoomChange={handleNavbarZoomChange}
            toolMode={toolMode}
            onToolModeChange={setToolMode}
            onAdd={elementActions.addElement}
            onRotateSelected={elementActions.rotateSelected}
            onCopySelected={elementActions.copySelected}
            onNewRoom={createNewRoom}
            onImport={() => importInputRef.current?.click()}
            onDownload={() => void fileActions.downloadMap()}
            onShare={() => void fileActions.shareMap()}
            onOpenRoomPanel={openRoomPanel}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={undo}
            onRedo={redo}
            isSelected={isSelected}
            closeSignal={toolbarCloseSignal}
          />
        </aside>
      </div>
      <MobileSheet
        open={mobilePanelOpen}
        onOpenChange={handleMobilePanelChange}
      >
        {selectedSeatData ? (
          <SeatEditor
            room={room}
            table={selectedSeatData.table}
            seat={selectedSeatData.seat}
            onAssignGuest={guestActions.assignGuest}
            onAddGuest={guestActions.addGuestAndAssign}
            onClearSeat={guestActions.clearSeat}
            onMoveGuest={guestActions.handleMoveGuest}
            onSwapSeats={guestActions.handleSwapSeats}
            onDescriptionChange={guestActions.changeSeatDescription}
          />
        ) : (
          <PropertiesPanel
            room={room}
            selectedTable={selectedTableForProperties}
            selectedWall={selectedWallForProperties}
            selectedText={selectedTextForProperties}
            onRoomNameChange={renameRoom}
            onRoomSizeChange={resizeRoom}
            onRoomIconChange={changeRoomIcon}
            onRotateTable={elementActions.rotateTable}
            onRotateWall={elementActions.rotateWall}
            onRotateText={elementActions.rotateText}
            onTableNameChange={elementActions.renameTable}
            onShapeChange={elementActions.changeTableShape}
            onSizeChange={elementActions.resizeTable}
            onWallSizeChange={elementActions.resizeWall}
            onWallColorChange={elementActions.changeWallColor}
            onWallDoorSideChange={elementActions.changeWallDoorSide}
            onAddSeat={elementActions.addSeat}
            onRemoveSeat={elementActions.removeSeat}
            onDeleteTable={elementActions.deleteTable}
            onDeleteTables={elementActions.deleteAllTables}
            onDeleteWall={elementActions.deleteWall}
            onSelectTable={selectTableFromProperties}
            onSelectSeat={selectSeatFromOccupancy}
            onTextChange={elementActions.updateText}
            onDeleteText={elementActions.deleteText}
            onDeleteEverything={elementActions.deleteEverything}
          />
        )}
      </MobileSheet>
      {pendingRoom && (
        <NewRoomDialog
          room={pendingRoom}
          minRoomSize={MIN_ROOM_SIZE}
          onChange={(patch) =>
            setPendingRoom((current) =>
              current ? { ...current, ...patch } : current,
            )
          }
          onCancel={() => setPendingRoom(null)}
          onConfirm={confirmCreateNewRoom}
        />
      )}
      <Toast toast={toast} />
    </div>
  );
}
