import type { ItemListFilterOption } from '../runtime/item-list-options.ts'
import type { ItemListControls, ItemListSort } from '../types/catalog.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { filterSelectsNeedPtBrWarning } from './item-list-ui.ts'

const SORT_ORDER: ItemListSort[] = [
  'name-asc',
  'name-desc',
  'quantity-asc',
  'quantity-desc',
  'sell-value-asc',
  'sell-value-desc',
]

type ItemListControlsPanelProps = {
  language: UiLanguage
  idPrefix: 'search' | 'inventory'
  controls: ItemListControls
  typeOptions: ItemListFilterOption[]
  groupOptions: ItemListFilterOption[]
  onControlsChange: (partial: Partial<ItemListControls>) => void
}

function sortLabel(sort: ItemListSort, language: UiLanguage): string {
  const text = copy[language]
  switch (sort) {
    case 'name-asc':
      return text.sortNameAsc
    case 'name-desc':
      return text.sortNameDesc
    case 'quantity-asc':
      return text.sortQuantityAsc
    case 'quantity-desc':
      return text.sortQuantityDesc
    case 'sell-value-asc':
      return text.sortSellValueAsc
    case 'sell-value-desc':
      return text.sortSellValueDesc
    default:
      return text.sortNameAsc
  }
}

export function ItemListControlsPanel({
  language,
  idPrefix,
  controls,
  typeOptions,
  groupOptions,
  onControlsChange,
}: ItemListControlsPanelProps) {
  const text = copy[language]
  const typeId = `${idPrefix}-type-filter`
  const groupId = `${idPrefix}-group-filter`
  const sortId = `${idPrefix}-sort`
  const showPtBrWarning = filterSelectsNeedPtBrWarning(language, typeOptions, groupOptions)

  return (
    <div className="list-controls-block">
      <div className="list-controls">
        <div className="field">
          <label htmlFor={typeId}>{text.filterType}</label>
          <select
            id={typeId}
            value={controls.typeFilter}
            onChange={(event) => onControlsChange({ typeFilter: event.target.value })}
          >
            <option value="all">{text.filterAll}</option>
            {typeOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.displayName.text}
              </option>
            ))}
            <option value="no-type">{text.filterNoType}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={groupId}>{text.filterIngredientGroup}</label>
          <select
            id={groupId}
            value={controls.groupFilter}
            onChange={(event) => onControlsChange({ groupFilter: event.target.value })}
          >
            <option value="all">{text.filterAll}</option>
            {groupOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.displayName.text}
              </option>
            ))}
            <option value="no-group">{text.filterNoGroup}</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={sortId}>{text.sortLabel}</label>
          <select
            id={sortId}
            value={controls.sort}
            onChange={(event) => onControlsChange({ sort: event.target.value as ItemListSort })}
          >
            {SORT_ORDER.map((sort) => (
              <option key={sort} value={sort}>
                {sortLabel(sort, language)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {showPtBrWarning ? <p className="alert">{text.ptBrUnconfirmed}</p> : null}
    </div>
  )
}