import type {
  PanPosition,
  Table,
  TextElement,
  Wall as WallType,
} from "../../types";
import type { ResizeHandle } from "../../types";
import { MIN_TEXT_HEIGHT, MIN_TEXT_WIDTH, PAN_MARGIN } from "./constants";

export const clamp = (value: number, min: number, max: number) => {
  if (max < min) return min;

  return Math.max(min, Math.min(value, max));
};
export const normalizeRotation = (rotation: number) => {
  const normalized = rotation % 360;

  return normalized < 0 ? normalized + 360 : normalized;
};
export const isQuarterTurn = (rotation: number) => {
  const value = normalizeRotation(rotation);

  return value === 90 || value === 270;
};
export const getRotatedBounds = (
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
) => {
  const quarterTurn = isQuarterTurn(rotation);
  const boundsWidth = quarterTurn ? height : width;
  const boundsHeight = quarterTurn ? width : height;

  return {
    x: x + (width - boundsWidth) / 2,
    y: y + (height - boundsHeight) / 2,
    width: boundsWidth,
    height: boundsHeight,
  };
};
export const getTableBounds = (table: Table) =>
  getRotatedBounds(table.x, table.y, table.width, table.height, table.rotation);
export const getWallBounds = (wall: WallType) =>
  getRotatedBounds(wall.x, wall.y, wall.width, wall.height, wall.rotation);
export const getTextApproximateBounds = (text: TextElement) =>
  getRotatedBounds(
    text.x,
    text.y,
    Math.max(MIN_TEXT_WIDTH, text.width),
    Math.max(MIN_TEXT_HEIGHT, text.height),
    text.rotation ?? 0,
  );
export const rotatePointToLocal = (x: number, y: number, rotation: number) => {
  const radians = (-normalizeRotation(rotation) * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);

  return {
    x: x * cos - y * sin,
    y: x * sin + y * cos,
  };
};
export const getHandleSigns = (handle: ResizeHandle) => ({
  x: handle.includes("e") ? 1 : handle.includes("w") ? -1 : 0,
  y: handle.includes("s") ? 1 : handle.includes("n") ? -1 : 0,
});
export const getAnchoredResizePosition = (
  startX: number,
  startY: number,
  startWidth: number,
  startHeight: number,
  width: number,
  height: number,
  handle: ResizeHandle,
  rotation: number,
) => {
  let localOffsetX = 0;
  let localOffsetY = 0;

  const startCenterX = startX + startWidth / 2;
  const startCenterY = startY + startHeight / 2;

  if (handle.includes("w")) localOffsetX = (startWidth - width) / 2;
  else if (handle.includes("e")) localOffsetX = (width - startWidth) / 2;

  if (handle.includes("n")) localOffsetY = (startHeight - height) / 2;
  else if (handle.includes("s")) localOffsetY = (height - startHeight) / 2;

  const radians = (rotation * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const centerX = startCenterX + localOffsetX * cos - localOffsetY * sin;
  const centerY = startCenterY + localOffsetX * sin + localOffsetY * cos;

  return { x: centerX - width / 2, y: centerY - height / 2 };
};
export const geometryFitsRoom = (
  x: number,
  y: number,
  width: number,
  height: number,
  rotation: number,
  roomWidth: number,
  roomHeight: number,
  margin: number,
) => {
  const bounds = getRotatedBounds(x, y, width, height, rotation);
  return (
    bounds.x >= margin - 0.001 &&
    bounds.y >= margin - 0.001 &&
    bounds.x + bounds.width <= roomWidth - margin + 0.001 &&
    bounds.y + bounds.height <= roomHeight - margin + 0.001
  );
};
export const fitResizeToRoom = ({
  startX,
  startY,
  startWidth,
  startHeight,
  desiredWidth,
  desiredHeight,
  handle,
  rotation,
  roomWidth,
  roomHeight,
  margin,
  minWidth,
  minHeight,
}: {
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  desiredWidth: number;
  desiredHeight: number;
  handle: ResizeHandle;
  rotation: number;
  roomWidth: number;
  roomHeight: number;
  margin: number;
  minWidth: number;
  minHeight: number;
}) => {
  let width = Math.max(minWidth, desiredWidth);
  let height = Math.max(minHeight, desiredHeight);
  const geometry = (w: number, h: number) => {
    const position = getAnchoredResizePosition(
      startX,
      startY,
      startWidth,
      startHeight,
      w,
      h,
      handle,
      rotation,
    );

    return {
      ...position,
      width: w,
      height: h,
    };
  };
  const fits = (w: number, h: number) => {
    const result = geometry(w, h);
    return geometryFitsRoom(
      result.x,
      result.y,
      result.width,
      result.height,
      rotation,
      roomWidth,
      roomHeight,
      margin,
    );
  };
  if (fits(width, height)) return geometry(width, height);
  let low = 0;
  let high = 1;
  for (let i = 0; i < 24; i += 1) {
    const factor = (low + high) / 2;
    const candidate = startWidth + (width - startWidth) * factor;

    if (fits(candidate, height)) low = factor;
    else high = factor;
  }
  width = Math.max(minWidth, startWidth + (width - startWidth) * low);
  low = 0;
  high = 1;
  for (let i = 0; i < 24; i += 1) {
    const factor = (low + high) / 2;
    const candidate = startHeight + (height - startHeight) * factor;

    if (fits(width, candidate)) low = factor;
    else high = factor;
  }
  height = Math.max(minHeight, startHeight + (height - startHeight) * low);
  if (!fits(width, height)) {
    width = startWidth;
    height = startHeight;
  }

  return geometry(width, height);
};
export const constrainPan = (
  pan: PanPosition,
  zoom: number,
  roomWidth: number,
  roomHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): PanPosition => {
  if (
    !Number.isFinite(pan.x) ||
    !Number.isFinite(pan.y) ||
    !Number.isFinite(zoom) ||
    zoom <= 0 ||
    viewportWidth <= 0 ||
    viewportHeight <= 0
  )
    return { x: 0, y: 0 };

  let minX: number;
  let maxX: number;
  let minY: number;
  let maxY: number;

  const scaledWidth = roomWidth * zoom;
  const scaledHeight = roomHeight * zoom;

  if (scaledWidth <= viewportWidth) {
    const centeredX = (viewportWidth - scaledWidth) / 2;
    minX = centeredX - PAN_MARGIN;
    maxX = centeredX + PAN_MARGIN;
  } else {
    minX = viewportWidth - scaledWidth - PAN_MARGIN;
    maxX = PAN_MARGIN;
  }

  if (scaledHeight <= viewportHeight) {
    const centeredY = (viewportHeight - scaledHeight) / 2;
    minY = centeredY - PAN_MARGIN;
    maxY = centeredY + PAN_MARGIN;
  } else {
    minY = viewportHeight - scaledHeight - PAN_MARGIN;
    maxY = PAN_MARGIN;
  }

  return { x: clamp(pan.x, minX, maxX), y: clamp(pan.y, minY, maxY) };
};
