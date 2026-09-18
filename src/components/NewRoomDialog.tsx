import { Check, Users, X } from "lucide-preact";

import type { PendingRoom } from "../types";
import { ROOM_ICON_ENTRIES, getIconComponent } from "../icons";

interface NewRoomDialogProps {
  room: PendingRoom;
  minRoomSize: number;
  onChange: (patch: Partial<PendingRoom>) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function NewRoomDialog({
  room,
  minRoomSize,
  onChange,
  onCancel,
  onConfirm,
}: NewRoomDialogProps) {
  const PreviewIcon = getIconComponent(room.icon) ?? Users;

  return (
    <div
      className="fixed inset-0 z-1100 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-room-dialog-title"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        className="flex max-h-[min(760px,calc(100vh-32px))] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between border-b border-slate-100 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="new-room-dialog-title"
              className="text-base font-semibold text-slate-900"
            >
              Crear nueva sala
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Revisa y modifica los datos antes de crearla
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="ml-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 active:bg-slate-200"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="space-y-5 p-5">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200">
                  <PreviewIcon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {room.name || "Sin nombre"}
                  </div>
                  <div className="mt-1 text-xs tabular-nums text-slate-500">
                    {room.width || 0} × {room.height || 0}
                  </div>
                </div>
              </div>
            </div>
            <div>
              <label
                htmlFor="pending-room-name"
                className="mb-2 block text-xs font-medium text-slate-600"
              >
                Nombre
              </label>
              <input
                id="pending-room-name"
                type="text"
                value={room.name}
                onInput={(event) => {
                  onChange({
                    name: event.currentTarget.value,
                  });
                }}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                placeholder="Nombre de la sala"
                autoComplete="off"
              />
            </div>
            <div>
              <div className="mb-2 text-xs font-medium text-slate-600">
                Dimensiones
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pending-room-width"
                    className="mb-1.5 block text-[11px] text-slate-400"
                  >
                    Anchura
                  </label>
                  <div className="relative">
                    <input
                      id="pending-room-width"
                      type="number"
                      min={minRoomSize}
                      step={1}
                      value={room.width}
                      onInput={(event) => {
                        const raw = event.currentTarget.value;

                        onChange({
                          width: raw === "" ? 0 : Number(raw),
                        });
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pr-12 text-sm tabular-nums text-slate-900 outline-none transition-colors focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                      inputMode="numeric"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">
                      px
                    </span>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="pending-room-height"
                    className="mb-1.5 block text-[11px] text-slate-400"
                  >
                    Altura
                  </label>
                  <div className="relative">
                    <input
                      id="pending-room-height"
                      type="number"
                      min={minRoomSize}
                      step={1}
                      value={room.height}
                      onInput={(event) => {
                        const raw = event.currentTarget.value;

                        onChange({
                          height: raw === "" ? 0 : Number(raw),
                        });
                      }}
                      className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 pr-12 text-sm tabular-nums text-slate-900 outline-none transition-colors focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                      inputMode="numeric"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400">
                      px
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                Tamaño mínimo: {minRoomSize} × {minRoomSize}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-medium text-slate-600">
                Icono
              </div>
              <div className="grid grid-cols-5 gap-2">
                {ROOM_ICON_ENTRIES.map(([value, Icon]) => {
                  const selected = room.icon === value;

                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => onChange({ icon: value })}
                      className={[
                        "flex aspect-square items-center justify-center rounded-xl border transition-all",
                        selected
                          ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                          : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700 active:bg-slate-100",
                      ].join(" ")}
                      aria-label={value}
                      aria-pressed={selected}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 gap-2 border-t border-slate-100 bg-slate-50/70 p-4">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 active:bg-slate-100"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 active:bg-slate-950"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            Crear sala
          </button>
        </div>
      </div>
    </div>
  );
}
