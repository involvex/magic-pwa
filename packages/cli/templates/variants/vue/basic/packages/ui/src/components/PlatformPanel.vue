<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { detectPlatform, isElectron, isExpoAndroid } from "../lib/platform";
import { onExpoEvent, postToExpo, signalExpoReady } from "../lib/bridge";

const platform = detectPlatform();
const version = ref("—");
const nativeNote = ref("");

let unsubscribe: (() => void) | undefined;

onMounted(() => {
  if (isElectron() && window.magicDesktop) {
    void window.magicDesktop.getAppVersion().then((v) => {
      version.value = v;
    });
  }
  if (isExpoAndroid()) {
    signalExpoReady();
    unsubscribe = onExpoEvent("bridge-ready", (data) => {
      nativeNote.value = JSON.stringify(data);
    });
  }
});

onUnmounted(() => {
  unsubscribe?.();
});
</script>

<template>
  <section class="panel">
    <h2>Bridge</h2>
    <p>
      Running as <strong>{{ platform }}</strong>
      <template v-if="isElectron()"> · v{{ version }}</template>
    </p>
    <p v-if="nativeNote" class="muted">Native: {{ nativeNote }}</p>

    <div class="actions">
      <template v-if="isElectron()">
        <button type="button" @click="() => void window.magicDesktop?.minimize()">
          Minimize
        </button>
        <button
          type="button"
          @click="() => void window.magicDesktop?.openExternal('https://electron-vite.org')"
        >
          Open electron-vite docs
        </button>
      </template>

      <template v-if="isExpoAndroid()">
        <button type="button" @click="postToExpo('HAPTIC', 'light')">Haptic</button>
        <button
          type="button"
          @click="postToExpo('OPEN_EXTERNAL', { url: 'https://docs.expo.dev' })"
        >
          Open Expo docs
        </button>
        <button type="button" @click="postToExpo('TOAST', { message: 'Hello from the PWA' })">
          Native toast
        </button>
      </template>

      <button
        v-if="platform === 'web' || platform === 'chrome'"
        type="button"
        @click="window.open('https://web.dev/progressive-web-apps/', '_blank')"
      >
        PWA docs
      </button>
    </div>
  </section>
</template>

<style scoped>
.panel {
  margin-top: 0.5rem;
  padding: 1.25rem;
  border: 1px solid var(--mp-border);
  border-radius: 12px;
  background: var(--mp-surface);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
button {
  border: 0;
  border-radius: 8px;
  padding: 0.55rem 0.9rem;
  background: var(--mp-accent);
  color: var(--mp-accent-ink);
  font-weight: 600;
}
.muted {
  color: var(--mp-muted);
  font-size: 0.9rem;
}
</style>
