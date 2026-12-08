import { useEffect, useState } from "react";

interface ElectronAPI {
  showNotification: (title: string, body: string) => void;
  getConfig: () => Promise<any>;
  setConfig: (data: any) => Promise<void>;
  clearConfig: () => Promise<void>;
  getDesktopSources: () => Promise<any[]>;
  setShareSource: (id: string) => Promise<void>;
  getOpenWindows: () => Promise<any[]>;
  injectInput: (input: any) => Promise<void>;
  openMiniChat: () => Promise<void>;
  closeMiniChat: () => Promise<void>;
  showMainFromMini: () => Promise<void>;
  authenticateHeadquarters: (username: string, password: string, hq: string) => Promise<any>;
  clearDesktopAuth: () => Promise<void>;
  turnOffVirtualOffice: () => Promise<void>;
  checkForUpdates: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  installUpdate: () => Promise<void>;
  onUpdaterEvent: (callback: (data: any) => void) => void;
  getClientStats: () => Promise<any>;
  hasNativeControlSupport: () => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export function useElectron() {
  const [isElectron, setIsElectron] = useState(false);

  useEffect(() => {
    setIsElectron(!!window.electronAPI);
  }, []);

  return { isElectron, electronAPI: window.electronAPI };
}

export function useDesktopSources() {
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchSources = async () => {
    if (!window.electronAPI) return;
    setLoading(true);
    try {
      const sources = await window.electronAPI.getDesktopSources();
      setSources(sources);
    } catch (err) {
      console.error("Failed to get desktop sources:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSources();
  }, []);

  return { sources, loading, refetch: fetchSources };
}

export function useConfig() {
  const [config, setConfigState] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fetchConfig = async () => {
    if (!window.electronAPI) return;
    setLoading(true);
    try {
      const config = await window.electronAPI.getConfig();
      setConfigState(config);
    } catch (err) {
      console.error("Failed to get config:", err);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async (data: any) => {
    if (!window.electronAPI) return;
    await window.electronAPI.setConfig(data);
    setConfigState(data);
  };

  const clearConfig = async () => {
    if (!window.electronAPI) return;
    await window.electronAPI.clearConfig();
    setConfigState(null);
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  return { config, loading, saveConfig, clearConfig, refetch: fetchConfig };
}
