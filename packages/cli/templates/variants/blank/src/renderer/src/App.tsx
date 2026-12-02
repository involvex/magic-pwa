export default function App() {
  return (
    <main className="app">
      <h1>{{APP_NAME}}</h1>
      <p>Blank Magic-PWA shell. Edit <code>src/renderer/src/App.tsx</code>.</p>
      <style>{`
        .app {
          max-width: 40rem;
          margin: 0 auto;
          padding: 3rem 1.5rem;
        }
        h1 { margin-top: 0; }
        code {
          background: #1e293b;
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
        }
      `}</style>
    </main>
  );
}
