import type { ComponentChildren } from "preact";
import { createPortal } from "preact/compat";
import {
  BrickWall,
  Circle,
  Copy,
  DoorClosed,
  RotateCcw,
  RotateCw,
  Square,
  Trash2,
  Type,
  type LucideIcon,
} from "lucide-preact";
import type { DirectionKind, SelectionKind } from "../../types";
import type { ContextItem, ContextMenuState } from "./types";
interface ContextMenuButtonProps {
  icon: LucideIcon;
  children?: ComponentChildren;
  danger?: boolean;
  iconOnly?: boolean;
  ariaLabel?: string;
  onClick: () => void;
}
const ContextMenuButton = ({
  icon: Icon,
  children,
  danger = false,
  iconOnly = false,
  ariaLabel,
  onClick,
}: ContextMenuButtonProps) => (
  <button
    type="button"
    aria-label={ariaLabel}
    title={ariaLabel}
    className={[
      "flex h-10 w-full items-center justify-center rounded-lg text-xs transition-colors",
      iconOnly ? "" : "gap-1.5",
      danger
        ? "text-red-600 hover:bg-red-50 active:bg-red-50"
        : "text-slate-700 hover:bg-slate-100 active:bg-slate-100",
    ].join(" ")}
    onClick={onClick}
  >
    <Icon className="h-4 w-4 shrink-0" />
    {!iconOnly && <span>{children}</span>}
  </button>
);
const ContextMenuHeader = ({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) => (
  <div className="flex items-center gap-2 px-3 py-2.5">
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
      <Icon className="h-4 w-4 text-slate-600" />
    </div>
    <div className="min-w-0">
      <div className="text-sm font-semibold text-slate-800">{title}</div>
      <div className="truncate text-[11px] text-slate-400">{description}</div>
    </div>
  </div>
);
interface RoomEditorContextMenuProps {
  contextMenu: ContextMenuState | null;
  contextItem: ContextItem | null;
  contextMenuRef: { current: HTMLDivElement | null };
  onRotate: (kind: SelectionKind, id: string, direction: DirectionKind) => void;
  onCopy: (kind: SelectionKind, id: string) => void;
  onDelete: (kind: SelectionKind, id: string) => void;
  onClose: () => void;
}
export default function RoomEditorContextMenu({
  contextMenu,
  contextItem,
  contextMenuRef,
  onRotate,
  onCopy,
  onDelete,
  onClose,
}: RoomEditorContextMenuProps) {
  if (!contextMenu || !contextItem) return null;
  const { kind, item } = contextItem;
  const icon =
    kind === "table"
      ? item.kind === "round"
        ? Circle
        : Square
      : kind === "wall"
        ? item.kind === "door"
          ? DoorClosed
          : BrickWall
        : Type;
  const title =
    kind === "table"
      ? item.kind === "round"
        ? "Mesa circular"
        : "Mesa cuadrada"
      : kind === "wall"
        ? item.kind === "door"
          ? "Puerta"
          : "Pared"
        : "Texto";
  const description =
    kind === "text"
      ? `${item.size === "sm" ? 14 : item.size === "lg" ? 28 : item.size === "xl" ? 32 : 20} px`
      : `${Math.round(item.width)} × ${Math.round(item.height)}`;
  const run = (action: () => void) => {
    action();
    onClose();
  };
  return createPortal(
    <div
      ref={contextMenuRef}
      data-room-context-menu="true"
      className="fixed z-500 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl"
      style={{ left: contextMenu.x, top: contextMenu.y }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <ContextMenuHeader icon={icon} title={title} description={description} />
      <div className="my-1 border-t border-slate-100" />
      <div className="grid grid-cols-4 gap-1 px-1">
        <ContextMenuButton
          icon={RotateCcw}
          ariaLabel="Rotar a la izquierda"
          iconOnly
          onClick={() => run(() => onRotate(kind, item.id, "left"))}
        />
        <ContextMenuButton
          icon={RotateCw}
          ariaLabel="Rotar a la derecha"
          iconOnly
          onClick={() => run(() => onRotate(kind, item.id, "right"))}
        />
        <ContextMenuButton
          icon={Copy}
          ariaLabel="Copiar"
          iconOnly
          onClick={() => run(() => onCopy(kind, item.id))}
        />
        <ContextMenuButton
          icon={Trash2}
          ariaLabel="Eliminar"
          iconOnly
          danger
          onClick={() => run(() => onDelete(kind, item.id))}
        />
      </div>
    </div>,
    document.body,
  );
}
