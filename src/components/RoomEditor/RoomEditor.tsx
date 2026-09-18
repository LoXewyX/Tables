import type { RoomEditorProps } from "./types";
import type { ResizeHandle } from "../../types";
import { useRoomEditor } from "./useRoomEditor";
import RoomEditorContextMenu from "./RoomEditorContextMenu";
import TableView from "../Table";
import WallView from "../Wall";
import TextView from "../Text";

export default function RoomEditor(props: RoomEditorProps) {
  const {
    room,
    zoom,
    externalPan: pan,
    liveDrag,
    guides,
    selectedTableSet,
    isPanning,
    viewportRef,
    contextMenuRef,
    contextMenu,
    contextItem,
    handleCanvasPointerDown,
    handleWheel,
    openContextMenu,
    closeContextMenu,
    handleWallDoubleClick,
    handleWallPointerDown,
    startResize,
    handleTableDoubleClick,
    beginTableInteraction,
    handleTextDoubleClick,
    handleTextPointerDown,
    onSeatClick,
    onSelectWall,
    onSelectText,
    onRotate,
    handleCopy,
    onDelete,
    startPanning,
  } = useRoomEditor(props);

  const { toolMode, selectedWallId, selectedTextId } = props;

  return (
    <div
      ref={viewportRef}
      className={[
        "relative h-full w-full select-none overflow-hidden",
        isPanning ? "cursor-grabbing" : "cursor-default",
      ].join(" ")}
      style={{ touchAction: "none" }}
      onPointerDown={handleCanvasPointerDown}
      onWheel={handleWheel}
      onContextMenu={(event) => {
        event.preventDefault();
        closeContextMenu();
      }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: room.width,
          height: room.height,
          transform: `translate(${pan.x}px, ${pan.y}px) ` + `scale(${zoom})`,
        }}
        data-room-surface="true"
      >
        <div
          className="absolute rounded-sm border border-slate-300 bg-white shadow-sm"
          style={{
            left: 0,
            top: 0,
            width: room.width,
            height: room.height,
          }}
          data-room-surface="true"
          onPointerDown={startPanning}
        />
        {room.walls.map((wall) => {
          const selected = selectedWallId === wall.id;
          const livePosition =
            liveDrag?.kind === "wall" && liveDrag.id === wall.id
              ? liveDrag
              : null;
          const dragOffset = livePosition
            ? {
                x: livePosition.x - wall.x,
                y: livePosition.y - wall.y,
              }
            : null;
          return (
            <div
              key={wall.id}
              className="absolute left-0 top-0"
              style={{
                width: 0,
                height: 0,
                transform: dragOffset
                  ? `translate(${dragOffset.x}px, ${dragOffset.y}px)`
                  : undefined,
                zIndex: selected ? 40 : 10,
              }}
              onContextMenu={(event) => openContextMenu(event, "wall", wall.id)}
              onDblClick={(event) => handleWallDoubleClick(event, wall.id)}
            >
              <WallView
                wall={wall}
                selected={selected}
                showResizeHandles={
                  toolMode === "resize" || toolMode === "combine"
                }
                onSelect={() => onSelectWall(wall.id)}
                onPointerDown={(event) => handleWallPointerDown(wall.id, event)}
                onResizeStart={(handle, event) => {
                  if (toolMode !== "resize" && toolMode !== "combine") return;

                  startResize("wall", wall.id, handle as ResizeHandle, event);
                }}
              />
            </div>
          );
        })}

        {room.tables.map((table) => {
          const selected = selectedTableSet.has(table.id);

          const livePosition =
            liveDrag?.kind === "table"
              ? liveDrag.positions.find((item) => item.id === table.id)
              : null;

          const dragOffset = livePosition
            ? {
                x: livePosition.x - table.x,
                y: livePosition.y - table.y,
              }
            : null;

          return (
            <div
              key={table.id}
              className="absolute left-0 top-0"
              style={{
                width: 0,
                height: 0,
                transform: dragOffset
                  ? `translate(${dragOffset.x}px, ${dragOffset.y}px)`
                  : undefined,
                zIndex: selected ? 40 : 20,
              }}
              onContextMenu={(event) =>
                openContextMenu(event, "table", table.id)
              }
              onDblClick={(event) => handleTableDoubleClick(event, table.id)}
            >
              <TableView
                table={table}
                selected={selected}
                showResizeHandles={
                  toolMode === "resize" || toolMode === "combine"
                }
                guests={room.guests}
                onSelect={(event) => beginTableInteraction(table, event)}
                onSeatClick={onSeatClick}
                onResizeStart={(handle, event) => {
                  if (toolMode !== "resize" && toolMode !== "combine") return;

                  startResize("table", table.id, handle as ResizeHandle, event);
                }}
              />
            </div>
          );
        })}
        {room.texts.map((text) => {
          const selected = selectedTextId === text.id;
          const livePosition =
            liveDrag?.kind === "text" && liveDrag.id === text.id
              ? liveDrag
              : null;
          const dragOffset = livePosition
            ? {
                x: livePosition.x - text.x,
                y: livePosition.y - text.y,
              }
            : null;

          return (
            <div
              key={text.id}
              className="absolute left-0 top-0"
              style={{
                width: 0,
                height: 0,
                transform: dragOffset
                  ? `translate(${dragOffset.x}px, ${dragOffset.y}px)`
                  : undefined,
                zIndex: selected ? 40 : 10,
              }}
              onContextMenu={(event) => openContextMenu(event, "text", text.id)}
              onDblClick={(event) => handleTextDoubleClick(event, text.id)}
            >
              <TextView
                text={text}
                selected={selected}
                showResizeHandles={
                  toolMode === "resize" || toolMode === "combine"
                }
                onSelect={() => onSelectText(text.id)}
                onPointerDown={(event) => handleTextPointerDown(text.id, event)}
                onResizeStart={(handle, event) => {
                  if (toolMode !== "resize" && toolMode !== "combine") return;

                  onSelectText(text.id);
                  startResize("text", text.id, handle, event);
                }}
                onDblClick={(event) => handleTextDoubleClick(event, text.id)}
              />
            </div>
          );
        })}
        {guides.map((guide, index) =>
          guide.axis === "x" ? (
            <div
              key={`guide-x-${index}`}
              className="pointer-events-none absolute top-0 z-200 w-px bg-blue-400/60"
              style={{
                left: guide.position,
                height: room.height,
              }}
            />
          ) : (
            <div
              key={`guide-y-${index}`}
              className="pointer-events-none absolute left-0 z-200 h-px bg-blue-400/60"
              style={{
                top: guide.position,
                width: room.width,
              }}
            />
          ),
        )}
      </div>
      <RoomEditorContextMenu
        contextMenu={contextMenu}
        contextItem={contextItem}
        contextMenuRef={contextMenuRef}
        onRotate={onRotate}
        onCopy={handleCopy}
        onDelete={onDelete}
        onClose={closeContextMenu}
      />
    </div>
  );
}
