import type { CardinalResizeHandle, TextElement } from "../types";

interface TextProps {
  text: TextElement;
  selected: boolean;
  showResizeHandles?: boolean;
  onSelect: () => void;
  onPointerDown: (event: PointerEvent) => void;
  onResizeStart: (handle: CardinalResizeHandle, event: PointerEvent) => void;
  onDblClick: (event: MouseEvent) => void;
}

const RESIZE_HANDLES: CardinalResizeHandle[] = ["n", "e", "s", "w"] as const;
const HANDLE_CLASSES: Record<CardinalResizeHandle, string> = {
  n: "left-1/2 -top-4.5 -translate-x-1/2 cursor-ns-resize",
  e: "-right-4.5 top-1/2 -translate-y-1/2 cursor-ew-resize",
  s: "-bottom-4.5 left-1/2 -translate-x-1/2 cursor-ns-resize",
  w: "-left-4.5 top-1/2 -translate-y-1/2 cursor-ew-resize",
};

const getFontSize = (size: TextElement["size"]) => {
  switch (size) {
    case "sm":
      return 14;

    case "lg":
      return 28;

    case "xl":
      return 36;

    case "md":
    default:
      return 20;
  }
};

const getShadow = (text: TextElement) => {
  if (!text.shadow) return "none";

  switch (text.shadowSize) {
    case "sm":
      return `1px 1px 2px ${text.shadowColor}`;

    case "lg":
      return `3px 3px 8px ${text.shadowColor}`;

    case "md":
    default:
      return `2px 2px 4px ${text.shadowColor}`;
  }
};

export default function TextView({
  text,
  selected,
  showResizeHandles = false,
  onSelect,
  onPointerDown,
  onResizeStart,
  onDblClick,
}: TextProps) {
  const width = Math.max(20, text.width);
  const height = Math.max(20, text.height);
  const fontSize = getFontSize(text.size);
  const horizontalAlign = text.horizontalAlign ?? "center";
  const verticalAlign = text.verticalAlign ?? "center";
  const justifyContent =
    horizontalAlign === "left"
      ? "flex-start"
      : horizontalAlign === "right"
        ? "flex-end"
        : "center";
  const alignItems =
    verticalAlign === "top"
      ? "flex-start"
      : verticalAlign === "bottom"
        ? "flex-end"
        : "center";

  return (
    <div
      className={[
        "absolute",
        selected ? "z-30" : "z-10",
        selected ? "ring-2 ring-blue-500" : "",
      ].join(" ")}
      style={{
        left: text.x,
        top: text.y,
        width: `${width}px`,
        height: `${height}px`,
        transform: `rotate(${text.rotation ?? 0}deg)`,
        transformOrigin: "center center",
        touchAction: "none",
        userSelect: "none",
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;

        event.stopPropagation();

        onSelect();
        onPointerDown(event);
      }}
      onDblClick={(event) => {
        event.preventDefault();
        event.stopPropagation();

        onDblClick(event);
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 flex overflow-hidden"
        style={{
          justifyContent,
          alignItems,
          textAlign:
            horizontalAlign === "left"
              ? "left"
              : horizontalAlign === "right"
                ? "right"
                : "center",
          boxSizing: "border-box",
          padding: "4px 6px",
          fontSize: `${fontSize}px`,
          fontWeight: text.bold ? 700 : 400,
          fontStyle: text.italic ? "italic" : "normal",
          textDecoration: text.underline ? "underline" : "none",
          color: text.color,
          textShadow: getShadow(text),
          lineHeight: 1.2,
          whiteSpace: "pre-wrap",
          overflowWrap: "break-word",
          wordBreak: "break-word",
        }}
      >
        <div className="min-w-0 max-w-full">{text.text}</div>
      </div>
      {selected &&
        showResizeHandles &&
        RESIZE_HANDLES.map((handle) => (
          <div
            key={handle}
            className={["absolute z-50 h-7 w-7", HANDLE_CLASSES[handle]].join(
              " ",
            )}
            onPointerDown={(event) => {
              event.preventDefault();
              event.stopPropagation();

              onResizeStart(handle, event);
            }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-blue-500 bg-white shadow-sm" />
          </div>
        ))}
    </div>
  );
}
