<script lang="ts">
  const base = import.meta.env.BASE_URL;
</script>

<main class="app">
  <img class="mark" src={`${base}favicon.svg`} width="48" height="48" alt="" />
  <p class="eyebrow">Magic-PWA</p>
  <h1>{{APP_NAME}}</h1>
  <p>{{APP_DESCRIPTION}}</p>
  <p>Blank Magic-PWA shell. Edit <code>packages/ui/src/App.svelte</code>.</p>
  <p><a href={`${base}privacy.html`}>Privacy policy</a></p>
</main>

<style>
  .app {
    max-width: 40rem;
    margin: 0 auto;
    padding: 3rem 1.5rem;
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
  }
  p {
    color: var(--mp-muted);
  }
  code {
    background: var(--mp-code-bg);
    padding: 0.15rem 0.4rem;
    border-radius: 4px;
    color: var(--mp-text);
  }
  a {
    color: var(--mp-accent);
  }
</style>
