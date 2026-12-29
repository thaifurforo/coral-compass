import { useMemo, useState } from 'react'
import { getNpcGifts, listGiftNpcs } from '../runtime/get-npc-gifts.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import type { GiftPreferenceGrade, NpcGiftListItem } from '../types/catalog.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { sheetControlKey } from './sheet-stack.ts'
import { useSheetStack } from './use-sheet-stack.ts'
import { SheetStackView } from './sheet-stack-view.tsx'

type GiftsScreenProps = {
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
}

function GiftItemIcon({
  item,
  language,
}: {
  item: NpcGiftListItem
  language: UiLanguage
}) {
  const text = copy[language]
  if (item.icon.status === 'informed') {
    return (
      <img
        className="game-icon"
        src={item.icon.path}
        loading="lazy"
        alt={`${text.gameIconAlt} ${item.displayName.text}`}
      />
    )
  }
  return <span className="game-icon game-icon-missing" aria-hidden="true" />
}

function GiftItemButton({
  item,
  language,
  onOpen,
  controlKey,
}: {
  item: NpcGiftListItem
  language: UiLanguage
  onOpen: (itemId: string, controlKey: string) => void
  controlKey: string
}) {
  const text = copy[language]
  const stockClass =
    item.stockAppearance === 'in-stock' ? 'gift-item-in-stock' : 'gift-item-out-of-stock'

  return (
    <li>
      <button
        className={`gift-item-button search-result ${stockClass}`}
        type="button"
        data-sheet-control={controlKey}
        onClick={() => onOpen(item.itemId, controlKey)}
      >
        <GiftItemIcon item={item} language={language} />
        <span className="search-result-body">
          <span className="search-result-name">{item.displayName.text}</span>
          {language === 'pt-BR' && !item.displayName.ptBrResolved ? (
            <span className="alert">{text.ptBrUnconfirmed}</span>
          ) : null}
          {item.icon.status === 'missing' ? <span className="alert">{text.iconMissing}</span> : null}
          <span className="search-result-meta">{text.openItemSheet}</span>
        </span>
      </button>
    </li>
  )
}

function GiftsChromeIcon() {
  return (
    <svg className="screen-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 8h16v12H4V8zm2-4h12v3H6V4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path d="M12 8v12M8 12h8" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

export function GiftsScreen({ language, started, onStartedChange }: GiftsScreenProps) {
  const text = copy[language]
  const npcs = useMemo(() => listGiftNpcs(language), [language])
  const [npcId, setNpcId] = useState('')
  const [openGenerals, setOpenGenerals] = useState<GiftPreferenceGrade[]>([])
  const sheets = useSheetStack()

  const giftsResult = !sheets.top && npcId ? getNpcGifts({ npcId, language }) : null

  if (sheets.top) {
    return (
      <SheetStackView
        stack={sheets.stack}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        rootLabel={text.backToGifts}
        onOpenItem={sheets.openItem}
        onOpenRecipe={sheets.openRecipe}
        onBack={sheets.back}
        onToggleGroupRow={sheets.toggleGroupRow}
      />
    )
  }

  return (
    <section>
      <div className="screen-heading">
        <GiftsChromeIcon />
        <div>
          <h1>{text.giftsTitle}</h1>
          <p className="support">{text.giftsHint}</p>
        </div>
      </div>

      <div className="field">
        <label htmlFor="gift-npc">{text.giftNpcLabel}</label>
        <select
          id="gift-npc"
          value={npcId}
          onChange={(event) => {
            setNpcId(event.target.value)
            setOpenGenerals([])
          }}
        >
          <option value="">{text.giftNpcPlaceholder}</option>
          {npcs.map((npc) => (
            <option key={npc.id} value={npc.id}>
              {npc.displayName.text}
            </option>
          ))}
        </select>
        {language === 'pt-BR' && npcs.some((npc) => !npc.displayName.ptBrResolved) ? (
          <p className="alert">{text.ptBrUnconfirmed}</p>
        ) : null}
      </div>

      {npcId && giftsResult && !giftsResult.ok ? (
        <p className="alert">{text.giftNpcMissing}</p>
      ) : null}

      {giftsResult?.ok && giftsResult.gifts.giftSaveReadingNotice ? (
        <p className="alert" role="status">
          {giftsResult.gifts.giftSaveReadingNotice.message}
        </p>
      ) : null}

      {giftsResult?.ok && giftsResult.gifts.groups.length > 0 ? (
        <div className="gift-groups">
          {giftsResult.gifts.groups.map((group) => {
            const isOpen = openGenerals.includes(group.grade)
            return (
              <section className="gift-group" key={group.grade}>
                <h2>{group.gradeName.text}</h2>
                {language === 'pt-BR' && !group.gradeName.ptBrResolved ? (
                  <p className="alert">{text.ptBrUnconfirmed}</p>
                ) : null}
                {group.items.length > 0 ? (
                  <ul className="gift-item-list">
                    {group.items.map((item) => (
                        <GiftItemButton
                          key={item.itemId}
                          item={item}
                          language={language}
                          onOpen={sheets.openItem}
                          controlKey={sheetControlKey('gift', group.grade, item.itemId)}
                        />
                    ))}
                  </ul>
                ) : null}
                {group.universalItems.length > 0 ? (
                  <>
                    <button
                      className="gift-universal-toggle"
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenGenerals((previous) => previous.includes(group.grade)
                        ? previous.filter((grade) => grade !== group.grade)
                        : [...previous, group.grade])}
                    >
                      {text.giftUniversalToggle} ({group.universalItems.length})
                    </button>
                    {isOpen ? (
                      <ul className="gift-item-list gift-universal-list">
                        {group.universalItems.map((item) => (
                          <GiftItemButton
                            key={item.itemId}
                            item={item}
                            language={language}
                            onOpen={sheets.openItem}
                            controlKey={sheetControlKey('gift', group.grade, item.itemId)}
                          />
                        ))}
                      </ul>
                    ) : null}
                  </>
                ) : null}
              </section>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}
