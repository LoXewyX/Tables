import type { Room, Seat } from "../types";
import { MAX_ZOOM, MIN_ZOOM } from "./constants";

export const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, max));
export const clampZoom = (value: number): number =>
  clamp(value, MIN_ZOOM, MAX_ZOOM);
export const createId = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
export const createSeat = (): Seat => ({
  id: createId(),
  personId: null,
  description: "",
});
export const createInitialRoom = (): Room => ({
  id: createId(),
  name: "Sala",
  icon: "users",
  width: 1200,
  height: 800,
  tables: [],
  walls: [],
  texts: [],
  guests: [],
  viewport: null,
});
export const cloneRoom = (room: Room): Room => structuredClone(room);
export const getSafeMapFileName = (name: string): string => {
  const safeName =
    name
      .trim()
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "_")
      .replace(/\s+/g, "_") || "sala";

  return `${safeName}.msgpack`;
};
export const uint8ArrayToBase64 = (data: Uint8Array): string => {
  let binary = "";

  const chunkSize = 0x8000;

  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.subarray(i, Math.min(i + chunkSize, data.length));

    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
};
export const getRotatedBounds = (
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
) => {
  const quarterTurn = rotation === 90 || rotation === 270;
  const boundsWidth = quarterTurn ? height : width;
  const boundsHeight = quarterTurn ? width : height;

  return {
    x: x + (width - boundsWidth) / 2,
    y: y + (height - boundsHeight) / 2,
    width: boundsWidth,
    height: boundsHeight,
  };
};
