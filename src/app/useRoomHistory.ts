import { useCallback, useMemo, useRef, useState } from "preact/hooks";

import type { PanPosition, Room } from "../types";
import { HISTORY_GROUP_DELAY, ZOOM_REFERENCE } from "./constants";
import { clampZoom, cloneRoom } from "./helpers";

interface UseRoomHistoryOptions {
  setRoom: (
    value: Room | null | ((current: Room | null) => Room | null),
  ) => void;
  updatePanState: (pan: PanPosition) => void;
  setZoom: (zoom: number) => void;
  resetEditorState: () => void;
}

export function useRoomHistory({
  setRoom,
  updatePanState,
  setZoom,
  resetEditorState,
}: UseRoomHistoryOptions) {
  const undoStackRef = useRef<Room[]>([]);
  const redoStackRef = useRef<Room[]>([]);
  const historyTimerRef = useRef<number | null>(null);

  const [historyVersion, setHistoryVersion] = useState(0);

  const updateRoom = useCallback(
    (
      updater: (current: Room) => Room,
      options?: {
        history?: boolean;
      },
    ) => {
      const useHistory = options?.history !== false;

      setRoom((current) => {
        if (!current) return current;

        const next = updater(current);

        if (next === current) return current;

        if (useHistory) {
          const createHistory = historyTimerRef.current === null;

          if (createHistory) undoStackRef.current.push(cloneRoom(current));

          redoStackRef.current = [];

          if (historyTimerRef.current !== null)
            window.clearTimeout(historyTimerRef.current);

          historyTimerRef.current = window.setTimeout(() => {
            historyTimerRef.current = null;
          }, HISTORY_GROUP_DELAY);

          setHistoryVersion((value) => value + 1);
        }

        return next;
      });
    },
    [setRoom],
  );

  const restoreViewport = useCallback(
    (nextRoom: Room) => {
      const viewport = nextRoom.viewport;

      if (viewport) {
        updatePanState({
          x: viewport.x,
          y: viewport.y,
        });

        setZoom(clampZoom(viewport.zoom));

        return;
      }

      updatePanState({
        x: 0,
        y: 0,
      });

      setZoom(ZOOM_REFERENCE);
    },
    [setZoom, updatePanState],
  );

  const undo = useCallback(() => {
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);

      historyTimerRef.current = null;
    }

    const previous = undoStackRef.current.pop();

    if (!previous) return;

    setRoom((current) => {
      if (!current) return current;

      redoStackRef.current.push(cloneRoom(current));

      return previous;
    });

    resetEditorState();
    restoreViewport(previous);
    setHistoryVersion((value) => value + 1);
  }, [resetEditorState, restoreViewport, setRoom]);

  const redo = useCallback(() => {
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }

    const next = redoStackRef.current.pop();

    if (!next) return;

    setRoom((current) => {
      if (!current) return current;

      undoStackRef.current.push(cloneRoom(current));

      return next;
    });

    resetEditorState();
    restoreViewport(next);
    setHistoryVersion((value) => value + 1);
  }, [resetEditorState, restoreViewport, setRoom]);

  const clearHistory = useCallback(() => {
    undoStackRef.current = [];
    redoStackRef.current = [];

    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }

    setHistoryVersion((value) => value + 1);
  }, []);

  const canUndo = useMemo(
    () => undoStackRef.current.length > 0,
    [historyVersion],
  );

  const canRedo = useMemo(
    () => redoStackRef.current.length > 0,
    [historyVersion],
  );

  return {
    undoStackRef,
    redoStackRef,
    updateRoom,
    undo,
    redo,
    canUndo,
    canRedo,
    restoreViewport,
    clearHistory,
    historyVersion,
  };
}
