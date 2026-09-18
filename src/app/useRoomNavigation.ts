import { useCallback, useRef } from "preact/hooks";

import type { PropertyNavigation } from "../types";

interface UseRoomNavigationOptions {
  setSelectedTableIds: (ids: string[]) => void;
  setSelectedWallId: (id: string | null) => void;
  setSelectedTextId: (id: string | null) => void;
  setSelectedSeat: (
    value: {
      tableId: string;
      seatId: string;
    } | null,
  ) => void;
  setGuestsPanelOpen: (value: boolean) => void;
  setMobilePanelOpen: (value: boolean) => void;
}

export function useRoomNavigation({
  setSelectedTableIds,
  setSelectedWallId,
  setSelectedTextId,
  setSelectedSeat,
  setGuestsPanelOpen,
  setMobilePanelOpen,
}: UseRoomNavigationOptions) {
  const navigationStackRef = useRef<PropertyNavigation[]>([]);
  const currentNavigationRef = useRef<PropertyNavigation>({
    type: "room",
  });

  const resetPropertyNavigation = useCallback(() => {
    navigationStackRef.current = [];
    currentNavigationRef.current = {
      type: "room",
    };
  }, []);
  const navigateProperties = useCallback((next: PropertyNavigation) => {
    const current = currentNavigationRef.current;
    const isSameNavigation =
      current.type === next.type &&
      (current.type === "room" ||
        (current.type === "table" &&
          next.type === "table" &&
          current.tableId === next.tableId) ||
        (current.type === "seat" &&
          next.type === "seat" &&
          current.tableId === next.tableId &&
          current.seatId === next.seatId) ||
        (current.type === "wall" &&
          next.type === "wall" &&
          current.wallId === next.wallId) ||
        (current.type === "text" &&
          next.type === "text" &&
          current.textId === next.textId));

    if (isSameNavigation) return;

    navigationStackRef.current.push(current);
    currentNavigationRef.current = next;
  }, []);

  const navigatePropertiesBack = useCallback(() => {
    const previous = navigationStackRef.current.pop();

    if (!previous) return false;

    currentNavigationRef.current = previous;

    switch (previous.type) {
      case "room":
        setSelectedTableIds([]);
        setSelectedWallId(null);
        setSelectedTextId(null);
        setSelectedSeat(null);
        break;

      case "table":
        setSelectedTableIds([previous.tableId]);
        setSelectedWallId(null);
        setSelectedTextId(null);
        setSelectedSeat(null);
        break;

      case "seat":
        setSelectedTableIds([previous.tableId]);
        setSelectedWallId(null);
        setSelectedTextId(null);
        setSelectedSeat({
          tableId: previous.tableId,
          seatId: previous.seatId,
        });
        break;

      case "wall":
        setSelectedTableIds([]);
        setSelectedWallId(previous.wallId);
        setSelectedTextId(null);
        setSelectedSeat(null);
        break;

      case "text":
        setSelectedTableIds([]);
        setSelectedWallId(null);
        setSelectedTextId(previous.textId);
        setSelectedSeat(null);
        break;
    }

    setGuestsPanelOpen(false);
    setMobilePanelOpen(true);

    return true;
  }, [
    setSelectedSeat,
    setSelectedTableIds,
    setSelectedTextId,
    setSelectedWallId,
    setGuestsPanelOpen,
    setMobilePanelOpen,
  ]);

  return {
    navigationStackRef,
    currentNavigationRef,
    resetPropertyNavigation,
    navigateProperties,
    navigatePropertiesBack,
  };
}
