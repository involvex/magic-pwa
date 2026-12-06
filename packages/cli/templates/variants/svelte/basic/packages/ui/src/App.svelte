<script lang="ts">
  import { onMount } from "svelte";
  import PlatformPanel from "./components/PlatformPanel.svelte";
  import {
    onHashRoute,
    parseHashRoute,
    setHashRoute,
    type DemoRoute,
  } from "./lib/hash-route";
  import { isExpoAndroid } from "./lib/platform";
  import { signalExpoReady } from "./lib/bridge";
  import { applyTheme, resolveTheme, type ThemeMode } from "./lib/theme";

  const base = import.meta.env.BASE_URL;
  let route: DemoRoute = $state(parseHashRoute());
  let theme: ThemeMode = $state(resolveTheme());

  const nav: Array<{ id: DemoRoute; label: string }> = [
    { id: "home", label: "Home" },
    { id: "samples", label: "Samples" },
    { id: "platform", label: "Platform" },
    { id: "settings", label: "Settings" },
  ];

  onMount(() => {
    if (isExpoAndroid()) signalExpoReady();
    return onHashRoute((next) => {
      route = next;
    });
  });

  function setMode(mode: ThemeMode) {
    applyTheme(mode);
    theme = mode;
  }
</script>

<div class="shell">
  <nav class="nav" aria-label="Primary">
    {#each nav as item}
      <button
        type="button"
        class:active={route === item.id}
        onclick={() => setHashRoute(item.id)}
      >
        {item.label}
      </button>
    {/each}
  </nav>

  <main class="app">
    {#if route === "home"}
      <header class="hero">
        <img class="mark" src={`${base}favicon.svg`} width="56" height="56" alt="" />
        <p class="eyebrow">Magic-PWA</p>
        <h1>{{APP_NAME}}</h1>
        <p>{{APP_DESCRIPTION}}</p>
        <p class="lede">
          One Svelte renderer → Web PWA, electron-vite desktop, Chrome side panel, and Expo Android
          WebView.
        </p>
      </header>
    {:else if route === "samples"}
      <section class="page">
        <h1>Samples</h1>
        <p class="lede">Starter cards you can delete or replace.</p>
        <div class="cards">
          <article class="card">
            <h2>Notes</h2>
            <p>Capture ideas that sync across web, desktop, and Android.</p>
          </article>
          <article class="card">
            <h2>Checklist</h2>
            <ul>
              <li>Ship a web PWA</li>
              <li>Package Electron</li>
              <li>Install the Android APK</li>
            </ul>
          </article>
          <article class="card">
            <h2>Status</h2>
            <p>Bridge ready · theme {theme}</p>
          </article>
        </div>
      </section>
    {:else if route === "platform"}
      <section class="page">
        <h1>Platform</h1>
        <PlatformPanel />
      </section>
    {:else}
      <section class="page">
        <h1>Settings</h1>
        <p class="lede">Choose light or dark. Preference is saved in this browser.</p>
        <div class="theme-row">
          <button type="button" class:active={theme === "dark"} onclick={() => setMode("dark")}>
            Dark
          </button>
          <button type="button" class:active={theme === "light"} onclick={() => setMode("light")}>
            Light
          </button>
        </div>
        <p class="legal">
          <a href={`${base}privacy.html`}>Privacy policy</a>
        </p>
      </section>
    {/if}
  </main>
  <footer class="site-footer">
    <a href={`${base}privacy.html`}>Privacy</a>
  </footer>
</div>

<style>
  .shell {
    min-height: 100vh;
  }
  .nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
    padding: 0.75rem 1rem;
    border-bottom: 1px solid var(--mp-border);
    background: var(--mp-surface);
    position: sticky;
    top: 0;
    z-index: 1;
  }
  .nav button {
    border: 0;
    border-radius: 999px;
    padding: 0.4rem 0.85rem;
    background: transparent;
    color: var(--mp-muted);
    font-weight: 600;
  }
  .nav button.active,
  .theme-row button.active {
    background: var(--mp-accent);
    color: var(--mp-accent-ink);
  }
  .app {
    max-width: 42rem;
    margin: 0 auto;
    padding: 2rem 1.5rem 4rem;
  }
  .mark {
    display: block;
    margin-bottom: 1rem;
    border-radius: 12px;
  }
  .eyebrow {
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.75rem;
    color: var(--mp-accent);
    margin: 0 0 0.5rem;
  }
  h1 {
    margin: 0 0 0.75rem;
    font-size: clamp(1.8rem, 4vw, 2.4rem);
  }
  .hero > p {
    margin: 0 0 0.75rem;
    max-width: 36rem;
  }
  .lede {
    color: var(--mp-muted);
    margin: 0 0 1.25rem;
  }
  .cards {
    display: grid;
    gap: 0.85rem;
  }
  .card {
    padding: 1.1rem 1.2rem;
    border-radius: 12px;
    border: 1px solid var(--mp-border);
    background: var(--mp-surface);
  }
  .card h2 {
    margin: 0 0 0.4rem;
    font-size: 1.05rem;
  }
  .card p,
  .card ul {
    margin: 0;
    color: var(--mp-muted);
  }
  .card ul {
    padding-left: 1.1rem;
  }
  .theme-row {
    display: flex;
    gap: 0.5rem;
  }
  .theme-row button {
    border: 1px solid var(--mp-border);
    border-radius: 8px;
    padding: 0.55rem 1rem;
    background: var(--mp-surface);
    color: var(--mp-text);
    font-weight: 600;
  }
  .legal {
    margin-top: 1.25rem;
  }
  .legal a,
  .site-footer a {
    color: var(--mp-accent);
  }
  .site-footer {
    text-align: center;
    padding: 0 1rem 1.5rem;
    font-size: 0.85rem;
  }
</style>
