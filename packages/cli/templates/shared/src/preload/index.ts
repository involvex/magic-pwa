import { contextBridge, ipcRenderer } from "electron";

export type MagicDesktopApi = {
  getAppVersion: () => Promise<string>;
  minimize: () => Promise<void>;
  openExternal: (url: string) => Promise<boolean>;
};

const api: MagicDesktopApi = {
  getAppVersion: () => ipcRenderer.invoke("app:getVersion"),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  openExternal: (url: string) => ipcRenderer.invoke("shell:openExternal", url),
};

contextBridge.exposeInMainWorld("magicDesktop", api);
