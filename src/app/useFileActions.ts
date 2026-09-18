import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

import {
  exportRoomMessagePack,
  importRoomMessagePack,
  saveRoom,
} from "../storage/room";
import { FileSaver } from "../fileSaver";
import type { Room, ToastState } from "../types";
import { cloneRoom, getSafeMapFileName, uint8ArrayToBase64 } from "./helpers";

interface UseFileActionsOptions {
  room: Room | null;
  updateRoom: (
    updater: (current: Room) => Room,
    options?: { history?: boolean },
  ) => void;
  resetEditorState: () => void;
  restoreViewport: (room: Room) => void;
  showToast: (data: ToastState) => void;
}

export function useFileActions({
  room,
  updateRoom,
  resetEditorState,
  restoreViewport,
  showToast,
}: UseFileActionsOptions) {
  const handleImportFile = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    try {
      const fileName = file.name.toLowerCase();
      const isMessagePack =
        fileName.endsWith(".msgpack") ||
        file.type === "application/msgpack" ||
        file.type === "application/octet-stream";

      if (!isMessagePack) {
        showToast({
          type: "error",
          message: "Archivo no válido",
          detail: "Selecciona un archivo .msgpack",
        });

        return;
      }

      const buffer = await file.arrayBuffer();
      if (!buffer.byteLength) throw new Error("El archivo está vacío");

      const data = new Uint8Array(buffer);
      const importedRoom = importRoomMessagePack(data);
      const shouldImport = window.confirm(
        `¿Importar "${file.name}"?\n\nLa sala actual será reemplazada.`,
      );

      if (!shouldImport) return;

      const nextRoom = cloneRoom(importedRoom);

      updateRoom(() => nextRoom, { history: true });
      resetEditorState();
      restoreViewport(nextRoom);
      await saveRoom(nextRoom);

      showToast({
        type: "success",
        message: "Mapa importado correctamente",
        detail: nextRoom.name,
      });
    } catch (error) {
      showToast({
        type: "error",
        message: "No se pudo importar el mapa",
        detail: error instanceof Error ? error.message : "Archivo no válido",
      });
    } finally {
      input.value = "";
    }
  };

  const downloadMap = async () => {
    if (!room) return;

    const fileName = getSafeMapFileName(room.name);
    const data = exportRoomMessagePack(room);

    try {
      const result = await FileSaver.saveFile({
        fileName,
        contentBase64: uint8ArrayToBase64(data),
        mimeType: "application/msgpack",
      });

      showToast({
        type: "success",
        message: "Mapa guardado correctamente",
        detail: result.fileName,
      });
    } catch (error) {
      if (error instanceof Error && error.message === "Cancelado") return;

      showToast({
        type: "error",
        message: "No se pudo guardar el mapa",
        detail: error instanceof Error ? error.message : "Error desconocido",
      });
    }
  };

  const shareMap = async () => {
    if (!room) return;

    try {
      const fileName = getSafeMapFileName(room.name);
      const data = exportRoomMessagePack(room);
      const base64 = uint8ArrayToBase64(data);
      const { uri } = await Filesystem.writeFile({
        path: fileName,
        data: base64,
        directory: Directory.Cache,
        recursive: true,
      });

      await Share.share({
        title: fileName,
        text: "Mapa de Comensales",
        url: uri,
        dialogTitle: "Compartir mapa",
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (message.toLowerCase().includes("cancel")) return;

      showToast({
        type: "error",
        message: "No se pudo compartir el mapa",
        detail: message,
      });
    }
  };

  return {
    handleImportFile,
    downloadMap,
    shareMap,
  };
}
