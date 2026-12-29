import { getRecipe, type RecipeGroupMemberView, type RecipeSheet } from '../runtime/recipes.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { QuantityField } from './QuantityField.tsx'
import { sheetControlKey } from './sheet-stack.ts'

function CatalogIcon({
  icon,
  name,
  language,
}: {
  icon: RecipeSheet['icon']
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

function ItemNameLink({
  itemId,
  name,
  language,
  onOpenItem,
  controlKey,
}: {
  itemId: string | null
  name: string
  language: UiLanguage
  onOpenItem?: (itemId: string, controlKey: string) => void
  controlKey: string
}) {
  const text = copy[language]
  if (!itemId || !onOpenItem) {
    return <span>{name}</span>
  }

  return (
    <button
      className="sheet-link"
      type="button"
      data-sheet-control={controlKey}
      onClick={() => onOpenItem(itemId, controlKey)}
      aria-label={`${name}. ${text.openItemSheet}`}
    >
      {name}
    </button>
  )
}

function IngredientStock({
  itemId,
  name,
  ownedQuantity,
  language,
  started,
  onStartedChange,
  inputId,
}: {
  itemId: string | null
  name: string
  ownedQuantity: number
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
  inputId: string
}) {
  const text = copy[language]

  return (
    <div className="sheet-stock">
      <p className="body-text">
        {text.inStock}: {ownedQuantity}
      </p>
      {itemId ? (
        <QuantityField
          itemId={itemId}
          name={name}
          quantity={ownedQuantity}
          language={language}
          started={started}
          onStartedChange={onStartedChange}
          inputId={inputId}
        />
      ) : null}
    </div>
  )
}

export function RecipeGroupItems({
  id,
  open,
  members,
  language,
  onOpenItem,
  controlKeyPrefix,
}: {
  id: string
  open: boolean
  members: RecipeGroupMemberView[]
  language: UiLanguage
  onOpenItem?: (itemId: string, controlKey: string) => void
  controlKeyPrefix: string
}) {
  const text = copy[language]

  return (
    <div id={id} hidden={!open}>
      {open ? (
        <>
          <h3>{text.groupItemsTitle}</h3>
          {members.length === 0 ? (
            <p className="body-text">{text.groupItemsEmpty}</p>
          ) : (
            <ul className="ingredient-list">
              {members.map((member) => (
                <li key={member.itemId} className="ingredient-row">
                  <CatalogIcon icon={member.icon} name={member.displayName.text} language={language} />
                  <div className="ingredient-body">
                    <ItemNameLink
                      itemId={member.itemId}
                      name={member.displayName.text}
                      language={language}
                      onOpenItem={onOpenItem}
                      controlKey={sheetControlKey(controlKeyPrefix, member.itemId)}
                    />
                    <p className="body-text">
                      {text.groupItemStock}: {member.ownedQuantity}
                    </p>
                    {language === 'pt-BR' && !member.displayName.ptBrResolved ? (
                      <span className="alert">{text.ptBrUnconfirmed}</span>
                    ) : null}
                    {member.icon.status === 'missing' ? (
                      <span className="alert">{text.iconMissing}</span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  )
}

export function RecipeSheetScreen({
  recipeId,
  language,
  started,
  onStartedChange,
  onBack,
  onOpenItem,
  openRow,
  onToggleGroupRow,
  backLabel,
}: {
  recipeId: string
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
  onBack: () => void
  onOpenItem?: (itemId: string, controlKey: string) => void
  openRow: number | null
  onToggleGroupRow: (row: number) => void
  backLabel?: string
}) {
  const text = copy[language]
  const result = getRecipe({ recipeId, language })

  if (!result.ok) {
    return (
      <section>
        <button className="button" type="button" onClick={onBack}>
          {backLabel ?? text.backToItem}
        </button>
        <p className="alert" data-sheet-title>{text.recipeMissing}</p>
      </section>
    )
  }

  const recipe = result.recipe
  const kindLabel =
    recipe.kind === 'crafting'
      ? text.craftingKind
      : recipe.kind === 'processing'
        ? text.processingKind
        : text.cookingKind

  return (
    <section className="recipe-sheet">
      <button className="button" type="button" onClick={onBack}>
        {backLabel ?? text.backToItem}
      </button>
      <div className="sheet-heading">
        <CatalogIcon icon={recipe.icon} name={recipe.displayName.text} language={language} />
        <div>
          <h1 data-sheet-title>
            <ItemNameLink
              itemId={recipe.outputItemId}
              name={recipe.displayName.text}
              language={language}
              onOpenItem={onOpenItem}
              controlKey="output"
            />
          </h1>
          {language === 'pt-BR' && !recipe.displayName.ptBrResolved ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
          {recipe.icon.status === 'missing' ? <p className="alert">{text.iconMissing}</p> : null}
        </div>
      </div>
      <p className="body-text">
        {kindLabel} · {text.recipeYield} {recipe.outputQuantity}
      </p>
      <IngredientStock
        itemId={recipe.outputItemId}
        name={recipe.displayName.text}
        ownedQuantity={recipe.ownedQuantity}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        inputId={`recipe-output-${recipe.outputItemId}`}
      />
      <h2>{text.ingredientsTitle}</h2>
      <ul className="ingredient-list">
        {recipe.ingredients.map((ingredient, index) => {
          const groupId = ingredient.groupId
          const groupListId = `recipe-group-items-${recipe.id}-${index}`
          const groupOpen = groupId !== null && openRow === index

          return (
            <li key={`${ingredient.kind}-${ingredient.displayName.text}-${index}`} className="ingredient-row">
              <CatalogIcon
                icon={ingredient.icon}
                name={ingredient.displayName.text}
                language={language}
              />
              <div className="ingredient-body">
                <span className="ingredient-label">
                  {groupId !== null ? (
                    <button
                      className="sheet-link"
                      type="button"
                      aria-expanded={groupOpen}
                      aria-controls={groupListId}
                      onClick={() => onToggleGroupRow(index)}
                    >
                      {ingredient.displayName.text}
                    </button>
                  ) : (
                    <ItemNameLink
                      itemId={ingredient.itemId}
                      name={ingredient.displayName.text}
                      language={language}
                      onOpenItem={onOpenItem}
                      controlKey={sheetControlKey('ingredient', index)}
                    />
                  )}
                  <span>· {ingredient.quantity}</span>
                </span>
                {language === 'pt-BR' && !ingredient.displayName.ptBrResolved ? (
                  <span className="alert">{text.ptBrUnconfirmed}</span>
                ) : null}
                {ingredient.icon.status === 'missing' ? (
                  <span className="alert">{text.iconMissing}</span>
                ) : null}
                {ingredient.kind === 'alternative' && ingredient.alternatives ? (
                  <ul className="ingredient-list">
                    {ingredient.alternatives.map((alternative) => (
                      <li key={alternative.id} className="ingredient-row">
                        <CatalogIcon
                          icon={alternative.icon}
                          name={alternative.displayName.text}
                          language={language}
                        />
                        <div className="ingredient-body">
                          <ItemNameLink
                            itemId={alternative.itemId}
                            name={alternative.displayName.text}
                            language={language}
                            onOpenItem={onOpenItem}
                      controlKey={sheetControlKey('alternative', index, alternative.id)}
                          />
                          {language === 'pt-BR' && !alternative.displayName.ptBrResolved ? (
                            <span className="alert">{text.ptBrUnconfirmed}</span>
                          ) : null}
                          <IngredientStock
                            itemId={alternative.itemId}
                            name={alternative.displayName.text}
                            ownedQuantity={alternative.ownedQuantity}
                            language={language}
                            started={started}
                            onStartedChange={onStartedChange}
                            inputId={`recipe-alternative-${recipe.id}-${index}-${alternative.id}`}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <IngredientStock
                    itemId={ingredient.itemId}
                    name={ingredient.displayName.text}
                    ownedQuantity={ingredient.ownedQuantity}
                    language={language}
                    started={started}
                    onStartedChange={onStartedChange}
                    inputId={`recipe-ingredient-${recipe.id}-${index}`}
                  />
                )}
                {groupId !== null ? (
                  <RecipeGroupItems
                    id={groupListId}
                    open={groupOpen}
                    members={ingredient.members ?? []}
                    language={language}
                    onOpenItem={onOpenItem}
                    controlKeyPrefix={sheetControlKey('ingredient', index, 'member')}
                  />
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
      {recipe.utensil ? (
        <>
          <h2>{text.utensilTitle}</h2>
          <p className="ingredient-row">
            <CatalogIcon
              icon={recipe.utensil.icon}
              name={recipe.utensil.displayName.text}
              language={language}
            />
            <span>{recipe.utensil.displayName.text}</span>
            {language === 'pt-BR' && !recipe.utensil.displayName.ptBrResolved ? (
              <span className="alert">{text.ptBrUnconfirmed}</span>
            ) : null}
          </p>
        </>
      ) : null}
      {recipe.machine ? (
        <>
          <h2>{text.machineTitle}</h2>
          <p className="ingredient-row">
            <CatalogIcon
              icon={recipe.machine.icon}
              name={recipe.machine.displayName.text}
              language={language}
            />
            <span>{recipe.machine.displayName.text}</span>
            {language === 'pt-BR' && !recipe.machine.displayName.ptBrResolved ? (
              <span className="alert">{text.ptBrUnconfirmed}</span>
            ) : null}
          </p>
        </>
      ) : null}
      {recipe.kind === 'processing' ? (
        <>
          <h2>{text.processingTimeTitle}</h2>
          <p className="body-text">
            {recipe.processingTimeStatus === 'informed' && recipe.processingTime
              ? recipe.processingTime
              : text.missingFact}
          </p>
        </>
      ) : null}
      {recipe.unlock ? (
        <>
          <h2>{text.unlockTitle}</h2>
          <p className="body-text">{recipe.unlock.displayName.text}</p>
          {language === 'pt-BR' && !recipe.unlock.displayName.ptBrResolved ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
        </>
      ) : null}
      <p className="support">{text.recipeIconHint}</p>
    </section>
  )
}
