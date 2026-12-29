import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { auditCatalog } from './audit-catalog.mjs';

const catalogRoot = path.resolve('catalog');

function fixture() {
  return {
    sources: [{ id: 'source-ok', name: 'Fonte', kind: 'wiki', url: 'https://example.test', capturedAt: '2026-01-01' }],
    terms: [
      { id: 'missing-translation', kind: 'item', nameEn: 'Missing Translation', namePtBr: '', ptBrStatus: 'unconfirmed', sourceId: 'source-ok' },
      { id: 'missing-source', kind: 'item', nameEn: 'No Source', namePtBr: 'Sem Fonte', ptBrStatus: 'confirmed', sourceId: 'missing-source-id' },
      { id: 'intentional-english', kind: 'item', nameEn: 'Sea Dragon', namePtBr: 'Sea Dragon', ptBrStatus: 'game-shows-english', sourceId: 'source-ok' },
    ],
    items: [{ id: 'product', termId: 'missing-translation' }],
    ingredientGroups: [{ id: 'group', termId: 'missing-source' }],
    recipes: [
      { id: 'recipe-a', termId: 'intentional-english', kind: 'crafting', outputItemId: 'product', unlockText: 'Reach Town Rank C' },
      { id: 'recipe-b', termId: 'intentional-english', kind: 'crafting', outputItemId: 'product', unlockText: 'Reach Town Rank C' },
    ],
    icons: [
      { termId: 'missing-translation', assetPath: 'missing.png', iconStatus: 'informed', sourceId: 'source-ok' },
      { termId: 'missing-source', assetPath: '../package.json', iconStatus: 'informed', sourceId: 'source-ok' },
    ],
    fieldTraces: [],
  };
}

test('retorna o formato documentado e deduplica lacunas por tipo, id e campo', () => {
  const result = auditCatalog(fixture(), catalogRoot);

  assert.ok(Array.isArray(result.gaps));
  assert.ok(Array.isArray(result.links));
  assert.ok(result.totals && typeof result.totals === 'object');
  for (const key of ['unconfirmed', 'englishReview', 'unlockTexts', 'unlockRecipes', 'itemIcons', 'groupIcons', 'recipeLinks']) {
    assert.equal(typeof result.totals[key], 'number', `totals.${key} deve ser numérico`);
  }
  for (const gap of result.gaps) {
    assert.equal(typeof gap.kind, 'string');
    assert.equal(typeof gap.id, 'string');
    assert.equal(typeof gap.field, 'string');
    assert.equal(typeof gap.reason, 'string');
  }
  const keys = result.gaps.map(({ kind, id, field }) => `${kind}/${id}/${field}`);
  assert.equal(new Set(keys).size, keys.length, 'cada lacuna deve aparecer uma vez por entidade e campo');
});

test('registra arquivo e fonte inválidos no ícone da receita e mantém o vínculo com o produto', () => {
  const catalog = fixture();
  catalog.terms.push({
    id: 'recipe-term', kind: 'recipe', nameEn: 'Recipe', namePtBr: 'Receita',
    ptBrStatus: 'confirmed', sourceId: 'source-ok',
  });
  catalog.recipes.push({ id: 'recipe-invalid-icon', termId: 'recipe-term', kind: 'crafting', outputItemId: 'product' });
  catalog.icons.push({
    termId: 'recipe-term', assetPath: 'absent-recipe.png', iconStatus: 'informed', sourceId: 'missing-icon-source',
  });

  const result = auditCatalog(catalog, catalogRoot);

  assert.ok(result.links.some((link) => link.recipeId === 'recipe-invalid-icon' && link.itemId === 'product'));
  assert.ok(result.gaps.some((gap) => gap.kind === 'recipe' && gap.id === 'recipe-invalid-icon' && gap.field === 'assetPath' && gap.reason === 'arquivo-ausente'));
  assert.ok(result.gaps.some((gap) => gap.kind === 'recipe' && gap.id === 'recipe-invalid-icon' && gap.field === 'sourceId' && gap.reason === 'fonte-ausente'));
});

test('rejeita PNG sem bloco IDAT', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'coral-audit-'));
  try {
    // IHDR de 1×1 RGBA com CRC válido, seguido diretamente de IEND.
    const header = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000049454e44ae426082', 'hex');
    await writeFile(path.join(tempRoot, 'no-idat.png'), header);
    const catalog = {
      sources: [{ id: 'game-text', kind: 'game-text' }],
      terms: [{ id: 'item-term', kind: 'item', nameEn: 'Item', namePtBr: 'Item', ptBrStatus: 'confirmed', sourceId: 'game-text' }],
      items: [{ id: 'item', termId: 'item-term' }],
      icons: [{ termId: 'item-term', assetPath: 'no-idat.png', iconStatus: 'informed', sourceId: 'game-text' }],
    };

    const result = auditCatalog(catalog, tempRoot);

    assert.ok(result.gaps.some((gap) => gap.kind === 'item' && gap.id === 'item' && gap.field === 'assetPath' && gap.reason === 'arquivo-invalido'));
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});

test('separa tradução ausente, fonte inexistente e inglês intencional', () => {
  const result = auditCatalog(fixture(), catalogRoot);
  const gapFor = (id, field) => result.gaps.find((gap) => gap.id === id && gap.field === field);

  assert.ok(gapFor('missing-translation', 'namePtBr'), 'texto pt-BR ausente deve ser apontado');
  assert.ok(gapFor('missing-source', 'sourceId'), 'referência a fonte ausente deve ser apontada');
  assert.ok(result.totals.unconfirmed >= 1);
  assert.ok(result.totals.englishReview >= 1, 'inglês intencional deve ser contado para revisão');
  assert.ok(gapFor('intentional-english', 'ptBrStatus'), 'inglês intencional deve registrar a evidência pendente');
  assert.equal(gapFor('intentional-english', 'namePtBr'), undefined);
});

test('detecta arquivo de ícone inválido e registra vínculos de receita com produto', () => {
  const result = auditCatalog(fixture(), catalogRoot);

  assert.ok(result.gaps.some((gap) => gap.field === 'assetPath' && gap.reason === 'arquivo-ausente'), 'arquivo ausente deve gerar lacuna');
  const invalidPathGap = result.gaps.find((gap) => gap.field === 'assetPath' && gap.reason === 'arquivo-invalido');
  assert.ok(invalidPathGap, 'caminho fora da raiz deve ser inválido');
  assert.equal(JSON.stringify(invalidPathGap).includes('../package.json'), false, 'não deve expor caminho local inválido');
  assert.ok(result.links.some((link) => link.recipeId === 'recipe-a' && link.itemId === 'product'));
  assert.equal(result.totals.recipeLinks, result.links.length);
});

test('deduplica textos de desbloqueio repetidos, preservando a contagem de receitas', () => {
  const result = auditCatalog(fixture(), catalogRoot);

  assert.equal(result.totals.unlockTexts, 1);
  assert.equal(result.totals.unlockRecipes, 2);
});

test('não conta como pendência o desbloqueio com tradução editorial válida', () => {
  const catalog = fixture();
  catalog.sources.push({ id: 'editorial', kind: 'editorial' });
  const unlock = {
    id: 'unlock', kind: 'unlock', nameEn: 'Reach Town Rank C', namePtBr: 'Alcance a Classificação da Cidade C',
    ptBrStatus: 'editorial-approved', sourceId: 'source-ok', ptBrSourceId: 'editorial', ptBrReference: 'decisão',
  };
  catalog.terms.push(unlock);
  catalog.recipes[0].unlockTermId = unlock.id;

  const result = auditCatalog(catalog, catalogRoot);
  assert.equal(result.totals.unlockTexts, 1);
  assert.equal(result.totals.unlockRecipes, 1);
  assert.deepEqual(result.gaps.find((gap) => gap.kind === 'unlock')?.recipeIds, ['recipe-b']);

  delete unlock.ptBrReference;
  assert.equal(auditCatalog(catalog, catalogRoot).totals.unlockRecipes, 2);
  unlock.ptBrReference = 'decisão';
  unlock.ptBrSourceId = 'source-ok';
  assert.equal(auditCatalog(catalog, catalogRoot).totals.unlockRecipes, 2);
});

test('audita o catálogo corrente com contagens derivadas e sem fixar números históricos', async () => {
  const catalog = JSON.parse(await readFile(path.resolve('catalog/catalog.json'), 'utf8'));
  const result = auditCatalog(catalog, catalogRoot);
  const missingTranslations = catalog.terms.filter((term) => term.ptBrStatus === 'unconfirmed').length;
  const englishReview = catalog.terms.filter((term) => term.ptBrStatus === 'game-shows-english').length;
  const itemTermIds = new Set(catalog.items.map((item) => item.termId));
  const groupTermIds = new Set(catalog.ingredientGroups.map((group) => group.termId));
  const missingIconTermIds = new Set(catalog.icons.filter((icon) => icon.iconStatus === 'missing').map((icon) => icon.termId));
  const recipeLinks = catalog.recipes.filter((recipe) => recipe.outputItemId && !catalog.icons.some((icon) => icon.termId === recipe.termId && icon.iconStatus !== 'missing'));

  assert.equal(result.totals.unconfirmed, missingTranslations);
  assert.equal(result.totals.englishReview, englishReview);
  assert.equal(result.totals.itemIcons, [...itemTermIds].filter((id) => missingIconTermIds.has(id)).length);
  assert.equal(result.totals.groupIcons, [...groupTermIds].filter((id) => missingIconTermIds.has(id)).length);
  assert.equal(result.totals.recipeLinks, recipeLinks.length);
  assert.equal(result.links.length, recipeLinks.length);
});
