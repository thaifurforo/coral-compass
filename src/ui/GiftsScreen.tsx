import { useMemo, useState } from 'react'
import { getNpcGifts, listGiftNpcs } from '../runtime/get-npc-gifts.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import type { NpcGiftListItem } from '../types/catalog.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { ItemSheetScreen } from './item-sheet.tsx'
import { RecipeSheetScreen } from './recipe-sheet.tsx'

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
}: {
  item: NpcGiftListItem
  language: UiLanguage
  onOpen: (itemId: string) => void
}) {
  const text = copy[language]
  const stockClass =
    item.stockAppearance === 'in-stock' ? 'gift-item-in-stock' : 'gift-item-out-of-stock'

  return (
    <li>
      <button
        className={`gift-item-button search-result ${stockClass}`}
        type="button"
        onClick={() => onOpen(item.itemId)}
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
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null)
  const [recipeItemId, setRecipeItemId] = useState<string | null>(null)

  const giftsResult = npcId ? getNpcGifts({ npcId, language }) : null

  if (recipeItemId && openRecipeId) {
    return (
      <ItemSheetScreen
        itemId={recipeItemId}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={() => setRecipeItemId(null)}
        onOpenRecipe={setOpenRecipeId}
        backLabel={text.backToRecipe}
      />
    )
  }

  if (selectedItemId && openRecipeId) {
    return (
      <RecipeSheetScreen
        recipeId={openRecipeId}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={() => setOpenRecipeId(null)}
        onOpenItem={setRecipeItemId}
      />
    )
  }

  if (selectedItemId) {
    return (
      <ItemSheetScreen
        itemId={selectedItemId}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={() => {
          setSelectedItemId(null)
          setOpenRecipeId(null)
          setRecipeItemId(null)
        }}
        onOpenRecipe={setOpenRecipeId}
        backLabel={text.backToGifts}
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
          onChange={(event) => setNpcId(event.target.value)}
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
        <p className="alert">{giftsResult.error.message}</p>
      ) : null}

      {giftsResult?.ok && giftsResult.gifts.giftSaveReadingNotice ? (
        <p className="alert" role="status">
          {giftsResult.gifts.giftSaveReadingNotice.message}
        </p>
      ) : null}

      {giftsResult?.ok && giftsResult.gifts.groups.length > 0 ? (
        <div className="gift-groups">
          {giftsResult.gifts.groups.map((group) => (
            <section className="gift-group" key={group.grade}>
              <h2>{group.gradeName.text}</h2>
              {language === 'pt-BR' && !group.gradeName.ptBrResolved ? (
                <p className="alert">{text.ptBrUnconfirmed}</p>
              ) : null}
              <ul className="gift-item-list">
                {group.items.map((item) => (
                  <GiftItemButton
                    key={item.itemId}
                    item={item}
                    language={language}
                    onOpen={setSelectedItemId}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
    </section>
  )
}
