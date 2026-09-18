import { Search } from "lucide-preact";

import type { Guest } from "../types";
import GuestList from "./GuestList";

interface GuestAssignment {
  tableLabel: string;
  seatLabel: string;
  seatDescription: string;
}

interface GuestsPanelProps {
  open: boolean;
  guests: Guest[];
  guestSearch: string;
  guestAssignments: Map<string, GuestAssignment>;
  onSearchChange: (value: string) => void;
  onSelectGuest: (guestId: string) => void;
  onDeleteGuest: (guestId: string) => void;
  onClose: () => void;
}

export default function GuestsPanel({
  open,
  guests,
  guestSearch,
  guestAssignments,
  onSearchChange,
  onSelectGuest,
  onDeleteGuest,
  onClose,
}: GuestsPanelProps) {
  if (!open) return null;

  const query = guestSearch.trim().toLocaleLowerCase();
  const filteredGuests = guests.filter((guest) => {
    if (!query) return true;

    return guest.name.toLocaleLowerCase().includes(query);
  });

  return (
    <>
      <div
        className="fixed inset-x-0 bottom-0 top-14 z-105 lg:hidden"
        onPointerDown={onClose}
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="guest-panel-enter absolute right-2 top-15 z-110 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:hidden"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-slate-200 px-4 py-3">
          <div className="text-sm font-semibold text-slate-800">Comensales</div>
          <div className="mt-0.5 text-xs text-slate-400">
            {guests.length} {guests.length === 1 ? "comensal" : "comensales"}
          </div>
        </div>
        {guests.length === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-slate-400">
            No hay comensales.
          </div>
        ) : (
          <>
            <div className="relative mb-3 px-3 pt-2">
              <Search
                className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={guestSearch}
                onInput={(event) => onSearchChange(event.currentTarget.value)}
                placeholder="Buscar comensal..."
                aria-label="Buscar comensal"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-800 outline-none focus:border-slate-400 focus:bg-white"
              />
            </div>
            <div className="guest-list-enter max-h-[60vh] overflow-y-auto overscroll-contain">
              {filteredGuests.length === 0 ? (
                <div className="px-4 py-6 text-center text-sm text-slate-400">
                  No se encontraron comensales.
                </div>
              ) : (
                filteredGuests.map((guest, index) => {
                  const assignment = guestAssignments.get(guest.id);

                  return (
                    <div
                      key={guest.id}
                      className="guest-item-enter"
                      style={{
                        animationDelay: `${Math.min(index * 12, 120)}ms`,
                      }}
                    >
                      <GuestList
                        guest={guest}
                        tableLabel={assignment?.tableLabel}
                        seatLabel={assignment?.seatLabel}
                        seatDescription={assignment?.seatDescription}
                        onSelect={() => onSelectGuest(guest.id)}
                        onDelete={() => onDeleteGuest(guest.id)}
                      />
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
}
