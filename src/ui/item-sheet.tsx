import { getItem, type ItemSheet } from '../runtime/get-item.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'

function CatalogIcon({
  icon,
  name,
  language,
}: {
  icon: ItemSheet['icon']
  name: string
  language: UiLanguage
}) {
  const text = copy[language]
  if (icon.status === 'informed') {
    return (
      <img className="game-icon" src={icon.path} alt={`${text.gameIconAlt} ${name}`} />
    )
  }
  return <span className="game-icon game-icon-missing" aria-hidden="true" />
}

function priceLabel(amount: number | null, status: string, language: UiLanguage): string {
  const text = copy[language]
  if (status === 'not-sellable') {
    return text.notSellable
  }
  if (amount === null || status === 'missing') {
    return text.missingFact
  }
  return String(amount)
}

function recipeUseLabel(use: ItemSheet['uses'][number]): string {
  const parts = [use.recipeName.text]
  if (use.groupName) {
    parts.push(use.groupName.text)
  }
  if (use.utensilName) {
    parts.push(use.utensilName.text)
  }
  return parts.join(' · ')
}

export function ItemSheetScreen({
  itemId,
  language,
  onBack,
  onOpenRecipe,
}: {
  itemId: string
  language: UiLanguage
  onBack: () => void
  onOpenRecipe: (recipeId: string) => void
}) {
  const text = copy[language]
  const result = getItem({ itemId, language })

  if (!result.ok) {
    return (
      <section>
        <button className="button" type="button" onClick={onBack}>
          {text.backToSearch}
        </button>
        <p className="alert">{text.itemMissing}</p>
      </section>
    )
  }

  const item = result.item

  return (
    <section className="item-sheet">
      <button className="button" type="button" onClick={onBack}>
        {text.backToSearch}
      </button>
      <div className="sheet-heading">
        <CatalogIcon icon={item.icon} name={item.displayName.text} language={language} />
        <div>
          <h1>{item.displayName.text}</h1>
          {language === 'pt-BR' && !item.displayName.ptBrConfirmed ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
          {item.icon.status === 'missing' ? <p className="alert">{text.iconMissing}</p> : null}
          <p className="support">{text.itemSheetIconHint}</p>
        </div>
      </div>

      <div className="sheet-grid">
        <section className="sheet-block">
          <h2>{text.sellPrice}</h2>
          {!item.sellable ? <p className="body-text">{text.notSellable}</p> : null}
          {item.sellable && item.prices.every((row) => row.amountStatus === 'missing') ? (
            <p className="alert">{text.missingFact}</p>
          ) : null}
          {item.sellable &&
          language === 'pt-BR' &&
          item.prices.some((row) => row.qualityName && !row.qualityName.ptBrConfirmed) ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
          {item.sellable ? (
            <table className="price-table">
              <thead>
                <tr>
                  <th>{item.hasQuality ? text.qualityColumn : text.singlePrice}</th>
                  <th>{text.priceColumn}</th>
                </tr>
              </thead>
              <tbody>
                {item.prices.map((row) => (
                  <tr key={row.quality}>
                    <td>{row.qualityName ? row.qualityName.text : text.singlePrice}</td>
                    <td>{priceLabel(row.amount, row.amountStatus, language)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </section>

        <section className="sheet-block sheet-block-uses">
          <h2>{text.usesTitle}</h2>
          {item.uses.length === 0 ? (
            <p className="body-text">{text.noRecipeUse}</p>
          ) : (
            <ul className="use-list">
              {item.uses.map((use) => (
                <li key={`${use.recipeId}-${use.via}-${use.groupName?.text ?? 'name'}`}>
                  <button
                    className="use-button"
                    type="button"
                    onClick={() => onOpenRecipe(use.recipeId)}
                  >
                    <CatalogIcon icon={use.recipeIcon} name={use.recipeName.text} language={language} />
                    {use.groupIcon ? (
                      <CatalogIcon
                        icon={use.groupIcon}
                        name={use.groupName?.text ?? ''}
                        language={language}
                      />
                    ) : null}
                    {use.utensilIcon ? (
                      <CatalogIcon
                        icon={use.utensilIcon}
                        name={use.utensilName?.text ?? ''}
                        language={language}
                      />
                    ) : null}
                    <span className="use-button-body">
                      <span className="search-result-name">{recipeUseLabel(use)}</span>
                      {language === 'pt-BR' &&
                      (!use.recipeName.ptBrConfirmed ||
                        (use.groupName && !use.groupName.ptBrConfirmed) ||
                        (use.utensilName && !use.utensilName.ptBrConfirmed)) ? (
                        <span className="alert">{text.ptBrUnconfirmed}</span>
                      ) : null}
                      {[use.recipeIcon, use.groupIcon, use.utensilIcon].some(
                        (icon) => icon?.status === 'missing',
                      ) ? (
                        <span className="alert">{text.iconMissing}</span>
                      ) : null}
                      <span className="search-result-meta">{text.useOpensRecipe}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="sheet-block">
        <h2>{text.artisanTitle}</h2>
        {!item.artisanInformed ? <p className="alert">{text.artisanMissing}</p> : null}
        {item.artisanUses.map((use) => (
          <p className="body-text artisan-row" key={`${use.machineName.text}-${use.productName.text}`}>
            <CatalogIcon icon={use.productIcon} name={use.productName.text} language={language} />
            <span>
              {use.productName.text} · {use.machineName.text}
            </span>
          </p>
        ))}
      </section>
    </section>
  )
}
