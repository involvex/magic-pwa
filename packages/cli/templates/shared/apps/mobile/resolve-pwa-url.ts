import { Platform } from "react-native";
import Constants from "expo-constants";

/**
 * Map localhost / 127.0.0.1 to something the Android runtime can reach.
 * - Emulator → 10.0.2.2 (host loopback)
 * - Physical device / Expo Go → LAN IP from Expo's packager hostUri
 */
export function resolvePwaUrl(configured: string | null | undefined): string | null {
  if (!configured) return null;

  let url: URL;
  try {
    url = new URL(configured);
  } catch {
    return configured;
  }

  const loopback = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (!loopback || Platform.OS !== "android") {
    return configured;
  }

  const isDevice = Constants.isDevice !== false;
  if (!isDevice) {
    url.hostname = "10.0.2.2";
    return url.toString();
  }

  const hostUri =
    Constants.expoConfig?.hostUri ??
    // Expo Go / legacy manifests
    (Constants as { manifest?: { debuggerHost?: string } }).manifest?.debuggerHost ??
    null;

  if (hostUri) {
    const lanHost = hostUri.split(":")[0]?.trim();
    if (lanHost && lanHost !== "localhost" && lanHost !== "127.0.0.1") {
      url.hostname = lanHost;
      return url.toString();
    }
  }

  return configured;
}

export function urlModeHelp(configured: string | null | undefined, resolved: string | null): string {
  const cfg = configured ?? "(no url)";
  const lines = [
    `Configured: ${cfg}`,
    resolved && resolved !== cfg ? `Resolved: ${resolved}` : null,
    "1. Keep bun run dev:web running (listens on all interfaces).",
    "2. Emulator: localhost is rewritten to 10.0.2.2 automatically.",
    "3. Physical device: same Wi‑Fi as the PC; Expo supplies the LAN IP when possible.",
    "4. Or set android.url to http://<your-lan-ip>:5173 in magic-pwa.config.ts.",
  ];
  return lines.filter(Boolean).join("\n");
}
