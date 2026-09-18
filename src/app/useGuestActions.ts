import { useCallback, useMemo } from "preact/hooks";

import type { Guest, Room, StateSetter } from "../types";
import { createId } from "./helpers";

interface UseGuestActionsOptions {
  room: Room | null;
  updateRoom: (
    updater: (current: Room) => Room,
    options?: {
      history?: boolean;
    },
  ) => void;
  openSeat: (tableId: string, seatId: string) => void;
  setFocusTableId: StateSetter<string | null>;
  setGuestsPanelOpen: StateSetter<boolean>;
}

export function useGuestActions({
  room,
  updateRoom,
  openSeat,
  setFocusTableId,
  setGuestsPanelOpen,
}: UseGuestActionsOptions) {
  const assignGuest = useCallback(
    (tableId: string, seatId: string, guestId: string | null) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) => ({
          ...table,
          seats: table.seats.map((seat) => {
            if (table.id === tableId && seat.id === seatId)
              return { ...seat, personId: guestId };

            if (guestId !== null && seat.personId === guestId)
              return { ...seat, personId: null };

            return seat;
          }),
        })),
      }));
    },
    [updateRoom],
  );

  const addGuestAndAssign = useCallback(
    (tableId: string, seatId: string, name: string) => {
      const trimmedName = name.trim();

      if (!trimmedName) return;

      const guest: Guest = { id: createId(), name: trimmedName };

      updateRoom((current) => ({
        ...current,
        guests: [...current.guests, guest],
        tables: current.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                seats: table.seats.map((seat) =>
                  seat.id === seatId ? { ...seat, personId: guest.id } : seat,
                ),
              }
            : table,
        ),
      }));
    },
    [updateRoom],
  );

  const handleMoveGuest = useCallback(
    (
      fromTableId: string,
      fromSeatId: string,
      toTableId: string,
      toSeatId: string,
    ) => {
      updateRoom((current) => {
        const fromTable = current.tables.find(
          (table) => table.id === fromTableId,
        );
        const fromSeat = fromTable?.seats.find(
          (seat) => seat.id === fromSeatId,
        );

        if (!fromSeat?.personId) return current;

        const guestId = fromSeat.personId;

        if (fromTableId === toTableId && fromSeatId === toSeatId)
          return current;

        return {
          ...current,
          tables: current.tables.map((table) => ({
            ...table,
            seats: table.seats.map((seat) => {
              if (table.id === fromTableId && seat.id === fromSeatId)
                return { ...seat, personId: null };

              if (table.id === toTableId && seat.id === toSeatId)
                return { ...seat, personId: guestId };

              if (
                seat.personId === guestId &&
                !(table.id === fromTableId && seat.id === fromSeatId) &&
                !(table.id === toTableId && seat.id === toSeatId)
              )
                return { ...seat, personId: null };

              return seat;
            }),
          })),
        };
      });
    },
    [updateRoom],
  );

  const handleSwapSeats = useCallback(
    (
      firstTableId: string,
      firstSeatId: string,
      secondTableId: string,
      secondSeatId: string,
    ) => {
      updateRoom((current) => {
        if (firstTableId === secondTableId && firstSeatId === secondSeatId)
          return current;

        const firstTable = current.tables.find(
          (table) => table.id === firstTableId,
        );
        const secondTable = current.tables.find(
          (table) => table.id === secondTableId,
        );

        if (!firstTable || !secondTable) return current;

        const firstSeat = firstTable.seats.find(
          (seat) => seat.id === firstSeatId,
        );
        const secondSeat = secondTable.seats.find(
          (seat) => seat.id === secondSeatId,
        );

        if (!firstSeat || !secondSeat) return current;

        const firstGuestId = firstSeat.personId;
        const secondGuestId = secondSeat.personId;

        return {
          ...current,
          tables: current.tables.map((table) => ({
            ...table,
            seats: table.seats.map((seat) => {
              if (table.id === firstTableId && seat.id === firstSeatId)
                return { ...seat, personId: secondGuestId };

              if (table.id === secondTableId && seat.id === secondSeatId)
                return { ...seat, personId: firstGuestId };

              return seat;
            }),
          })),
        };
      });
    },
    [updateRoom],
  );

  const changeSeatDescription = useCallback(
    (tableId: string, seatId: string, description: string) => {
      updateRoom((current) => ({
        ...current,
        tables: current.tables.map((table) =>
          table.id === tableId
            ? {
                ...table,
                seats: table.seats.map((seat) =>
                  seat.id === seatId ? { ...seat, description } : seat,
                ),
              }
            : table,
        ),
      }));
    },
    [updateRoom],
  );

  const clearSeat = useCallback(
    (tableId: string, seatId: string) => {
      assignGuest(tableId, seatId, null);
    },
    [assignGuest],
  );

  const guestAssignments = useMemo(() => {
    const assignments = new Map<
      string,
      {
        tableLabel: string;
        seatLabel: string;
        seatDescription: string;
      }
    >();

    for (const table of room?.tables ?? [])
      table.seats.forEach((seat, index) => {
        if (!seat.personId) return;

        assignments.set(seat.personId, {
          tableLabel: table.name,
          seatLabel: `${index + 1}`,
          seatDescription: seat.description,
        });
      });

    return assignments;
  }, [room?.tables]);

  const selectGuest = useCallback(
    (guestId: string) => {
      if (!room) return;

      const table = room.tables.find((table) =>
        table.seats.some((seat) => seat.personId === guestId),
      );

      if (!table) return;

      const seat = table.seats.find((item) => item.personId === guestId);

      if (!seat) return;

      openSeat(table.id, seat.id);
      setFocusTableId(table.id);
      setGuestsPanelOpen(false);
    },
    [openSeat, room, setFocusTableId, setGuestsPanelOpen],
  );

  const deleteGuest = useCallback(
    (guestId: string) => {
      updateRoom((current) => ({
        ...current,
        guests: current.guests.filter((guest) => guest.id !== guestId),
        tables: current.tables.map((table) => ({
          ...table,
          seats: table.seats.map((seat) =>
            seat.personId === guestId ? { ...seat, personId: null } : seat,
          ),
        })),
      }));
    },
    [updateRoom],
  );

  return {
    assignGuest,
    addGuestAndAssign,
    handleMoveGuest,
    handleSwapSeats,
    changeSeatDescription,
    clearSeat,
    guestAssignments,
    selectGuest,
    deleteGuest,
  };
}
