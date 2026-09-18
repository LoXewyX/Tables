import type {
  DirectionKind,
  PanPosition,
  ResizeHandle,
  Room,
  SelectionKind,
  Table,
  TablePosition,
  TextElement,
  ToolMode,
  Wall,
} from "../../types";

export interface RoomEditorProps {
  room: Room;
  zoom: number;
  pan: PanPosition;
  toolMode: ToolMode;
  selectedTableIds: string[];
  selectedWallId: string | null;
  selectedTextId: string | null;
  onViewportChange: (pan: PanPosition, zoom: number) => void;
  onSelect: (tableId: string, multi?: boolean) => void;
  onSelectWall: (wallId: string) => void;
  onSelectText: (textId: string) => void;
  onClearSelection: () => void;
  onMoveTables: (positions: TablePosition[]) => void;
  onResizeTable: (
    tableId: string,
    width: number,
    height: number,
    x?: number,
    y?: number,
  ) => void;
  onMoveWall: (wallId: string, x: number, y: number) => void;
  onResizeWall: (
    wallId: string,
    width: number,
    height: number,
    x?: number,
    y?: number,
  ) => void;
  onMoveText: (textId: string, x: number, y: number) => void;
  onTextChange: (textId: string, patch: Partial<TextElement>) => void;
  onRotate: (kind: SelectionKind, id: string, direction: DirectionKind) => void;
  onSeatClick: (tableId: string, seatId: string) => void;
  onDelete: (kind: SelectionKind, id: string) => void;
  onCopy: (kind: SelectionKind, id: string) => void;
  onOpenProperties: (kind: SelectionKind, id: string) => void;
  focusTableId?: string | null;
}
export type DragState =
  | {
      kind: "table";
      id: string;
      startPointerX: number;
      startPointerY: number;
      startPanX: number;
      startPanY: number;
      startZoom: number;
      tables: TablePosition[];
    }
  | {
      kind: "wall" | "text";
      id: string;
      startPointerX: number;
      startPointerY: number;
      startPanX: number;
      startPanY: number;
      startZoom: number;
      startX: number;
      startY: number;
    };
export type ResizeState = {
  kind: SelectionKind;
  id: string;
  handle: ResizeHandle;
  startPointerX: number;
  startPointerY: number;
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  rotation: number;
};
export type LiveDrag =
  | {
      kind: "table";
      positions: TablePosition[];
    }
  | {
      kind: "wall" | "text";
      id: string;
      x: number;
      y: number;
    }
  | null;
export type ContextMenuState = {
  x: number;
  y: number;
  kind: SelectionKind;
  id: string;
};
export type Guide = {
  axis: "x" | "y";
  position: number;
};
export type ContextItem =
  | { kind: "table"; item: Table }
  | { kind: "wall"; item: Wall }
  | { kind: "text"; item: TextElement };
export type RoomEditorPanState = PanPosition;
