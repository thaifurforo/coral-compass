import type {
  CatalogDocument,
  CatalogItem,
  CatalogRecipe,
  GameIcon,
  GameTerm,
  RecipeIngredient,
} from '../types/catalog.ts'

function term(id: string, kind: string, nameEn: string, namePtBr: string): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr,
    ptBrStatus: 'confirmed',
    sourceId: `source-${id}`,
  }
}

function item(id: string, termId = id): CatalogItem {
  return { id, termId, sellable: true, hasQuality: true, museumDonatable: false }
}

function icon(termId: string): GameIcon {
  return {
    termId,
    assetPath: `icons/${termId}.png`,
    iconStatus: 'informed',
    sourceId: `source-${termId}`,
  }
}

function ingredient(
  recipeId: string,
  position: number,
  quantity: number,
  input: { itemId?: string; groupId?: string; alternativeKey?: string | null },
): RecipeIngredient {
  return {
    recipeId,
    position,
    quantity,
    itemId: input.itemId ?? null,
    groupId: input.groupId ?? null,
    alternativeKey: input.alternativeKey ?? null,
  }
}

/**
 * Catálogo público reduzido com os casos de borda da issue 216:
 * homônimos com IDs distintos, alternativa por método, equipamentos por método,
 * agregação por destino, relação direta e por grupo no mesmo destino, saída de
 * grupo, tipo desconhecido e fato artesanal sem receita equivalente.
 */
export function t216Catalog(): CatalogDocument {
  const terms: GameTerm[] = [
    term('wood', 'item', 'Wood', 'Madeira'),
    term('ore', 'item', 'Ore', 'Minério'),
    term('alt-a', 'item', 'Alt A', 'Alternativa A'),
    term('alt-b', 'item', 'Alt B', 'Alternativa B'),
    term('processed', 'item', 'Processed', 'Processado'),
    term('crafted', 'item', 'Crafted', 'Fabricado'),
    term('twin-a', 'item', 'Twin dish', 'Prato gêmeo'),
    term('twin-b', 'item', 'Twin dish', 'Prato gêmeo'),
    term('twin-output-a', 'item', 'Result A', 'Resultado A'),
    term('twin-output-b', 'item', 'Result B', 'Resultado B'),
    term('mixed-product', 'item', 'Mixed product', 'Produto misto'),
    term('dual-product', 'item', 'Dual product', 'Produto duplo'),
    term('group-only', 'item', 'Group-only item', 'Item só de grupo'),
    term('linked-product', 'item', 'Linked product', 'Produto ligado'),
    term('unlinked-product', 'item', 'Unlinked product', 'Produto sem receita'),
    term('unconfirmed-product', 'item', 'Unconfirmed product', 'Produto não confirmado'),
    term('unconfirmed-machine', 'machine', 'Unconfirmed machine', 'Máquina não confirmada'),
    term('artisan-item', 'item', 'Artisan input', 'Entrada artesanal'),
    term('warning-item', 'item', 'Warning input', 'Entrada com aviso'),
    term('plain', 'item', 'Plain', 'Simples'),
    term('pot', 'utensil', 'Pot', 'Panela'),
    term('machine-a', 'machine', 'Machine A', 'Máquina A'),
    term('machine-b', 'machine', 'Machine B', 'Máquina B'),
    term('any-material', 'ingredient-group', 'Any material', 'Qualquer material'),
    term('recipe-twin-a', 'recipe', 'Twin craft', 'Criação gêmea'),
    term('recipe-twin-b', 'recipe', 'Twin cook', 'Cozinha gêmea'),
    term('recipe-group-output', 'recipe', 'Group output', 'Saída em grupo'),
    term('recipe-consume-a', 'recipe', 'Consume A', 'Consome A'),
    term('recipe-consume-b', 'recipe', 'Consume B', 'Consome B'),
    term('recipe-method-a', 'recipe', 'Processed method A', 'Processado método A'),
    term('recipe-method-b', 'recipe', 'Processed method B', 'Processado método B'),
    term('recipe-mixed', 'recipe', 'Mixed recipe', 'Receita mista'),
    term('recipe-dual-cook', 'recipe', 'Dual cook', 'Cozinha dupla'),
    term('recipe-dual-process', 'recipe', 'Dual process', 'Processamento duplo'),
    term('recipe-linked', 'recipe', 'Linked recipe', 'Receita ligada'),
    term('recipe-mystery', 'recipe', 'Mystery recipe', 'Receita mistério'),
  ].map((entry) =>
    entry.id === 'unconfirmed-product' || entry.id === 'unconfirmed-machine'
      ? { ...entry, ptBrStatus: 'unconfirmed' }
      : entry,
  )

  const recipes: CatalogRecipe[] = [
    {
      id: 'recipe-twin-a',
      termId: 'recipe-twin-a',
      kind: 'crafting',
      utensilId: null,
      outputItemId: 'twin-a',
      outputQuantity: 1,
    },
    {
      id: 'recipe-twin-b',
      termId: 'recipe-twin-b',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'twin-b',
      outputQuantity: 1,
    },
    {
      id: 'recipe-group-output',
      termId: 'recipe-group-output',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'twin-a',
      outputQuantity: 1,
      outputGroupId: 'group-out',
    },
    {
      id: 'recipe-consume-a',
      termId: 'recipe-consume-a',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'twin-output-a',
      outputQuantity: 1,
    },
    {
      id: 'recipe-consume-b',
      termId: 'recipe-consume-b',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'twin-output-b',
      outputQuantity: 1,
    },
    {
      id: 'recipe-method-a',
      termId: 'recipe-method-a',
      kind: 'processing',
      utensilId: null,
      machineId: 'machine-a',
      outputItemId: 'processed',
      outputQuantity: 1,
    },
    {
      id: 'recipe-method-b',
      termId: 'recipe-method-b',
      kind: 'processing',
      utensilId: null,
      machineId: 'machine-b',
      outputItemId: 'processed',
      outputQuantity: 1,
    },
    {
      id: 'recipe-mixed',
      termId: 'recipe-mixed',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'mixed-product',
      outputQuantity: 1,
    },
    {
      id: 'recipe-dual-cook',
      termId: 'recipe-dual-cook',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'dual-product',
      outputQuantity: 1,
    },
    {
      id: 'recipe-dual-process',
      termId: 'recipe-dual-process',
      kind: 'processing',
      utensilId: null,
      machineId: 'machine-a',
      outputItemId: 'dual-product',
      outputQuantity: 1,
    },
    {
      id: 'recipe-linked',
      termId: 'recipe-linked',
      kind: 'processing',
      utensilId: null,
      machineId: 'machine-a',
      outputItemId: 'linked-product',
      outputQuantity: 1,
    },
    {
      id: 'recipe-mystery',
      termId: 'recipe-mystery',
      kind: 'mystery',
      utensilId: null,
      outputItemId: 'plain',
      outputQuantity: 1,
    },
  ]

  return {
    manifest: { catalogVersion: 'seed-t216', generatedAt: '2027-01-01' },
    sources: [],
    terms,
    items: [
      item('wood'),
      item('ore'),
      item('alt-a'),
      item('alt-b'),
      item('processed'),
      item('crafted'),
      item('twin-a'),
      item('twin-b'),
      item('twin-output-a'),
      item('twin-output-b'),
      item('mixed-product'),
      item('dual-product'),
      item('group-only'),
      item('linked-product'),
      item('unlinked-product'),
      item('unconfirmed-product'),
      item('artisan-item'),
      item('warning-item'),
      item('plain'),
    ],
    utensils: [{ id: 'pot', termId: 'pot' }],
    machines: [
      { id: 'machine-a', termId: 'machine-a' },
      { id: 'machine-b', termId: 'machine-b' },
    ],
    masteries: [],
    icons: terms.map((entry) =>
      entry.id === 'unconfirmed-product' || entry.id === 'unconfirmed-machine'
        ? { termId: entry.id, iconStatus: 'missing' }
        : icon(entry.id),
    ),
    itemPrices: [],
    plantingFacts: [],
    recipes,
    recipeIngredients: [
      ingredient('recipe-twin-a', 1, 1, { itemId: 'wood' }),
      ingredient('recipe-twin-b', 1, 1, { itemId: 'ore' }),
      ingredient('recipe-group-output', 1, 1, { itemId: 'wood' }),
      ingredient('recipe-consume-a', 1, 1, { itemId: 'twin-a' }),
      ingredient('recipe-consume-b', 1, 1, { itemId: 'twin-b' }),
      ingredient('recipe-method-a', 1, 1, { itemId: 'wood' }),
      ingredient('recipe-method-b', 1, 1, { groupId: 'any-material' }),
      ingredient('recipe-method-b', 2, 2, { itemId: 'alt-a', alternativeKey: 'choice' }),
      ingredient('recipe-method-b', 3, 2, { itemId: 'alt-b', alternativeKey: 'choice' }),
      ingredient('recipe-mixed', 1, 1, { itemId: 'wood' }),
      ingredient('recipe-mixed', 2, 1, { groupId: 'any-material' }),
      ingredient('recipe-dual-cook', 1, 1, { itemId: 'crafted' }),
      ingredient('recipe-dual-process', 1, 1, { itemId: 'crafted' }),
      ingredient('recipe-linked', 1, 1, { itemId: 'artisan-item' }),
      ingredient('recipe-mystery', 1, 1, { itemId: 'wood' }),
    ],
    ingredientGroups: [{ id: 'any-material', termId: 'any-material' }],
    ingredientGroupMembers: [
      { groupId: 'any-material', itemId: 'wood' },
      { groupId: 'any-material', itemId: 'group-only' },
    ],
    itemTypes: [],
    itemTypeMembers: [],
    artisanUses: [
      {
        itemId: 'artisan-item',
        machineTermId: 'machine-a',
        productItemId: 'linked-product',
        sourceId: 'wiki-artisan',
      },
      {
        itemId: 'artisan-item',
        machineTermId: 'machine-b',
        productItemId: 'unlinked-product',
        sourceId: 'wiki-artisan',
      },
      {
        itemId: 'warning-item',
        machineTermId: 'unconfirmed-machine',
        productItemId: 'unconfirmed-product',
        sourceId: 'wiki-artisan',
      },
    ],
    templeOfferings: [],
    offeringRequirements: [],
  }
}
