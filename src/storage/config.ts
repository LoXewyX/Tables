import type { ToolMode } from "../types";

const APP_SETTINGS_KEY = "tables.app-settings";

type AppSettings = {
  defaultToolMode: ToolMode;
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  defaultToolMode: "select",
};

export const loadAppSettings = (): AppSettings => {
  try {
    const raw = localStorage.getItem(APP_SETTINGS_KEY);

    if (!raw) {
      return DEFAULT_APP_SETTINGS;
    }

    const parsed = JSON.parse(raw) as Partial<AppSettings>;

    const defaultToolMode =
      parsed.defaultToolMode === "select" ||
      parsed.defaultToolMode === "resize" ||
      parsed.defaultToolMode === "combine"
        ? parsed.defaultToolMode
        : DEFAULT_APP_SETTINGS.defaultToolMode;

    return {
      defaultToolMode,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
};

export const saveAppSettings = (settings: AppSettings) => {
  try {
    localStorage.setItem(APP_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("Error guardando preferencias de la aplicación:", error);
  }
};
