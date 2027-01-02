import { useState } from 'react'
import { getItem, type ItemSheet } from '../runtime/get-item.ts'
import {
  setMuseumDonated,
  setOfferingCompleted,
  setPreference,
} from '../runtime/personal-marks.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { personalErrorText } from './error-text.ts'
import { useReportWriteError } from './personal-write.ts'
import { MarkStateButton } from './MarkStateButton.tsx'
import { QuantityField } from './QuantityField.tsx'
import { sheetControlKey } from './sheet-stack.ts'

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

function usesControlKey(index: number): string {
  return sheetControlKey('use', index)
}

function productionControlKey(index: number): string {
  return sheetControlKey('production', index)
}

function recipeUseLabel(use: ItemSheet['uses'][number]): string {
  const parts = [use.recipeName.text]
  if (use.groupName) {
    parts.push(use.groupName.text)
  }
  if (use.utensilName) {
    parts.push(use.utensilName.text)
  }
  if (use.machineName) {
    parts.push(use.machineName.text)
  }
  return parts.join(' · ')
}

export function ItemSheetScreen({
  itemId,
  language,
  started,
  onStartedChange,
  onBack,
  onOpenRecipe,
  backLabel,
}: {
  itemId: string
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
  onBack: () => void
  onOpenRecipe: (recipeId: string, controlKey: string) => void
  backLabel?: string
}) {
  const text = copy[language]
  const [validationError, setValidationError] = useState<{ message: string } | null>(null)
  const reportWriteError = useReportWriteError()
  const result = getItem({ itemId, language })

  function applyWrite(next: ReturnType<typeof setPreference>) {
    if (!next.ok) {
      setValidationError(reportWriteError(next.error))
      return
    }
    setValidationError(null)
    onStartedChange(next.started)
  }

  if (!result.ok) {
    return (
      <section>
        <button className="button" type="button" onClick={onBack}>
          {backLabel ?? text.backToSearch}
        </button>
        <p className="alert" data-sheet-title>{text.itemMissing}</p>
      </section>
    )
  }

  const item = result.item

  return (
    <section className="item-sheet">
      <button className="button" type="button" onClick={onBack}>
        {backLabel ?? text.backToSearch}
      </button>
      <div className="sheet-heading">
        <CatalogIcon icon={item.icon} name={item.displayName.text} language={language} />
        <div>
          <h1 data-sheet-title>{item.displayName.text}</h1>
          {language === 'pt-BR' && !item.displayName.ptBrResolved ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
          {item.icon.status === 'missing' ? (
            <p className="alert">{text.iconMissing}</p>
          ) : (
            <p className="support">{text.itemSheetIconHint}</p>
          )}
        </div>
      </div>

      {validationError ? <p className="alert" role="alert">{personalErrorText(validationError, language)}</p> : null}

      <section className="sheet-block">
        <h2>{text.stockTitle}</h2>
        <p className="body-text">
          {text.inStock}: {item.quantity}
        </p>
        <QuantityField
          itemId={item.id}
          name={item.displayName.text}
          quantity={item.quantity}
          language={language}
          started={started}
          onStartedChange={onStartedChange}
          inputId={`sheet-quantity-${item.id}`}
        />
      </section>

      <div className="sheet-grid">
        <section className="sheet-block">
          <h2>{text.sellPrice}</h2>
          {item.sellable === false ? <p className="body-text">{text.notSellable}</p> : null}
          {item.prices.every((row) => row.amountStatus === 'missing') ? (
            <p className="alert">{text.missingFact}</p>
          ) : null}
          {item.sellable &&
          language === 'pt-BR' &&
          item.prices.some((row) => row.qualityName && !row.qualityName.ptBrResolved) ? (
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

        {item.producingRecipes.length > 0 ? (
          <section className="sheet-block sheet-block-production">
            <ul className="use-list">
              {item.producingRecipes.map((entry, index) => {
                const controlKey = productionControlKey(index)
                return (
                  <li key={entry.recipeId}>
                    {(['cooking', 'processing', 'crafting'] as const).map((kind) => {
                      const methods = entry.methods.filter((method) => method.kind === kind)
                      if (!methods.length) return null
                      return (
                        <div key={kind}>
                          <h2>{kind === 'cooking' ? text.productionTitle : kind === 'processing' ? text.processingKind : text.craftingKind}</h2>
                          {methods.map((method, methodIndex) => (
                            <div key={method.id}>
                              {methods.length > 1 ? <p className="body-text">{text.recipeMethod} {methodIndex + 1}</p> : null}
                              <ul className="ingredient-list">
                                {method.ingredients.map((ingredient, ingredientIndex) => (
                                  <li className="ingredient-row" key={ingredientIndex}>
                                    {ingredient.alternatives?.length ? ingredient.alternatives.map((alternative, index) => (
                                      <span key={alternative.id}>
                                        {index > 0 ? ` ${text.recipeOr} ` : null}
                                        <CatalogIcon icon={alternative.icon} name={alternative.displayName.text} language={language} />
                                        {alternative.displayName.text}
                                      </span>
                                    )) : (
                                      <span>
                                        <CatalogIcon icon={ingredient.icon} name={ingredient.displayName.text} language={language} />
                                        {ingredient.displayName.text}
                                      </span>
                                    )}
                                    <span>× {ingredient.quantity}</span>
                                  </li>
                                ))}
                              </ul>
                              {[method.utensil, method.machine].filter((equipment) => equipment !== null).map((equipment, index) => (
                                <p className="artisan-row" key={index}>
                                  <CatalogIcon icon={equipment.icon} name={equipment.displayName.text} language={language} />
                                  {equipment.displayName.text}
                                </p>
                              ))}
                              {(() => {
                                const facts = [
                                  ...method.ingredients.flatMap<Pick<ItemSheet, 'displayName' | 'icon'>>((ingredient) =>
                                    ingredient.alternatives?.length ? ingredient.alternatives : [ingredient]),
                                  ...[method.utensil, method.machine].filter((equipment) => equipment !== null),
                                ]
                                return (
                                  <>
                                    {language === 'pt-BR' && facts.some((fact) => !fact.displayName.ptBrResolved) ? (
                                      <p className="alert">{text.ptBrUnconfirmed}</p>
                                    ) : null}
                                    {facts.some((fact) => fact.icon.status === 'missing') ? (
                                      <p className="alert">{text.iconMissing}</p>
                                    ) : null}
                                  </>
                                )
                              })()}
                            </div>
                          ))}
                        </div>
                      )
                    })}
                    <button
                      className="production-button"
                      type="button"
                      data-sheet-control={controlKey}
                      onClick={() => onOpenRecipe(entry.recipeId, controlKey)}
                    >
                      <CatalogIcon
                        icon={entry.recipeIcon}
                        name={entry.recipeName.text}
                        language={language}
                      />
                      <span className="production-button-body">
                        <span className="search-result-name">{entry.recipeName.text}</span>
                        {language === 'pt-BR' && !entry.recipeName.ptBrResolved ? (
                          <span className="alert">{text.ptBrUnconfirmed}</span>
                        ) : null}
                        {entry.recipeIcon.status === 'missing' ? (
                          <span className="alert">{text.iconMissing}</span>
                        ) : null}
                        {entry.recipeIds.length > 1 ? (
                          <span className="search-result-meta">{text.productionMultiple}</span>
                        ) : null}
                        <span className="search-result-meta">{text.useOpensRecipe}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ) : null}

        <section className="sheet-block sheet-block-uses">
          <h2>{text.usesTitle}</h2>
          {item.uses.length === 0 && item.artisanUses.every((use) => use.matchedRecipe) ? (
            <p className="body-text">{text.noRecipeUse}</p>
          ) : (
            <ul className="use-list">
              {item.uses.map((use, index) => (
                <li key={`${use.recipeId}-${use.via}-${use.groupName?.text ?? 'name'}`}>
                  <button
                    className="use-button"
                    type="button"
                    data-sheet-control={usesControlKey(index)}
                    onClick={() => onOpenRecipe(use.recipeId, usesControlKey(index))}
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
                    {use.machineIcon ? (
                      <CatalogIcon
                        icon={use.machineIcon}
                        name={use.machineName?.text ?? ''}
                        language={language}
                      />
                    ) : null}
                    <span className="use-button-body">
                      <span className="search-result-name">{recipeUseLabel(use)}</span>
                      {use.methods?.map((method) => (
                        <span className="search-result-meta" key={method.recipeId}>{recipeUseLabel(method)}</span>
                      ))}
                      {language === 'pt-BR' && [use, ...(use.methods ?? [])].some((method) =>
                        [method.recipeName, method.groupName, method.utensilName, method.machineName]
                          .some((name) => name && !name.ptBrResolved)) ? (
                        <span className="alert">{text.ptBrUnconfirmed}</span>
                      ) : null}
                      {[use, ...(use.methods ?? [])].some((method) =>
                        [method.recipeIcon, method.groupIcon, method.utensilIcon, method.machineIcon]
                          .some((icon) => icon?.status === 'missing')) ? (
                        <span className="alert">{text.iconMissing}</span>
                      ) : null}
                      <span className="search-result-meta">{text.useOpensRecipe}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {item.artisanUses.filter((use) => !use.matchedRecipe).map((use, index) => (
            <p className="body-text artisan-row" key={index}>
              <CatalogIcon icon={use.productIcon} name={use.productName.text} language={language} />
              <CatalogIcon icon={use.machineIcon} name={use.machineName.text} language={language} />
              <span>{use.productName.text} · {use.machineName.text}</span>
              {language === 'pt-BR' && (!use.productName.ptBrResolved || !use.machineName.ptBrResolved) ? (
                <span className="alert">{text.ptBrUnconfirmed}</span>
              ) : null}
              {[use.productIcon, use.machineIcon].some((icon) => icon.status === 'missing') ? (
                <span className="alert">{text.iconMissing}</span>
              ) : null}
            </p>
          ))}
          {!item.artisanInformed ? <p className="body-text">{text.artisanTitle}: {text.artisanMissing}</p> : null}
        </section>
      </div>

      <div className="sheet-grid">
        <section className="sheet-block">
          <h2>{text.museumTitle}</h2>
          {!item.museum.donatable ? (
            <p className="body-text">{text.museumCannotDonate}</p>
          ) : (
            <>
              <p className="body-text">{text.museumCanDonate}</p>
              <p className="body-text">
                {item.museum.donated ? text.museumDonated : text.museumPending}
              </p>
              <MarkStateButton
                completed={item.museum.donated}
                label={item.museum.donated ? text.museumUnmark : text.museumMark}
                onClick={() => {
                  applyWrite(
                    setMuseumDonated(
                      { itemId: item.id, donated: !item.museum.donated },
                      { started },
                    ),
                  )
                }}
              />
            </>
          )}
        </section>

        <section className="sheet-block">
          <h2>{text.templeTitle}</h2>
          {item.offerings.length === 0 ? (
            <p className="body-text">{text.templeNone}</p>
          ) : (
            <ul className="offering-list">
              {item.offerings.map((offering) => (
                <li key={offering.offeringId} className="offering-row">
                  <p className="body-text">
                    {offering.offeringName.text} · {offering.altarName.text} · {text.templeQuantity}{' '}
                    {offering.quantity}
                    {offering.requiredQualityName
                      ? ` · ${text.templeQuality} ${offering.requiredQualityName.text}`
                      : ''}
                  </p>
                  {language === 'pt-BR' &&
                  (!offering.offeringName.ptBrResolved ||
                    !offering.altarName.ptBrResolved ||
                    (offering.requiredQualityName && !offering.requiredQualityName.ptBrResolved)) ? (
                    <p className="alert">{text.ptBrUnconfirmed}</p>
                  ) : null}
                  <MarkStateButton
                    completed={offering.completed}
                    label={offering.completed ? text.unmarkOffering : text.markOffering}
                    onClick={() => {
                      applyWrite(
                        setOfferingCompleted(
                          { offeringId: offering.offeringId, completed: !offering.completed },
                          { started },
                        ),
                      )
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="sheet-block">
        <h2>{text.giftPreferencesTitle}</h2>
        {item.giftSaveReadingNotice ? (
          <p className="alert" role="status">
            {item.giftSaveReadingNotice.message}
          </p>
        ) : null}
        {item.giftUniversal ? (
          <p className="body-text">{item.giftUniversal.message}</p>
        ) : null}
        {item.giftPreferences.length === 0 && !item.giftUniversal && !item.giftSaveReadingNotice ? (
          <p className="body-text">{text.giftPreferencesEmpty}</p>
        ) : null}
        {item.giftPreferences.length > 0 ? (
          <ul className="gift-preference-list">
            {item.giftPreferences.map((row) => (
              <li key={`${row.npcId}-${row.grade}`} className="gift-preference-row">
                <span>
                  {row.npcName.text} · {row.gradeName.text}
                </span>
                {language === 'pt-BR' &&
                (!row.npcName.ptBrResolved || !row.gradeName.ptBrResolved) ? (
                  <span className="alert">{text.ptBrUnconfirmed}</span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="sheet-block">
        <h2>{text.preferenceTitle}</h2>
        <div className="preference-actions">
          <button
            className="button"
            type="button"
            aria-pressed={item.preference === 'sell'}
            onClick={() => {
              applyWrite(setPreference({ itemId: item.id, preference: 'sell' }, { started }))
            }}
          >
            {text.preferenceSell}
          </button>
          <button
            className="button"
            type="button"
            aria-pressed={item.preference === 'keep'}
            onClick={() => {
              applyWrite(setPreference({ itemId: item.id, preference: 'keep' }, { started }))
            }}
          >
            {text.preferenceKeep}
          </button>
          <button
            className="button"
            type="button"
            aria-pressed={item.preference === null}
            onClick={() => {
              applyWrite(setPreference({ itemId: item.id, preference: null }, { started }))
            }}
          >
            {text.preferenceNone}
          </button>
        </div>
      </section>
    </section>
  )
}
