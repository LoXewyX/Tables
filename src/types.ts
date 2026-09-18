export type StateSetter<T> = (value: T | ((current: T) => T)) => void;
export type DirectionKind = "left" | "right";
export type ToolMode = "select" | "resize" | "combine";
export type SelectionKind = "table" | "wall" | "text";
export type ResizeHandle = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";
export type CardinalResizeHandle = "n" | "s" | "e" | "w";
export type TableKind = "round" | "square";
export type WallKind = "wall" | "door";
export type Rotation = 0 | 90 | 180 | 270;
export type TextHorizontalAlign = "left" | "center" | "right";
export type TextVerticalAlign = "top" | "center" | "bottom";
export type TextSize = "sm" | "md" | "lg" | "xl";
export type TextShadowSize = "sm" | "md" | "lg";
export type RoomIconName =
  | "users"
  | "utensils"
  | "wine"
  | "martini"
  | "party"
  | "music"
  | "building"
  | "chef"
  | "heart"
  | "star";
export interface RoomIconOption {
  id: RoomIconName;
  label: string;
}
export const ROOM_ICONS: RoomIconOption[] = [
  { id: "users", label: "Personas" },
  { id: "utensils", label: "Restaurante" },
  { id: "wine", label: "Vino" },
  { id: "martini", label: "Bar" },
  { id: "party", label: "Evento" },
  { id: "music", label: "Música" },
  { id: "building", label: "Sala" },
  { id: "chef", label: "Cocina" },
  { id: "heart", label: "Especial" },
  { id: "star", label: "Favorito" },
];
export interface TextElement {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: Rotation;
  size: TextSize;
  horizontalAlign: TextHorizontalAlign;
  verticalAlign: TextVerticalAlign;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  color: string;
  shadow: boolean;
  shadowSize: TextShadowSize;
  shadowColor: string;
}
export interface Guest {
  id: string;
  name: string;
}
export interface Seat {
  id: string;
  personId: string | null;
  description: string;
}
export interface Table {
  id: string;
  number: number;
  name: string;
  kind: TableKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: Rotation;
  seats: Seat[];
}
export interface Wall {
  id: string;
  kind: WallKind;
  doorSide: DirectionKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: Rotation;
  color: string;
}
export interface RoomViewport {
  x: number;
  y: number;
  zoom: number;
}
export interface Room {
  id: string;
  name: string;
  icon: RoomIconName;
  width: number;
  height: number;
  tables: Table[];
  walls: Wall[];
  texts: TextElement[];
  guests: Guest[];
  viewport: RoomViewport | null;
}
export type PanPosition = {
  x: number;
  y: number;
};
export type TablePosition = {
  id: string;
  x: number;
  y: number;
};
export type ToastState = {
  type: "success" | "error" | "info";
  message: string;
  detail?: string;
};
export type PendingRoom = {
  name: string;
  width: number;
  height: number;
  icon: RoomIconName;
};
export type PropertyNavigation =
  | { type: "room" }
  | { type: "table"; tableId: string }
  | { type: "seat"; tableId: string; seatId: string }
  | { type: "wall"; wallId: string }
  | { type: "text"; textId: string };
