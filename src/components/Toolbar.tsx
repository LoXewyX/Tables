import type { ComponentChildren } from "preact";
import { createPortal } from "preact/compat";
import { useEffect, useRef, useState } from "preact/hooks";
import {
  BrickWall,
  Circle,
  Copy,
  DoorOpen,
  Download,
  Expand,
  File,
  FilePlus2,
  Maximize2,
  MousePointer2,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  Settings2,
  Share2,
  Square,
  Type,
  Undo2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-preact";

import type {
  DirectionKind,
  Room,
  TableKind,
  ToolMode,
  WallKind,
} from "../types";

type AddElementKind = TableKind | WallKind | "text";

interface ToolbarProps {
  zoom: number;
  onZoomChange: (zoom: number) => void;
  toolMode: ToolMode;
  onToolModeChange: (mode: ToolMode) => void;
  onAdd: (kind: AddElementKind) => void;
  onRotateSelected: (direction: DirectionKind) => void;
  onCopySelected: () => void;
  onNewRoom: (
    name: string,
    width: number,
    height: number,
    icon: Room["icon"],
  ) => boolean;
  onImport: () => void;
  onDownload: () => void;
  onShare: () => void;
  onOpenRoomPanel: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isSelected: boolean;
  closeSignal?: number;
}

interface ToolButtonProps {
  label: string;
  icon: ComponentChildren;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  badge?: string | number;
}

interface SubMenuItemProps {
  label: string;
  icon: ComponentChildren;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}

interface SubMenuProps {
  label: string;
  icon: ComponentChildren;
  children: ComponentChildren;
  active?: boolean;
  badge?: string | number;
  closeSignal?: number;
}

function ToolButton({
  label,
  icon,
  onClick,
  active = false,
  disabled = false,
  badge,
}: ToolButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={[
        "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
        "outline-none transition-colors",
        active
          ? "bg-slate-900 text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        disabled
          ? "cursor-not-allowed opacity-30 hover:bg-transparent hover:text-slate-600"
          : "",
      ].join(" ")}
    >
      {icon}
      {badge !== undefined && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-700 px-1 text-[9px] font-semibold leading-none text-white">
          {badge}
        </span>
      )}
    </button>
  );
}

function SubMenuItem({
  label,
  icon,
  onClick,
  active = false,
  disabled = false,
}: SubMenuItemProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm",
        "outline-none transition-colors",
        active
          ? "bg-slate-100 font-medium text-slate-900"
          : "text-slate-700 hover:bg-slate-100",
        disabled ? "cursor-not-allowed opacity-40" : "",
      ].join(" ")}
    >
      <span className="flex h-4 w-4 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="flex-1 whitespace-nowrap">{label}</span>
      {active && <span className="text-xs text-slate-400">✓</span>}
    </button>
  );
}

function SubMenu({
  label,
  icon,
  children,
  active = false,
  badge,
  closeSignal = 0,
}: SubMenuProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [positionReady, setPositionReady] = useState(false);

  const blurActiveElement = () => {
    const activeElement = document.activeElement;

    if (activeElement instanceof HTMLElement) activeElement.blur();

    buttonRef.current?.blur();
  };
  const closeMenu = () => {
    setOpen(false);
    setPositionReady(false);
    requestAnimationFrame(() => blurActiveElement());
  };
  const updatePosition = () => {
    const button = buttonRef.current;
    const menu = menuRef.current;

    if (!button || !menu) return;

    const buttonRect = button.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();

    let top = buttonRect.top;
    let left = buttonRect.right + 8;

    if (left + menuRect.width > window.innerWidth - 8)
      left = buttonRect.left - menuRect.width - 8;

    if (top + menuRect.height > window.innerHeight - 8)
      top = window.innerHeight - menuRect.height - 8;

    setPosition({ top: Math.max(8, top), left: Math.max(8, left) });
    setPositionReady(true);
  };

  useEffect(() => {
    if (closeSignal === 0) return;

    setOpen(false);
    setPositionReady(false);
  }, [closeSignal]);

  useEffect(() => {
    if (!open) {
      buttonRef.current?.blur();
      return;
    }

    setPositionReady(false);

    const frame = requestAnimationFrame(() => updatePosition());

    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      const clickedButton = buttonRef.current?.contains(target) ?? false;
      const clickedMenu = menuRef.current?.contains(target) ?? false;

      if (clickedButton || clickedMenu) return;

      closeMenu();
    };
    const handleResize = () => updatePosition();
    const handleScroll = () => updatePosition();

    document.addEventListener("pointerdown", handlePointerDown, true);

    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleScroll, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);

      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [open]);

  const handleButtonClick = (event: MouseEvent) => {
    event.stopPropagation();

    if (open) {
      closeMenu();

      return;
    }

    setPositionReady(false);
    setOpen(true);
  };

  const handleMenuClick = () => {
    requestAnimationFrame(() => {
      closeMenu();
    });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        title={label}
        aria-label={label}
        aria-expanded={open}
        onClick={handleButtonClick}
        className={[
          "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
          "outline-none transition-colors",
          open || active
            ? "bg-slate-900 text-white"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        ].join(" ")}
      >
        {icon}
        {badge !== undefined && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-700 px-1 text-[9px] font-semibold leading-none text-white">
            {badge}
          </span>
        )}
      </button>
      {open &&
        createPortal(
          <div
            ref={menuRef}
            data-toolbar-submenu="true"
            className={[
              "toolbar-submenu-enter",
              "fixed z-9999 max-h-[calc(100vh-16px)] min-w-44 overflow-y-auto rounded-lg border border-slate-200 bg-white p-1 shadow-xl",
              positionReady ? "visible" : "invisible",
            ].join(" ")}
            style={{
              top: `${position.top}px`,
              left: `${position.left}px`,
            }}
            onClick={handleMenuClick}
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}

function ToolbarSeparator() {
  return <div className="my-1 h-px w-7 shrink-0 bg-slate-200" />;
}

export default function Toolbar({
  zoom,
  onZoomChange,
  toolMode,
  onToolModeChange,
  onAdd,
  onRotateSelected,
  onCopySelected,
  onNewRoom,
  onImport,
  onDownload,
  onShare,
  onOpenRoomPanel,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isSelected,
  closeSignal = 0,
}: ToolbarProps) {
  const zoomPercent = Math.round(zoom * 100);
  const zoomActive = Math.abs(zoom - 1) > 0.001;
  const toolIcon =
    toolMode === "resize" ? (
      <Maximize2 className="h-5 w-5" />
    ) : toolMode === "combine" ? (
      <Expand className="h-5 w-5" />
    ) : (
      <MousePointer2 className="h-5 w-5" />
    );

  return (
    <div className="flex max-h-[calc(100vh-80px)] w-12 flex-col items-center overflow-visible rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
      <SubMenu label="Herramienta" icon={toolIcon} closeSignal={closeSignal}>
        <SubMenuItem
          label="Seleccionar"
          active={toolMode === "select"}
          onClick={() => onToolModeChange("select")}
          icon={<MousePointer2 className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Redimensionar"
          active={toolMode === "resize"}
          onClick={() => onToolModeChange("resize")}
          icon={<Maximize2 className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Combinar"
          active={toolMode === "combine"}
          onClick={() => onToolModeChange("combine")}
          icon={<Expand className="h-4 w-4" />}
        />
      </SubMenu>
      <SubMenu
        label="Añadir"
        icon={<Square className="h-5 w-5" />}
        closeSignal={closeSignal}
      >
        <SubMenuItem
          label="Mesa cuadrada"
          onClick={() => onAdd("square")}
          icon={<Square className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Mesa redonda"
          onClick={() => onAdd("round")}
          icon={<Circle className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Pared"
          onClick={() => onAdd("wall")}
          icon={<BrickWall className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Puerta"
          onClick={() => onAdd("door")}
          icon={<DoorOpen className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Texto"
          onClick={() => onAdd("text")}
          icon={<Type className="h-4 w-4" />}
        />
      </SubMenu>
      <ToolbarSeparator />
      <ToolButton
        label="Rotar a la izquierda"
        icon={<RotateCcw className="h-5 w-5" />}
        onClick={() => onRotateSelected("left")}
        disabled={!isSelected}
      />
      <ToolButton
        label="Rotar a la derecha"
        icon={<RotateCw className="h-5 w-5" />}
        onClick={() => onRotateSelected("right")}
        disabled={!isSelected}
      />
      <ToolButton
        label="Copiar"
        icon={<Copy className="h-5 w-5" />}
        onClick={onCopySelected}
        disabled={!isSelected}
      />
      <ToolbarSeparator />
      <ToolButton
        label="Deshacer"
        icon={<Undo2 className="h-5 w-5" />}
        onClick={onUndo}
        disabled={!canUndo}
      />
      <ToolButton
        label="Rehacer"
        icon={<Redo2 className="h-5 w-5" />}
        onClick={onRedo}
        disabled={!canRedo}
      />
      <ToolbarSeparator />
      <SubMenu
        label="Zoom"
        icon={
          <span className="relative flex h-6 w-6 items-center justify-center">
            <Search className="h-5 w-5" />
            <span
              className={[
                "pointer-events-none absolute left-1/2 top-1/2",
                "-translate-x-1/2 -translate-y-1/2",
                "rounded px-0.5 text-[7px] font-extrabold leading-none tabular-nums",
                "bg-white/95 text-slate-700",
              ].join(" ")}
            >
              {zoomPercent}%
            </span>
          </span>
        }
        closeSignal={closeSignal}
      >
        <SubMenuItem
          label="Acercar"
          onClick={() => onZoomChange(Math.min(4, zoom + 0.25))}
          icon={<ZoomIn className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Alejar"
          onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))}
          icon={<ZoomOut className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Reset"
          active={!zoomActive}
          onClick={() => onZoomChange(1)}
          icon={<Search className="h-4 w-4" />}
        />
      </SubMenu>
      <ToolbarSeparator />
      <SubMenu
        label="Archivo"
        icon={<File className="h-5 w-5" />}
        closeSignal={closeSignal}
      >
        <SubMenuItem
          label="Nueva sala"
          onClick={() => {
            onNewRoom("Sala", 1200, 800, "users");
          }}
          icon={<FilePlus2 className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Importar"
          onClick={onImport}
          icon={<Upload className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Descargar"
          onClick={onDownload}
          icon={<Download className="h-4 w-4" />}
        />
        <SubMenuItem
          label="Compartir"
          onClick={onShare}
          icon={<Share2 className="h-4 w-4" />}
        />
      </SubMenu>
      <ToolButton
        label="Propiedades"
        icon={<Settings2 className="h-5 w-5" />}
        onClick={onOpenRoomPanel}
      />
    </div>
  );
}
