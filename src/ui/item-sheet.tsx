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

function recipeUseLabel(use: ItemSheet['uses'][number], language: UiLanguage): string {
  const text = copy[language]
  const parts = [use.recipeName.text]
  if (use.productName && use.productName.text !== use.recipeName.text) {
    parts.push(use.productName.text)
  }
  const hasDirect = use.relations.some((relation) => relation.via === 'name')
  const hasGroup = use.relations.some((relation) => relation.via === 'group')
  const describeRelations = hasDirect && hasGroup
  for (const relation of use.relations) {
    if (relation.via === 'name' && describeRelations) {
      parts.push(text.useDirectRelation)
    }
    if (relation.via === 'group') {
      const groupName = relation.groupName?.text ?? null
      if (describeRelations) {
        parts.push(groupName ? `${text.useGroupRelation} ${groupName}` : text.useGroupRelation)
      } else if (groupName) {
        parts.push(groupName)
      }
    }
  }
  for (const equipment of use.equipment) {
    parts.push(equipment.displayName.text)
  }
  return parts.join(' · ')
}

function hasUnresolvedPtBr(names: Array<{ ptBrResolved: boolean } | null>): boolean {
  return names.some((name) => name !== null && !name.ptBrResolved)
}

function hasMissingIcon(icons: Array<{ status: string } | null>): boolean {
  return icons.some((icon) => icon?.status === 'missing')
}

function productionTitle(kind: string, text: (typeof copy)[UiLanguage]): string {
  if (kind === 'processing') {
    return text.processingKind
  }
  if (kind === 'crafting') {
    return text.craftingKind
  }
  return text.productionTitle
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

        {item.producingRecipes.map((entry, index) => {
          const controlKey = productionControlKey(index)
          return (
            <section
              className="sheet-block sheet-block-production"
              key={`${entry.kind}:${entry.recipeId}`}
            >
              <h2>{productionTitle(entry.kind, text)}</h2>
              {entry.opensRecipe ? (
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
                    {item.producingRecipes.length > 1 ? (
                      <span className="search-result-meta">{text.productionSharedRecipe}</span>
                    ) : null}
                    <span className="search-result-meta">{text.useOpensRecipe}</span>
                  </span>
                </button>
              ) : (
                <p className="support production-shared-note">{text.productionSameRecipe}</p>
              )}
              {entry.methods.map((method) => (
                <div className="production-method" key={method.recipeId}>
                  <ul className="production-ingredient-list">
                    {method.ingredients.map((ingredient, ingredientIndex) => (
                      <li
                        className="production-ingredient"
                        key={`${method.recipeId}-${ingredientIndex}`}
                      >
                        {ingredient.kind === 'alternative' && ingredient.alternatives?.length ? (
                          ingredient.alternatives.map((alternative) => (
                            <CatalogIcon
                              key={alternative.id}
                              icon={alternative.icon}
                              name={alternative.displayName.text}
                              language={language}
                            />
                          ))
                        ) : (
                          <CatalogIcon
                            icon={ingredient.icon}
                            name={ingredient.displayName.text}
                            language={language}
                          />
                        )}
                        <span className="production-ingredient-name">
                          {ingredient.displayName.text} · {ingredient.quantity}
                        </span>
                        {language === 'pt-BR' &&
                        hasUnresolvedPtBr([
                          ingredient.displayName,
                          ...(ingredient.alternatives?.map((entry) => entry.displayName) ?? []),
                        ]) ? (
                          <span className="alert">{text.ptBrUnconfirmed}</span>
                        ) : null}
                        {hasMissingIcon([
                          ingredient.icon,
                          ...(ingredient.alternatives?.map((entry) => entry.icon) ?? []),
                        ]) ? (
                          <span className="alert">{text.iconMissing}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                  {method.equipment.length > 0 ? (
                    <p className="production-equipment">
                      {method.equipment.map((equipment, equipmentIndex) => (
                        <span
                          className="production-equipment-item"
                          key={`${equipment.kind}:${equipmentIndex}`}
                        >
                          <CatalogIcon
                            icon={equipment.icon}
                            name={equipment.displayName.text}
                            language={language}
                          />
                          <span>{equipment.displayName.text}</span>
                          {language === 'pt-BR' && !equipment.displayName.ptBrResolved ? (
                            <span className="alert">{text.ptBrUnconfirmed}</span>
                          ) : null}
                          {equipment.icon.status === 'missing' ? (
                            <span className="alert">{text.iconMissing}</span>
                          ) : null}
                        </span>
                      ))}
                    </p>
                  ) : null}
                </div>
              ))}
            </section>
          )
        })}

        <section className="sheet-block sheet-block-uses">
          <h2>{text.usesTitle}</h2>
          {item.uses.length === 0 && item.artisanUses.every((use) => use.recipeLinked) ? (
            <>
              <p className="body-text">{text.noRecipeUse}</p>
              {!item.artisanInformed ? (
                <p className="alert">{`${text.artisanTitle}: ${text.artisanMissing}.`}</p>
              ) : null}
            </>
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
                    {use.relations
                      .filter((relation) => relation.groupIcon !== null)
                      .map((relation) => (
                        <CatalogIcon
                          key={`group:${relation.groupId}`}
                          icon={relation.groupIcon ?? { status: 'missing' }}
                          name={relation.groupName?.text ?? ''}
                          language={language}
                        />
                      ))}
                    {use.equipment.map((equipment) => (
                      <CatalogIcon
                        key={`${equipment.kind}:${equipment.id}`}
                        icon={equipment.icon}
                        name={equipment.displayName.text}
                        language={language}
                      />
                    ))}
                    <span className="use-button-body">
                      <span className="search-result-name">{recipeUseLabel(use, language)}</span>
                      {language === 'pt-BR' &&
                      hasUnresolvedPtBr([
                        use.recipeName,
                        use.productName,
                        ...use.relations.map((relation) => relation.groupName),
                        ...use.equipment.map((equipment) => equipment.displayName),
                      ]) ? (
                        <span className="alert">{text.ptBrUnconfirmed}</span>
                      ) : null}
                      {hasMissingIcon([
                        use.recipeIcon,
                        ...use.relations.map((relation) => relation.groupIcon),
                        ...use.equipment.map((equipment) => equipment.icon),
                      ]) ? (
                        <span className="alert">{text.iconMissing}</span>
                      ) : null}
                      <span className="search-result-meta">{text.useOpensRecipe}</span>
                    </span>
                  </button>
                </li>
              ))}
              {item.artisanUses
                .filter((use) => !use.recipeLinked)
                .map((use, index) => (
                  <li key={`artisan:${use.productItemId}:${use.machineTermId}:${index}`}>
                    <p className="body-text artisan-info">
                      <CatalogIcon
                        icon={use.productIcon}
                        name={use.productName.text}
                        language={language}
                      />
                      <CatalogIcon
                        icon={use.machineIcon}
                        name={use.machineName.text}
                        language={language}
                      />
                      <span className="artisan-info-body">
                        <span className="search-result-name">
                          {use.productName.text} · {use.machineName.text}
                        </span>
                        {language === 'pt-BR' &&
                        hasUnresolvedPtBr([use.productName, use.machineName]) ? (
                          <span className="alert">{text.ptBrUnconfirmed}</span>
                        ) : null}
                        {hasMissingIcon([use.productIcon, use.machineIcon]) ? (
                          <span className="alert">{text.iconMissing}</span>
                        ) : null}
                        <span className="search-result-meta">{text.artisanInfo}</span>
                      </span>
                    </p>
                  </li>
                ))}
            </ul>
          )}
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
