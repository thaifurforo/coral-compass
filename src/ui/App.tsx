import { useEffect, useState } from 'react'
import { startApp, type StartAppResult } from '../runtime/start-app.ts'

export function App() {
  const [started, setStarted] = useState<StartAppResult | null>(null)

  useEffect(() => {
    void startApp().then(setStarted)
  }, [])

  if (!started) {
    return (
      <main>
        <h1>Coral Compass</h1>
        <p>Carregando o catálogo.</p>
      </main>
    )
  }

  if (!started.ok) {
    return (
      <main>
        <h1>Coral Compass</h1>
        <p>{started.error.message}</p>
      </main>
    )
  }

  return (
    <main>
      <h1>Coral Compass</h1>
      <p>Idioma inicial: {started.language}</p>
      <p>Versão do catálogo: {started.catalogVersion}</p>
      {started.persistenceError ? <p>{started.persistenceError.message}</p> : null}
    </main>
  )
}
