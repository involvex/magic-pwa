<script lang="ts">
  import { onMount } from "svelte";
  import { detectPlatform, isElectron, isExpoAndroid } from "../lib/platform";
  import { onExpoEvent, postToExpo, signalExpoReady } from "../lib/bridge";

  const platform = detectPlatform();
  let version = $state("—");
  let nativeNote = $state("");

  onMount(() => {
    if (isElectron() && window.magicDesktop) {
      void window.magicDesktop.getAppVersion().then((v) => {
        version = v;
      });
    }
    if (isExpoAndroid()) {
      signalExpoReady();
      return onExpoEvent("bridge-ready", (data) => {
        nativeNote = JSON.stringify(data);
      });
    }
  });
</script>

<section class="panel">
  <h2>Platform</h2>
  <p>
    Running as <strong>{platform}</strong>
    {#if isElectron()}
      · v{version}
    {/if}
  </p>
  {#if nativeNote}
    <p class="muted">Native: {nativeNote}</p>
  {/if}

  <div class="actions">
    {#if isElectron()}
      <button type="button" onclick={() => void window.magicDesktop?.minimize()}>
        Minimize
      </button>
      <button
        type="button"
        onclick={() => void window.magicDesktop?.openExternal("https://electron-vite.org")}
      >
        Open electron-vite docs
      </button>
    {/if}

    {#if isExpoAndroid()}
      <button type="button" onclick={() => postToExpo("HAPTIC", "light")}>Haptic</button>
      <button
        type="button"
        onclick={() => postToExpo("OPEN_EXTERNAL", { url: "https://docs.expo.dev" })}
      >
        Open Expo docs
      </button>
      <button
        type="button"
        onclick={() => postToExpo("TOAST", { message: "Hello from the PWA" })}
      >
        Native toast
      </button>
    {/if}

    {#if platform === "web" || platform === "chrome"}
      <button
        type="button"
        onclick={() => window.open("https://web.dev/progressive-web-apps/", "_blank")}
      >
        PWA docs
      </button>
    {/if}
  </div>
</section>

<style>
  .panel {
    margin-top: 1.5rem;
    padding: 1.25rem;
    border: 1px solid #334155;
    border-radius: 12px;
    background: #111827;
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
    background: #38bdf8;
    color: #0f172a;
    font-weight: 600;
  }
  .muted {
    color: #94a3b8;
    font-size: 0.9rem;
  }
</style>
