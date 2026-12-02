import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import config from "./magic.config.json";
import { resolvePwaUrl, urlModeHelp } from "./resolve-pwa-url";

type BridgeMessage =
  | { type: "READY"; payload?: { userAgent?: string } }
  | { type: "HAPTIC"; payload?: "light" | "medium" | "heavy" | "success" }
  | { type: "OPEN_EXTERNAL"; payload?: { url?: string } }
  | { type: "TOAST"; payload?: { message?: string } };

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

export default function App() {
  const webViewRef = useRef<WebView>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const [hasError, setHasError] = useState(false);

  const configuredUrl = config.mode === "url" ? (config.url ?? null) : null;
  const resolvedUrl = useMemo(() => {
    if (config.mode === "url") return resolvePwaUrl(configuredUrl);
    // Bundle mode: assets copied by `magic-pwa build android` into android_asset/web-dist.
    return "file:///android_asset/web-dist/index.html";
  }, [configuredUrl]);

  const [sourceUri, setSourceUri] = useState<string | null>(resolvedUrl);

  useEffect(() => {
    setSourceUri(resolvedUrl);
  }, [resolvedUrl]);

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

  const retry = () => {
    setHasError(false);
    setSourceUri(resolvedUrl);
    webViewRef.current?.reload();
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, { backgroundColor: config.backgroundColor }]}>
        <StatusBar style={config.statusBarStyle as "auto" | "light" | "dark"} />

        {hasError || !sourceUri ? (
          <View style={styles.fallback}>
            <Text style={styles.fallbackTitle}>
              {config.mode === "bundle" ? "Bundle not ready" : "Connection failed"}
            </Text>
            <Text style={styles.fallbackText}>
              {config.mode === "bundle"
                ? "Run magic-pwa build android (bundle mode), then open a Dev Client / installed APK."
                : urlModeHelp(configuredUrl, sourceUri ?? resolvedUrl)}
            </Text>
            <TouchableOpacity style={styles.button} onPress={retry}>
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
            allowFileAccess
            allowingReadAccessToURL="file:///android_asset/web-dist"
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
    </SafeAreaProvider>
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
  fallbackText: { fontSize: 13, color: "#cbd5e1", textAlign: "left", lineHeight: 20 },
  button: {
    marginTop: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#38bdf8",
  },
  buttonText: { fontWeight: "600", color: "#0f172a" },
});
