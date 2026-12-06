export default function App() {
  return (
    <main className="app">
      <img
        className="mark"
        src={`${import.meta.env.BASE_URL}favicon.svg`}
        width={48}
        height={48}
        alt=""
      />
      <p className="eyebrow">Magic-PWA</p>
      <h1>{{APP_NAME}}</h1>
      <p>{{APP_DESCRIPTION}}</p>
      <p>
        Blank Magic-PWA shell. Edit <code>packages/ui/src/App.tsx</code>.
      </p>
      <p>
        <a href={`${import.meta.env.BASE_URL}privacy.html`}>Privacy policy</a>
      </p>
      <style>{`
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
        h1 { margin: 0 0 0.75rem; }
        p { color: var(--mp-muted); }
        code {
          background: var(--mp-code-bg);
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
          color: var(--mp-text);
        }
        a {
          color: var(--mp-accent);
        }
      `}</style>
    </main>
  );
}
