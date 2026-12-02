import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  Platform,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import * as FileSystem from "expo-file-system";
import config from "./magic.config.json";

type BridgeMessage =
  | { type: "READY"; payload?: { userAgent?: string } }
  | { type: "HAPTIC"; payload?: "light" | "medium" | "heavy" | "success" }
  | { type: "OPEN_EXTERNAL"; payload?: { url?: string } }
  | { type: "TOAST"; payload?: { message?: string } };

type StaticServerModule = {
  default: new (
    port: number,
    root: string,
    opts?: { localOnly?: boolean },
  ) => {
    start: () => Promise<string>;
    stop: () => Promise<void>;
  };
};

function parseBridgeMessage(raw: string): BridgeMessage | null {
  try {
    const parsed = JSON.parse(raw) as BridgeMessage;
    if (parsed && typeof parsed === "object" && typeof parsed.type === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function prepareBundleRoot(): Promise<string | null> {
  try {
    // `magic-pwa build android` copies dist/web → expo-android/web-dist,
    // then native packaging / a post-copy step should place files under
    // documentDirectory/web-dist for the loopback static server.
    const dest = `${FileSystem.documentDirectory}web-dist`;
    const index = await FileSystem.getInfoAsync(`${dest}/index.html`);
    if (index.exists) return dest;
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const serverRef = useRef<{ stop: () => Promise<void> } | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [sourceUri, setSourceUri] = useState<string | null>(
    config.mode === "url" && config.url ? config.url : null,
  );

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      if (config.mode === "url" && config.url) {
        if (!cancelled) setSourceUri(config.url);
        return;
      }

      const root = await prepareBundleRoot();
      if (root) {
        try {
          // Dynamic import so URL-mode / Expo Go does not crash when native module is missing
          const mod = (await import(
            "@dr.pogodin/react-native-static-server"
          )) as StaticServerModule;
          const Server = mod.default;
          const server = new Server(8791, root, { localOnly: true });
          const url = await server.start();
          serverRef.current = server;
          const localhostUrl = url.replace("127.0.0.1", "localhost");
          if (!cancelled) setSourceUri(localhostUrl);
          return;
        } catch {
          // fall through to android_asset
        }
      }

      // Packaged by magic-pwa build android after prebuild
      if (!cancelled) {
        setSourceUri("file:///android_asset/web-dist/index.html");
      }
    }

    void boot();

    return () => {
      cancelled = true;
      void serverRef.current?.stop();
    };
  }, []);

  const sendToPwa = useCallback((event: string, data?: unknown) => {
    const jsPayload = JSON.stringify({ event, data });
    webViewRef.current?.injectJavaScript(`
      window.dispatchEvent(new CustomEvent('magic-pwa:native', { detail: ${jsPayload} }));
      true;
    `);
  }, []);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (hasError) {
        setHasError(false);
        webViewRef.current?.reload();
        return true;
      }
      if (canGoBack) {
        webViewRef.current?.goBack();
        return true;
      }
      sendToPwa("back-pressed");
      return false;
    });

    return () => sub.remove();
  }, [canGoBack, hasError, sendToPwa]);

  const handleHaptic = async (
    style: "light" | "medium" | "heavy" | "success" = "light",
  ) => {
    if (!config.enableHaptics) return;
    try {
      if (style === "success") {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return;
      }
      const impactMap = {
        light: Haptics.ImpactFeedbackStyle.Light,
        medium: Haptics.ImpactFeedbackStyle.Medium,
        heavy: Haptics.ImpactFeedbackStyle.Heavy,
      } as const;
      await Haptics.impactAsync(impactMap[style]);
    } catch {
      // ignore
    }
  };

  const handleMessage = async (event: WebViewMessageEvent) => {
    const msg = parseBridgeMessage(event.nativeEvent.data);
    if (!msg) return;

    switch (msg.type) {
      case "READY":
        sendToPwa("bridge-ready", {
          platform: "expo-android",
          appId: config.appId,
          version: config.version,
        });
        break;
      case "HAPTIC":
        await handleHaptic(msg.payload);
        break;
      case "OPEN_EXTERNAL": {
        const url = msg.payload?.url;
        if (url && /^https?:\/\//i.test(url)) {
          await Linking.openURL(url);
        }
        break;
      }
      case "TOAST":
        if (msg.payload?.message) {
          Alert.alert(config.name, msg.payload.message);
        }
        break;
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: config.backgroundColor }]}>
      <StatusBar style={config.statusBarStyle as "auto" | "light" | "dark"} />

      {hasError || !sourceUri ? (
        <View style={styles.fallback}>
          <Text style={styles.fallbackTitle}>
            {config.mode === "bundle"
              ? "Bundle not ready"
              : "Connection failed"}
          </Text>
          <Text style={styles.fallbackText}>
            {config.mode === "bundle"
              ? "Run magic-pwa build android, then open a Dev Client (Expo Go cannot host the local static server)."
              : "The app could not load the configured URL."}
          </Text>
          <TouchableOpacity
            style={styles.button}
            onPress={() => {
              setHasError(false);
              if (config.mode === "url" && config.url) setSourceUri(config.url);
              webViewRef.current?.reload();
            }}
          >
            <Text style={styles.buttonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ uri: sourceUri }}
          style={styles.webview}
          javaScriptEnabled
          domStorageEnabled
          originWhitelist={["*"]}
          onNavigationStateChange={(navState) => setCanGoBack(navState.canGoBack)}
          onMessage={handleMessage}
          onError={() => setHasError(true)}
          onHttpError={(syntheticEvent) => {
            if (syntheticEvent.nativeEvent.statusCode >= 500) setHasError(true);
          }}
          startInLoadingState
          renderLoading={() => (
            <View style={styles.loading}>
              <ActivityIndicator size="large" />
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  webview: { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  fallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  fallbackTitle: { fontSize: 18, fontWeight: "600", color: "#ffffff" },
  fallbackText: { fontSize: 14, color: "#cbd5e1", textAlign: "center" },
  button: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#38bdf8",
  },
  buttonText: { fontWeight: "600", color: "#0f172a" },
});
