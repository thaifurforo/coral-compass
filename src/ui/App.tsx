import { startApp } from '../runtime/start-app.ts'

export function App() {
  const started = startApp()

  return (
    <main>
      <h1>Coral Compass</h1>
      <p>Idioma inicial: {started.language}</p>
    </main>
  )
}
