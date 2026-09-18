import { decode, encode } from "@msgpack/msgpack";

import type {
  DirectionKind,
  Guest,
  Room,
  RoomIconName,
  RoomViewport,
  Rotation,
  Seat,
  Table,
  TableKind,
  TextElement,
  TextHorizontalAlign,
  TextShadowSize,
  TextSize,
  TextVerticalAlign,
  Wall,
} from "../types";

const ROOM_KEY = "tables.room";

export const EXPORT_VERSION = 1;

const DEFAULT_ROOM_WIDTH = 1200;
const DEFAULT_ROOM_HEIGHT = 800;

const DEFAULT_TABLE_SIZE = 180;

const DEFAULT_WALL_WIDTH = 200;
const DEFAULT_WALL_HEIGHT = 20;

const DEFAULT_DOOR_SIZE = 100;

const MIN_ROOM_SIZE = 200;
const MIN_TABLE_SIZE = 60;
const MIN_WALL_SIZE = 20;
const MIN_DOOR_SIZE = 60;

const MIN_ZOOM = 0.125;
const MAX_ZOOM = 2;

const TEXT_DEFAULT_MARGIN = 24;

/*
 * ==========================================================
 * TIPOS DE DATOS ALMACENADOS
 * ==========================================================
 */

interface StoredRoom {
  id?: string;
  name?: string;
  icon?: RoomIconName;

  width?: number;
  height?: number;

  tables?: StoredTable[];
  walls?: StoredWall[];
  texts?: StoredText[];
  guests?: StoredGuest[];

  viewport?: RoomViewport | null;
}

interface StoredTable {
  id?: string;
  number?: number;
  name?: string;
  kind?: TableKind;

  x?: number;
  y?: number;

  width?: number;
  height?: number;

  /*
   * Formato antiguo.
   */
  size?: number;

  rotation?: Rotation;
  seats?: StoredSeat[];
}

interface StoredWall {
  id?: string;
  kind?: Wall["kind"];
  doorSide?: DirectionKind;

  x?: number;
  y?: number;

  width?: number;
  height?: number;

  rotation?: Rotation;
  color?: string;
}

interface StoredText {
  id?: string;
  text?: string;

  x?: number;
  y?: number;

  width?: number;
  height?: number;

  rotation?: Rotation;

  size?: TextSize;

  bold?: boolean;
  italic?: boolean;
  underline?: boolean;

  color?: string;

  horizontalAlign?: TextHorizontalAlign;
  verticalAlign?: TextVerticalAlign;

  shadow?: boolean;
  shadowSize?: TextShadowSize;
  shadowColor?: string;
}

interface StoredGuest {
  id?: string;
  name?: string;
}

interface StoredSeat {
  id?: string;
  personId?: string | null;
}

/*
 * ==========================================================
 * HELPERS
 * ==========================================================
 */

const createId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const clamp = (value: number, min: number, max: number) => {
  if (max < min) {
    return min;
  }

  return Math.max(min, Math.min(value, max));
};

const clampZoom = (value: number) => clamp(value, MIN_ZOOM, MAX_ZOOM);

const positiveOr = (value: number | undefined, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : fallback;

const normalizeRotation = (value: Rotation | number | undefined): Rotation => {
  if (value === 0 || value === 90 || value === 180 || value === 270) {
    return value;
  }

  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 0;
  }

  const normalized = ((value % 360) + 360) % 360;

  if (normalized === 90) {
    return 90;
  }

  if (normalized === 180) {
    return 180;
  }

  if (normalized === 270) {
    return 270;
  }

  return 0;
};

/*
 * ==========================================================
 * TEXT NORMALIZATION
 * ==========================================================
 */

const normalizeTextSize = (value: TextSize | string | undefined): TextSize => {
  switch (value) {
    case "sm":
    case "small":
      return "sm";

    case "lg":
    case "large":
      return "lg";

    case "xl":
      return "xl";

    case "md":
    case "medium":
    default:
      return "md";
  }
};

const normalizeTextShadowSize = (
  value: TextShadowSize | string | undefined,
): TextShadowSize => {
  switch (value) {
    case "sm":
    case "small":
      return "sm";

    case "lg":
    case "large":
      return "lg";

    case "md":
    case "medium":
    default:
      return "md";
  }
};

/*
 * ==========================================================
 * VIEWPORT
 * ==========================================================
 */

const normalizeViewport = (
  value: RoomViewport | null | undefined,
): RoomViewport | null => {
  if (
    !value ||
    typeof value.x !== "number" ||
    typeof value.y !== "number" ||
    typeof value.zoom !== "number"
  ) {
    return null;
  }

  return {
    x: value.x,
    y: value.y,
    zoom: clampZoom(value.zoom),
  };
};

/*
 * ==========================================================
 * SEATS
 * ==========================================================
 */

const normalizeSeat = (value: unknown): Seat => {
  const source =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};

  return {
    id:
      typeof source.id === "string" && source.id.trim()
        ? source.id
        : createId(),
    personId: typeof source.personId === "string" ? source.personId : null,
    description:
      typeof source.description === "string" ? source.description : "",
  };
};

const normalizeSeats = (value: StoredSeat[] | undefined): Seat[] =>
  Array.isArray(value) ? value.map(normalizeSeat) : [];

/*
 * ==========================================================
 * GUESTS
 * ==========================================================
 */

const normalizeGuest = (value: StoredGuest): Guest | null => {
  const name = typeof value.name === "string" ? value.name.trim() : "";

  if (!name) {
    return null;
  }

  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : createId(),

    name,
  };
};

const normalizeGuests = (value: StoredGuest[] | undefined): Guest[] =>
  Array.isArray(value)
    ? value
        .map(normalizeGuest)
        .filter((guest): guest is Guest => guest !== null)
    : [];

/*
 * ==========================================================
 * TABLES
 * ==========================================================
 */

const normalizeTable = (
  value: StoredTable,
  fallbackNumber: number,
  roomWidth: number,
  roomHeight: number,
): Table => {
  const kind =
    value.kind === "round" || value.kind === "square" ? value.kind : "square";

  const width = Math.max(
    MIN_TABLE_SIZE,
    positiveOr(value.width ?? value.size, DEFAULT_TABLE_SIZE),
  );

  const height = Math.max(
    MIN_TABLE_SIZE,
    positiveOr(value.height ?? value.size, DEFAULT_TABLE_SIZE),
  );

  const normalizedWidth = kind === "round" ? Math.min(width, height) : width;

  const normalizedHeight = kind === "round" ? Math.min(width, height) : height;

  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : createId(),

    number:
      typeof value.number === "number" && value.number > 0
        ? Math.trunc(value.number)
        : fallbackNumber,

    name:
      typeof value.name === "string" && value.name.trim()
        ? value.name
        : `Mesa ${fallbackNumber}`,

    kind,

    x:
      typeof value.x === "number"
        ? value.x
        : Math.max(0, (roomWidth - normalizedWidth) / 2),

    y:
      typeof value.y === "number"
        ? value.y
        : Math.max(0, (roomHeight - normalizedHeight) / 2),

    width: normalizedWidth,
    height: normalizedHeight,

    rotation: normalizeRotation(value.rotation),

    seats: normalizeSeats(value.seats),
  };
};

const normalizeTables = (
  value: StoredTable[] | undefined,
  roomWidth: number,
  roomHeight: number,
): Table[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  const usedNumbers = new Set<number>();

  const tables: Table[] = [];

  let nextNumber = 1;

  for (const item of value) {
    while (usedNumbers.has(nextNumber)) {
      nextNumber++;
    }

    const table = normalizeTable(item, nextNumber, roomWidth, roomHeight);

    let number = table.number;

    if (usedNumbers.has(number)) {
      number = nextNumber;

      while (usedNumbers.has(number)) {
        number++;
      }
    }

    const normalized =
      number === table.number
        ? table
        : {
            ...table,
            number,
            name: table.name.startsWith("Mesa ")
              ? `Mesa ${number}`
              : table.name,
          };

    usedNumbers.add(number);

    tables.push(normalized);

    nextNumber = number + 1;
  }

  return tables;
};

/*
 * ==========================================================
 * WALLS
 * ==========================================================
 */

const normalizeWall = (
  value: StoredWall,
  roomWidth: number,
  roomHeight: number,
): Wall => {
  const kind =
    value.kind === "wall" || value.kind === "door" ? value.kind : "wall";

  if (kind === "door") {
    const maxSize = Math.max(MIN_DOOR_SIZE, Math.min(roomWidth, roomHeight));

    const size = clamp(
      positiveOr(value.width ?? value.height, DEFAULT_DOOR_SIZE),
      MIN_DOOR_SIZE,
      maxSize,
    );

    return {
      id:
        typeof value.id === "string" && value.id.trim() ? value.id : createId(),

      kind: "door",

      doorSide:
        value.doorSide === "left" || value.doorSide === "right"
          ? value.doorSide
          : "left",

      x:
        typeof value.x === "number"
          ? value.x
          : Math.max(0, (roomWidth - size) / 2),

      y:
        typeof value.y === "number"
          ? value.y
          : Math.max(0, (roomHeight - size) / 2),

      width: size,
      height: size,

      rotation: normalizeRotation(value.rotation),

      color: typeof value.color === "string" ? value.color : "#475569",
    };
  }

  const width = Math.max(
    MIN_WALL_SIZE,
    positiveOr(value.width, DEFAULT_WALL_WIDTH),
  );

  const height = Math.max(
    MIN_WALL_SIZE,
    positiveOr(value.height, DEFAULT_WALL_HEIGHT),
  );

  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : createId(),

    kind: "wall",

    doorSide:
      value.doorSide === "left" || value.doorSide === "right"
        ? value.doorSide
        : "left",

    x:
      typeof value.x === "number"
        ? value.x
        : Math.max(0, (roomWidth - width) / 2),

    y:
      typeof value.y === "number"
        ? value.y
        : Math.max(0, (roomHeight - height) / 2),

    width,
    height,

    rotation: normalizeRotation(value.rotation),

    color: typeof value.color === "string" ? value.color : "#475569",
  };
};

const normalizeWalls = (
  value: StoredWall[] | undefined,
  roomWidth: number,
  roomHeight: number,
): Wall[] =>
  Array.isArray(value)
    ? value.map((item) => normalizeWall(item, roomWidth, roomHeight))
    : [];

/*
 * ==========================================================
 * TEXTS
 * ==========================================================
 */

const normalizeText = (
  value: StoredText,
  roomWidth: number,
  roomHeight: number,
): TextElement => {
  const width = isFiniteNumber(value.width) ? Math.max(20, value.width) : 120;

  const height = isFiniteNumber(value.height) ? Math.max(20, value.height) : 48;

  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : createId(),

    text: typeof value.text === "string" ? value.text : "Texto",

    x:
      typeof value.x === "number"
        ? value.x
        : Math.max(TEXT_DEFAULT_MARGIN, roomWidth / 2 - width / 2),

    y:
      typeof value.y === "number"
        ? value.y
        : Math.max(TEXT_DEFAULT_MARGIN, roomHeight / 2 - height / 2),

    width,
    height,

    rotation: normalizeRotation(value.rotation),

    size: normalizeTextSize(value.size),

    bold: typeof value.bold === "boolean" ? value.bold : false,

    italic: typeof value.italic === "boolean" ? value.italic : false,

    underline: typeof value.underline === "boolean" ? value.underline : false,

    color: typeof value.color === "string" ? value.color : "#0f172a",

    horizontalAlign:
      value.horizontalAlign === "left" ||
      value.horizontalAlign === "center" ||
      value.horizontalAlign === "right"
        ? value.horizontalAlign
        : "center",

    verticalAlign:
      value.verticalAlign === "top" ||
      value.verticalAlign === "center" ||
      value.verticalAlign === "bottom"
        ? value.verticalAlign
        : "center",

    shadow: typeof value.shadow === "boolean" ? value.shadow : false,

    shadowSize: normalizeTextShadowSize(value.shadowSize),

    shadowColor:
      typeof value.shadowColor === "string" ? value.shadowColor : "#000000",
  };
};

const normalizeTexts = (
  value: StoredText[] | undefined,
  roomWidth: number,
  roomHeight: number,
): TextElement[] =>
  Array.isArray(value)
    ? value.map((item) => normalizeText(item, roomWidth, roomHeight))
    : [];

/*
 * ==========================================================
 * ROOM
 * ==========================================================
 */

const normalizeRoom = (value: StoredRoom): Room => {
  const width = Math.max(
    MIN_ROOM_SIZE,
    typeof value.width === "number" ? value.width : DEFAULT_ROOM_WIDTH,
  );

  const height = Math.max(
    MIN_ROOM_SIZE,
    typeof value.height === "number" ? value.height : DEFAULT_ROOM_HEIGHT,
  );

  return {
    id: typeof value.id === "string" && value.id.trim() ? value.id : createId(),

    name:
      typeof value.name === "string" && value.name.trim() ? value.name : "Sala",

    icon:
      value.icon &&
      [
        "users",
        "utensils",
        "wine",
        "martini",
        "party",
        "music",
        "building",
        "chef",
        "heart",
        "star",
      ].includes(value.icon)
        ? value.icon
        : "users",

    width,
    height,

    tables: normalizeTables(value.tables, width, height),

    walls: normalizeWalls(value.walls, width, height),

    texts: normalizeTexts(value.texts, width, height),

    guests: normalizeGuests(value.guests),

    viewport: normalizeViewport(value.viewport),
  };
};

/*
 * ==========================================================
 * MESSAGEPACK
 * ==========================================================
 */

export function encodeRoom(room: Room): Uint8Array {
  return encode({
    version: EXPORT_VERSION,
    room,
  });
}

export function decodeRoom(data: Uint8Array): Room {
  try {
    const decoded = decode(data);

    if (!decoded || typeof decoded !== "object") {
      throw new Error("Los datos no contienen un mapa válido.");
    }

    const value = decoded as {
      version?: unknown;
      room?: StoredRoom;
    };

    /*
     * Formato exportado:
     *
     * {
     *   version: 2,
     *   room: { ... }
     * }
     */
    if (value.room && typeof value.room === "object") {
      return normalizeRoom(value.room);
    }

    /*
     * También aceptamos directamente:
     *
     * {
     *   id,
     *   name,
     *   tables,
     *   ...
     * }
     *
     * Esto facilita futuras migraciones.
     */
    return normalizeRoom(decoded as StoredRoom);
  } catch (error) {
    console.error("Error decodificando MessagePack:", error);

    throw new Error("El archivo no contiene un mapa válido.");
  }
}

/*
 * ==========================================================
 * BASE64
 * ==========================================================
 *
 * localStorage solo admite strings.
 *
 * MessagePack -> Uint8Array -> Base64
 *
 * Esto permite seguir usando localStorage sin convertir
 * el contenido interno a JSON.
 */

function uint8ArrayToBase64(data: Uint8Array): string {
  let binary = "";

  const chunkSize = 0x8000;

  for (let i = 0; i < data.length; i += chunkSize) {
    const chunk = data.subarray(i, Math.min(i + chunkSize, data.length));

    binary += String.fromCharCode(...chunk);
  }

  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const data = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    data[i] = binary.charCodeAt(i);
  }

  return data;
}

/*
 * ==========================================================
 * LOCAL STORAGE
 * ==========================================================
 */

export async function saveRoom(room: Room): Promise<void> {
  const encoded = encodeRoom(room);

  const base64 = uint8ArrayToBase64(encoded);

  localStorage.setItem(ROOM_KEY, base64);
}

export async function loadRoom(): Promise<Room | null> {
  try {
    const value = localStorage.getItem(ROOM_KEY);

    if (!value) {
      return null;
    }

    /*
     * Primero intentamos MessagePack.
     */
    try {
      const data = base64ToUint8Array(value);

      return decodeRoom(data);
    } catch {
      /*
       * Compatibilidad con la versión anterior:
       *
       * localStorage contenía JSON directamente.
       *
       * Lo cargamos y lo migramos automáticamente
       * a MessagePack.
       */
      try {
        const storedRoom = parseStoredRoom(value);

        const room = normalizeRoom(storedRoom);

        await saveRoom(room);

        return room;
      } catch {
        throw new Error("Los datos guardados no son válidos.");
      }
    }
  } catch (error) {
    console.error("Error cargando la sala:", error);

    return null;
  }
}

/*
 * ==========================================================
 * EXPORT MESSAGEPACK
 * ==========================================================
 */

export function exportRoomMessagePack(room: Room): Uint8Array {
  return encodeRoom(room);
}

/*
 * ==========================================================
 * IMPORT MESSAGEPACK
 * ==========================================================
 */

export function importRoomMessagePack(data: Uint8Array): Room {
  return decodeRoom(data);
}

/*
 * ==========================================================
 * JSON — COMPATIBILIDAD
 * ==========================================================
 *
 * Se mantienen estas funciones para poder importar/exportar
 * mapas JSON antiguos.
 */

export function exportRoomJson(room: Room): string {
  return JSON.stringify(
    {
      version: EXPORT_VERSION,
      room,
    },
    null,
    2,
  );
}

export function importRoomJson(json: string): Room {
  const parsed = JSON.parse(json) as StoredRoom | { room?: StoredRoom };

  if (!parsed || typeof parsed !== "object") {
    throw new Error("El JSON no contiene un mapa válido.");
  }

  const storedRoom = "room" in parsed && parsed.room ? parsed.room : parsed;

  return normalizeRoom(storedRoom as StoredRoom);
}

/*
 * ==========================================================
 * JSON PARSER — COMPATIBILIDAD LOCAL STORAGE
 * ==========================================================
 */

const parseStoredRoom = (value: string): StoredRoom => {
  const parsed = JSON.parse(value) as StoredRoom | { room?: StoredRoom };

  if (parsed && typeof parsed === "object" && "room" in parsed && parsed.room) {
    return parsed.room;
  }

  return parsed as StoredRoom;
};

/*
 * ==========================================================
 * NUMBER HELPER
 * ==========================================================
 */

function isFiniteNumber(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}
