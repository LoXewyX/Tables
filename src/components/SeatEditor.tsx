import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Search,
  UserPlus,
  X,
} from "lucide-preact";

import type { Guest, Room, Seat, Table } from "../types";

interface SeatEditorProps {
  room: Room;
  table: Table;
  seat: Seat;
  onAssignGuest: (
    tableId: string,
    seatId: string,
    guestId: string | null,
  ) => void;
  onAddGuest: (tableId: string, seatId: string, name: string) => void;
  onClearSeat: (tableId: string, seatId: string) => void;
  onMoveGuest: (
    fromTableId: string,
    fromSeatId: string,
    toTableId: string,
    toSeatId: string,
  ) => void;
  onSwapSeats: (
    firstTableId: string,
    firstSeatId: string,
    secondTableId: string,
    secondSeatId: string,
  ) => void;
  onDescriptionChange: (
    tableId: string,
    seatId: string,
    description: string,
  ) => void;
}

const INITIAL_RENDER_COUNT = 30;
const LOAD_MORE_COUNT = 30;

export default function SeatEditor({
  room,
  table,
  seat,
  onAssignGuest,
  onAddGuest,
  onClearSeat,
  onMoveGuest,
  onSwapSeats,
  onDescriptionChange,
}: SeatEditorProps) {
  const [newGuestName, setNewGuestName] = useState("");
  const [guestSearch, setGuestSearch] = useState("");
  const [visibleGuestCount, setVisibleGuestCount] =
    useState(INITIAL_RENDER_COUNT);
  const [confirmClearSeat, setConfirmClearSeat] = useState(false);
  const [pendingGuest, setPendingGuest] = useState<{
    guest: Guest;
    table: Table;
    seat: Seat;
  } | null>(null);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const assignedGuest = seat.personId
    ? (room.guests.find((guest) => guest.id === seat.personId) ?? null)
    : null;
  const findGuestSeat = (guestId: string) => {
    for (const currentTable of room.tables) {
      const currentSeat = currentTable.seats.find(
        (currentSeat) => currentSeat.personId === guestId,
      );

      if (currentSeat)
        return {
          table: currentTable,
          seat: currentSeat,
        };
    }

    return null;
  };
  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  const getSeatNumber = () => {
    const index = table.seats.findIndex((item) => item.id === seat.id);

    return index >= 0 ? index + 1 : "-";
  };
  const getSeatLabel = (currentTable: Table, currentSeat: Seat) => {
    const index = currentTable.seats.findIndex(
      (item) => item.id === currentSeat.id,
    );

    return `${currentTable.name} · Asiento ${index >= 0 ? index + 1 : "-"}`;
  };
  const handleAddGuest = () => {
    const name = newGuestName.trim();

    if (!name) return;

    onAddGuest(table.id, seat.id, name);
    setNewGuestName("");
  };

  const handleAssignGuest = (guest: Guest) => {
    const currentLocation = findGuestSeat(guest.id);

    if (
      currentLocation &&
      currentLocation.table.id === table.id &&
      currentLocation.seat.id === seat.id
    )
      return;

    if (currentLocation) {
      setPendingGuest({
        guest,
        table: currentLocation.table,
        seat: currentLocation.seat,
      });

      return;
    }

    setPendingGuest(null);
    onAssignGuest(table.id, seat.id, guest.id);
  };

  const handleMoveGuest = () => {
    if (!pendingGuest) return;

    onMoveGuest(pendingGuest.table.id, pendingGuest.seat.id, table.id, seat.id);
    setPendingGuest(null);
  };

  const handleSwapSeats = () => {
    if (!pendingGuest || !assignedGuest) return;

    onSwapSeats(table.id, seat.id, pendingGuest.table.id, pendingGuest.seat.id);
    setPendingGuest(null);
  };

  const handleCancelPending = () => setPendingGuest(null);

  const filteredGuests = useMemo(() => {
    const query = guestSearch.trim().toLocaleLowerCase();

    if (!query) return room.guests;

    return room.guests.filter((guest) =>
      guest.name.toLocaleLowerCase().includes(query),
    );
  }, [guestSearch, room.guests]);

  useEffect(() => {
    setVisibleGuestCount(INITIAL_RENDER_COUNT);
  }, [guestSearch]);

  useEffect(
    () =>
      setVisibleGuestCount((current) =>
        Math.min(
          Math.max(current, INITIAL_RENDER_COUNT),
          Math.max(filteredGuests.length, INITIAL_RENDER_COUNT),
        ),
      ),
    [filteredGuests.length],
  );

  useEffect(() => {
    const target = loadMoreRef.current;

    if (!target) return;

    if (visibleGuestCount >= filteredGuests.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (!entry?.isIntersecting) return;

        setVisibleGuestCount((current) =>
          Math.min(current + LOAD_MORE_COUNT, filteredGuests.length),
        );
      },
      {
        root: null,
        rootMargin: "300px",
        threshold: 0,
      },
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, [filteredGuests.length, visibleGuestCount]);

  const visibleGuests = useMemo(
    () => filteredGuests.slice(0, visibleGuestCount),
    [filteredGuests, visibleGuestCount],
  );

  return (
    <div className="flex flex-col">
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
          Asiento
        </div>
        <div className="mt-1 text-lg font-semibold text-slate-900">
          {table.name}
        </div>
        <div className="mt-0.5 text-sm text-slate-500">
          Asiento {getSeatNumber()}
        </div>
      </div>
      <div className="space-y-6 p-5">
        <section>
          <div className="mb-2 text-sm font-semibold text-slate-800">
            Descripción
          </div>
          <textarea
            value={seat.description ?? ""}
            onInput={(event) =>
              onDescriptionChange(table.id, seat.id, event.currentTarget.value)
            }
            placeholder="Descripción opcional del asiento..."
            rows={3}
            maxLength={500}
            className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-5 text-slate-800 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
          />
          <div className="mt-1.5 flex justify-end text-[11px] text-slate-400">
            {(seat.description ?? "").length}/500
          </div>
        </section>
        <section>
          <div className="mb-2 text-sm font-semibold text-slate-800">
            Ocupación
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-slate-300 bg-slate-100">
                  <div className="relative flex h-11 w-11 items-center justify-center rounded-full border-2 border-slate-400 bg-slate-200">
                    <span className="text-xs font-bold text-slate-600">
                      {getSeatNumber()}
                    </span>
                    {assignedGuest && (
                      <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-[9px] font-bold text-white shadow-sm">
                        {getInitials(assignedGuest.name) || "?"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    {assignedGuest ? "Comensal sentado" : "Asiento libre"}
                  </div>
                  {assignedGuest ? (
                    <>
                      <div className="mt-1 truncate text-base font-semibold text-slate-900">
                        {assignedGuest.name}
                      </div>
                      <div className="mt-0.5 text-sm text-slate-500">
                        {table.name} · Asiento {getSeatNumber()}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-1 text-base font-semibold text-slate-700">
                        Sin asignar
                      </div>
                      <div className="mt-0.5 text-sm text-slate-500">
                        Selecciona un comensal para ocupar este asiento.
                      </div>
                    </>
                  )}
                </div>
              </div>
              {seat.description?.trim() && (
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                    Nota
                  </div>
                  <div className="mt-1 whitespace-pre-wrap text-sm leading-5 text-slate-600">
                    {seat.description}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
        {assignedGuest && (
          <section className="border-t border-slate-200 pt-5">
            {!confirmClearSeat ? (
              <button
                type="button"
                onClick={() => {
                  setConfirmClearSeat(true);
                  setPendingGuest(null);
                }}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 text-sm font-semibold text-red-700 transition hover:bg-red-100 active:bg-red-100"
              >
                <X className="h-4 w-4" />
                Liberar asiento
              </button>
            ) : (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <div className="text-sm font-semibold text-red-900">
                  ¿Liberar este asiento?
                </div>
                <div className="mt-1 text-xs leading-5 text-red-700">
                  Se quitará la asignación de{" "}
                  <span className="font-semibold">{assignedGuest.name}</span> de
                  este asiento.
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearSeat(false)}
                    className="h-10 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 active:bg-slate-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearSeat(table.id, seat.id);
                      setConfirmClearSeat(false);
                      setPendingGuest(null);
                    }}
                    className="h-10 rounded-xl bg-red-600 text-sm font-semibold text-white transition hover:bg-red-700 active:bg-red-800"
                  >
                    Liberar
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
        <section>
          <div className="mb-2 text-sm font-semibold text-slate-800">
            Nuevo comensal
          </div>
          <div className="space-y-2">
            <input
              type="text"
              value={newGuestName}
              onInput={(event) => setNewGuestName(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddGuest();
                }
              }}
              placeholder="Nombre del comensal"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
            />
            <button
              type="button"
              disabled={!newGuestName.trim()}
              onClick={handleAddGuest}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 text-sm font-semibold text-white transition hover:bg-slate-800 active:bg-slate-950 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <UserPlus className="h-4 w-4" />
              Crear y asignar
            </button>
          </div>
        </section>
        <section className="border-t border-slate-200 pt-5">
          <div className="mb-3">
            <div className="text-sm font-semibold text-slate-800">
              Comensales
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              Busca y selecciona quién se sienta aquí
            </div>
          </div>
          {room.guests.length > 0 && (
            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={guestSearch}
                onInput={(event) => setGuestSearch(event.currentTarget.value)}
                placeholder="Buscar comensal..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-10 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:bg-white focus:ring-2 focus:ring-slate-100"
              />
              {guestSearch.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGuestSearch("")}
                  className="absolute right-2 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
          {room.guests.length > 0 && (
            <div className="mb-2 flex items-center justify-between px-1 text-[11px] text-slate-400">
              <span>
                {filteredGuests.length === room.guests.length
                  ? `${room.guests.length} comensales`
                  : `${filteredGuests.length} resultados`}
              </span>
              {filteredGuests.length > visibleGuestCount && (
                <span>Mostrando {visibleGuestCount}</span>
              )}
            </div>
          )}
          {room.guests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center text-sm text-slate-400">
              No hay comensales.
            </div>
          ) : filteredGuests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-5 text-center">
              <div className="text-sm font-medium text-slate-600">
                No se encontraron comensales
              </div>
              <div className="mt-1 text-xs text-slate-400">
                Prueba con otro nombre.
              </div>
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {visibleGuests.map((guest: Guest) => {
                  const selected = guest.id === seat.personId;
                  const guestLocation = findGuestSeat(guest.id);
                  const sittingElsewhere =
                    guestLocation &&
                    !(
                      guestLocation.table.id === table.id &&
                      guestLocation.seat.id === seat.id
                    );
                  const isPending = pendingGuest?.guest.id === guest.id;

                  return (
                    <div key={guest.id} className="space-y-2">
                      <button
                        type="button"
                        disabled={selected}
                        onClick={() => handleAssignGuest(guest)}
                        className={[
                          "group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition",
                          selected
                            ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50",
                          sittingElsewhere ? "border-dashed" : "",
                        ].join(" ")}
                      >
                        <span
                          className={[
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                            selected
                              ? "bg-white/15 text-white"
                              : "bg-slate-100 text-slate-700",
                          ].join(" ")}
                        >
                          {getInitials(guest.name) || "?"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {guest.name}
                          </span>
                          <span
                            className={[
                              "mt-0.5 block text-xs",
                              selected
                                ? "text-slate-300"
                                : sittingElsewhere
                                  ? "text-slate-500"
                                  : "text-slate-400",
                            ].join(" ")}
                          >
                            {selected
                              ? "Sentado en este asiento"
                              : sittingElsewhere
                                ? `Sentado en ${getSeatLabel(
                                    guestLocation.table,
                                    guestLocation.seat,
                                  )}`
                                : "Pulsa para asignar"}
                          </span>
                        </span>
                        {selected && (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10">
                            <Check className="h-4 w-4 text-white" />
                          </span>
                        )}
                        {sittingElsewhere && !selected && (
                          <span
                            className={[
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                              isPending
                                ? "bg-slate-900 text-white"
                                : "bg-slate-100 text-slate-500",
                            ].join(" ")}
                          >
                            <ArrowLeftRight className="h-4 w-4" />
                          </span>
                        )}
                      </button>
                      {isPending && pendingGuest && (
                        <div className="rounded-xl border border-yellow-300 bg-yellow-50 p-3">
                          <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
                              <ArrowLeftRight className="h-4 w-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-yellow-950">
                                {pendingGuest.guest.name} ya está sentado
                              </div>
                              <div className="mt-1 text-xs leading-5 text-yellow-800">
                                Está en{" "}
                                <span className="font-semibold text-yellow-950">
                                  {getSeatLabel(
                                    pendingGuest.table,
                                    pendingGuest.seat,
                                  )}
                                </span>
                              </div>
                              <div className="mt-2 text-xs leading-5 text-yellow-800">
                                Selecciona una opción para colocarlo en este
                                asiento.
                              </div>
                            </div>
                          </div>
                          <div className="mt-3 space-y-2">
                            <button
                              type="button"
                              onClick={handleMoveGuest}
                              className="flex min-h-10 w-full items-center justify-between rounded-lg bg-slate-900 px-3 py-2 text-left text-sm font-semibold text-white transition hover:bg-slate-800 active:bg-slate-950"
                            >
                              <span>
                                <span className="block">
                                  Mover aquí y liberar
                                </span>
                                <span className="mt-0.5 block text-xs font-normal text-slate-300">
                                  Su asiento actual quedará libre
                                </span>
                              </span>
                              <ArrowRight className="h-4 w-4 shrink-0" />
                            </button>
                            {assignedGuest && (
                              <button
                                type="button"
                                onClick={handleSwapSeats}
                                className="flex min-h-10 w-full items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm font-semibold text-slate-700 transition hover:bg-slate-100 active:bg-slate-200"
                              >
                                <span>
                                  <span className="block">
                                    Intercambiar asientos
                                  </span>
                                  <span className="mt-0.5 block text-xs font-normal text-slate-400">
                                    Ambos comensales cambian de sitio
                                  </span>
                                </span>
                                <ArrowLeftRight className="h-4 w-4 shrink-0" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleCancelPending}
                              className="h-9 w-full rounded-lg text-xs font-semibold text-slate-600 transition hover:bg-yellow-100 hover:text-slate-800"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              {visibleGuestCount < filteredGuests.length && (
                <div
                  ref={loadMoreRef}
                  className="flex h-12 items-center justify-center"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-200 border-t-slate-500" />
                    Cargando más...
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
