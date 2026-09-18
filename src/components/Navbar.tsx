import { Users } from "lucide-preact";

import type { Room } from "../types";
import { getIconComponent } from "../icons";

interface NavbarProps {
  room: Room;
  onGuestsClick: () => void;
}

export default function Navbar({ room, onGuestsClick }: NavbarProps) {
  const RoomIcon = getIconComponent(room.icon) ?? Users;

  return (
    <header className="z-50 flex h-14 shrink-0 items-center border-b border-slate-200 bg-white px-3 shadow-sm sm:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
          <RoomIcon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {room.name || "Sala"}
          </h1>
          <div className="flex min-w-0 items-center gap-2 text-[11px] text-slate-400 sm:text-xs">
            <span className="inline-flex shrink-0 items-center gap-1">
              {Math.round(room.width)} × {Math.round(room.height)}
            </span>
            <div className="h-4 w-px shrink-0 bg-slate-200" />
            <span className="truncate">
              {room.tables.length} {room.tables.length === 1 ? "mesa" : "mesas"}
            </span>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={onGuestsClick}
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 active:bg-slate-100"
      >
        <Users className="h-5 w-5" />
      </button>
    </header>
  );
}
