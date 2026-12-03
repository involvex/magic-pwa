<script lang="ts">
  import { onMount } from "svelte";
  import PlatformPanel from "./components/PlatformPanel.svelte";
  import { isExpoAndroid } from "./lib/platform";
  import { signalExpoReady } from "./lib/bridge";

  onMount(() => {
    if (isExpoAndroid()) signalExpoReady();
  });
</script>

<main class="app">
  <header>
    <p class="eyebrow">Magic-PWA</p>
    <h1>{{APP_NAME}}</h1>
    <p>
      One Svelte renderer → Web PWA, electron-vite desktop, Chrome side panel, and Expo Android
      WebView.
    </p>
  </header>
  <PlatformPanel />
</main>

<style>
  .app {
    max-width: 42rem;
    margin: 0 auto;
    padding: 3rem 1.5rem 4rem;
  }
  .eyebrow {
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.75rem;
    color: #38bdf8;
    margin: 0 0 0.5rem;
  }
  h1 {
    margin: 0 0 0.75rem;
    font-size: clamp(1.8rem, 4vw, 2.4rem);
  }
  header p:last-child {
    color: #94a3b8;
    margin: 0;
  }
</style>
