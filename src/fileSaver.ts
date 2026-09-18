import { registerPlugin } from "@capacitor/core";

export interface FileSaverPlugin {
  saveFile(options: {
    fileName: string;
    contentBase64: string;
    mimeType?: string;
  }): Promise<{
    fileName: string;
  }>;
}

export const FileSaver = registerPlugin<FileSaverPlugin>("FileSaver");
