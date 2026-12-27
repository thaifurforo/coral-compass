import { getRecipe, type RecipeSheet } from '../runtime/get-recipe.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'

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

export function RecipeSheetScreen({
  recipeId,
  language,
  onBack,
}: {
  recipeId: string
  language: UiLanguage
  onBack: () => void
}) {
  const text = copy[language]
  const result = getRecipe({ recipeId, language })

  if (!result.ok) {
    return (
      <section>
        <button className="button" type="button" onClick={onBack}>
          {text.backToItem}
        </button>
        <p className="alert">{text.recipeMissing}</p>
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
        {text.backToItem}
      </button>
      <div className="sheet-heading">
        <CatalogIcon icon={recipe.icon} name={recipe.displayName.text} language={language} />
        <div>
          <h1>{recipe.displayName.text}</h1>
          {language === 'pt-BR' && !recipe.displayName.ptBrConfirmed ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
          {recipe.icon.status === 'missing' ? <p className="alert">{text.iconMissing}</p> : null}
        </div>
      </div>
      <p className="body-text">
        {kindLabel} · {text.recipeYield} {recipe.outputQuantity}
      </p>
      <h2>{text.ingredientsTitle}</h2>
      <ul className="ingredient-list">
        {recipe.ingredients.map((ingredient) => (
          <li key={ingredient.position} className="ingredient-row">
            <CatalogIcon
              icon={ingredient.icon}
              name={ingredient.displayName.text}
              language={language}
            />
            <span>
              {ingredient.displayName.text} · {ingredient.quantity}
            </span>
            {language === 'pt-BR' && !ingredient.displayName.ptBrConfirmed ? (
              <span className="alert">{text.ptBrUnconfirmed}</span>
            ) : null}
            {ingredient.icon.status === 'missing' ? (
              <span className="alert">{text.iconMissing}</span>
            ) : null}
          </li>
        ))}
      </ul>
      {recipe.utensilName ? (
        <>
          <h2>{text.utensilTitle}</h2>
          <p className="ingredient-row">
            {recipe.utensilIcon ? (
              <CatalogIcon
                icon={recipe.utensilIcon}
                name={recipe.utensilName.text}
                language={language}
              />
            ) : null}
            <span>{recipe.utensilName.text}</span>
            {language === 'pt-BR' && !recipe.utensilName.ptBrConfirmed ? (
              <span className="alert">{text.ptBrUnconfirmed}</span>
            ) : null}
          </p>
        </>
      ) : null}
      {recipe.machineName ? (
        <>
          <h2>{text.machineTitle}</h2>
          <p className="ingredient-row">
            {recipe.machineIcon ? (
              <CatalogIcon
                icon={recipe.machineIcon}
                name={recipe.machineName.text}
                language={language}
              />
            ) : null}
            <span>{recipe.machineName.text}</span>
            {language === 'pt-BR' && !recipe.machineName.ptBrConfirmed ? (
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
      {recipe.unlockName ? (
        <>
          <h2>{text.unlockTitle}</h2>
          <p className="body-text">{recipe.unlockName.text}</p>
          {language === 'pt-BR' && !recipe.unlockName.ptBrConfirmed ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
        </>
      ) : null}
      <p className="support">{text.recipeIconHint}</p>
    </section>
  )
}
