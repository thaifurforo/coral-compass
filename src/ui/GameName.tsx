import { gameNameView, type DisplayName } from './game-name.ts'
import type { UiLanguage } from './date-summary.ts'

type GameNameProps = {
  name: DisplayName
  language: UiLanguage
}

export function GameName({ name, language }: GameNameProps) {
  const view = gameNameView(name, language)

  return (
    <span className="game-name">
      <span className="game-name-text">{view.text}</span>
      {view.warning ? <span className="alert">{view.warning}</span> : null}
    </span>
  )
}
