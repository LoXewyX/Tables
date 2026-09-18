import { useEffect } from "preact/hooks";

import { loadRoom, saveRoom } from "../storage/room";
import type { Room, ToastState } from "../types";
import { ZOOM_REFERENCE } from "./constants";
import { clampZoom, createInitialRoom } from "./helpers";

interface UseRoomPersistenceOptions {
  room: Room | null;
  setRoom: (
    value: Room | null | ((current: Room | null) => Room | null),
  ) => void;
  updatePanState: (value: { x: number; y: number }) => void;
  setZoom: (value: number) => void;
  resetHistory: () => void;
  resetNavigation: () => void;
  showToast: (data: ToastState) => void;
  setLoading: (value: boolean) => void;
}

export function useRoomPersistence({
  room,
  setRoom,
  updatePanState,
  setZoom,
  resetHistory,
  resetNavigation,
  showToast,
  setLoading,
}: UseRoomPersistenceOptions) {
  useEffect(() => {
    let cancelled = false;

    const initialize = async () => {
      try {
        const stored = await loadRoom();

        if (cancelled) return;

        const loadedRoom = stored ?? createInitialRoom();

        setRoom(loadedRoom);

        const savedViewport = loadedRoom.viewport;

        if (savedViewport) {
          updatePanState({
            x: savedViewport.x,
            y: savedViewport.y,
          });
          setZoom(clampZoom(savedViewport.zoom));
        } else {
          updatePanState({
            x: 0,
            y: 0,
          });
          setZoom(ZOOM_REFERENCE);
        }

        resetHistory();
        resetNavigation();
      } catch (error) {
        console.error("Error inicializando la sala:", error);

        if (!cancelled) {
          const initialRoom = createInitialRoom();

          setRoom(initialRoom);
          updatePanState({
            x: 0,
            y: 0,
          });
          setZoom(ZOOM_REFERENCE);

          const detail =
            error instanceof Error && error.message
              ? error.message
              : "No se pudieron cargar los datos guardados. Se ha creado una sala nueva.";

          showToast({
            type: "error",
            message: "No se pudo cargar la sala",
            detail,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, [
    resetHistory,
    resetNavigation,
    setRoom,
    setZoom,
    showToast,
    updatePanState,
  ]);

  useEffect(() => {
    if (!room) return;

    const timer = window.setTimeout(() => {
      void saveRoom(room);
    }, 150);

    return () => {
      window.clearTimeout(timer);
    };
  }, [room]);
}
