import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as auditScript from './audit-catalog.mjs';

const { auditCatalog } = auditScript;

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

test('só chama de truncado o cabeçalho que começa como IHDR', async () => {
  const { pngStructureIssue } = await import('./audit-catalog.mjs');
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const truncated = Buffer.concat([signature, Buffer.from([0, 0, 0, 13]), Buffer.from('IHDR'), Buffer.alloc(4)]);
  const otherChunk = Buffer.concat([signature, Buffer.alloc(4), Buffer.from('IDAT'), Buffer.alloc(4)]);

  assert.equal(pngStructureIssue(signature), 'cabecalho-png-truncado');
  assert.equal(pngStructureIssue(truncated), 'cabecalho-png-truncado');
  assert.equal(pngStructureIssue(otherChunk), 'arquivo-invalido');
});

test('registra cabeçalho PNG truncado com motivo específico', async (t) => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'coral-audit-'));
  t.after(() => rm(tempRoot, { recursive: true, force: true }));
  const catalog = fixture();
  const header = await readFile(path.join(catalogRoot, 'icons', 'turnip.png'));
  await writeFile(path.join(tempRoot, 'missing.png'), header.subarray(0, 24));

  const result = auditCatalog(catalog, tempRoot);

  assert.ok(result.gaps.some((gap) => gap.kind === 'item' && gap.id === 'product' && gap.reason === 'cabecalho-png-truncado'));
  assert.equal(result.totals.invalidIconFiles, 2);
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
  const recipeLinks = catalog.recipes.filter((recipe) => !recipe.outputGroupId && recipe.outputItemId
    && !catalog.icons.some((icon) => icon.termId === recipe.termId && icon.iconStatus !== 'missing'));

  assert.equal(result.totals.unconfirmed, missingTranslations);
  assert.equal(result.totals.englishReview, englishReview);
  assert.equal(result.totals.itemIcons, [...itemTermIds].filter((id) => missingIconTermIds.has(id)).length);
  assert.equal(result.totals.groupIcons, [...groupTermIds].filter((id) => missingIconTermIds.has(id)).length);
  assert.equal(result.totals.recipeLinks, recipeLinks.length);
  assert.equal(result.links.length, recipeLinks.length);
});

test('pede uma imagem por item e reúne os vínculos com as receitas', () => {
  const catalog = fixture();
  const audit = auditCatalog(catalog, catalogRoot);
  const batch = auditScript.buildReviewBatch(audit, 'revisão-a');
  const requests = batch.entries.filter((entry) => entry.category === 'icons');
  const product = requests.find((entry) => entry.id === 'product');
  const translation = batch.entries.find((entry) => entry.category === 'translations' && entry.id === 'missing-translation');

  assert.equal(batch.revision, 'revisão-a');
  assert.equal(requests.length, 2);
  assert.equal(product.original, 'Missing Translation');
  assert.deepEqual(product.links.filter((link) => link.kind === 'recipe').map((link) => link.id), ['recipe-a', 'recipe-b']);
  assert.match(product.attachment, /\.ingest\/review-attachments\/item-product\.png/);
  assert.ok(product.context.some((context) => context.includes('Busca')));
  assert.ok(product.attemptedSources.length > 0);
  assert.ok(translation.suggestions.length >= 2);
  assert.ok(batch.entries.find((entry) => entry.id === 'missing-source').suggestions.some((suggestion) =>
    suggestion.includes('Sem Fonte') && suggestion.includes('não confirmado')));
  assert.deepEqual(batch.totals.icons, { assessed: 2, resolved: 0, pending: 2, duplicateRequests: 0 });

  catalog.recipes.reverse();
  catalog.terms.reverse();
  assert.deepEqual(auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão-a'), batch);
  catalog.terms.find((term) => term.id === 'missing-translation').nameEn = 'Updated original';
  const next = auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão-b');
  assert.equal(next.entries.find((entry) => entry.id === 'product').key, product.key);
  assert.equal(next.entries.find((entry) => entry.id === 'missing-translation').key, translation.key);
});

test('desbloqueio já vinculado a termo pendente gera só um pedido, com todas as receitas', () => {
  const catalog = fixture();
  catalog.terms.push({ id: 'rank-c', kind: 'unlock', nameEn: 'Reach Town Rank C', ptBrStatus: 'unconfirmed', sourceId: 'source-ok' });
  catalog.recipes[0].unlockTermId = 'rank-c';
  const audit = auditCatalog(catalog, catalogRoot);
  const batch = auditScript.buildReviewBatch(audit, 'revisão');
  const requests = batch.entries.filter((entry) => entry.original === 'Reach Town Rank C');

  assert.equal(requests.length, 1);
  assert.equal(requests[0].id, 'rank-c');
  assert.deepEqual(requests[0].links.map((link) => link.id), ['recipe-a', 'recipe-b']);
  assert.equal(batch.totals.translations.assessed, catalog.terms.length);
});

test('receita que produz um grupo não usa a imagem de um membro como atalho', () => {
  const catalog = fixture();
  catalog.recipes[0].outputGroupId = 'group';
  const audit = auditCatalog(catalog, catalogRoot);
  const batch = auditScript.buildReviewBatch(audit, 'revisão');

  assert.ok(!audit.links.some((link) => link.recipeId === 'recipe-a'));
  assert.ok(batch.entries.some((entry) => entry.category === 'icons' && entry.id === 'recipe-a'));
});

test('só pede revisão do inglês sem evidência', () => {
  const catalog = fixture();
  catalog.sources.push({ id: 'game-text', kind: 'game-text', name: 'Conferência na tela' });
  catalog.terms.push(
    { id: 'proven-english', kind: 'item', nameEn: 'Sea Horse', namePtBr: 'Sea Horse', ptBrStatus: 'game-shows-english', sourceId: 'game-text' },
  );
  const audit = auditCatalog(catalog, catalogRoot);
  const batch = auditScript.buildReviewBatch(audit, 'revisão');

  assert.equal(audit.totals.englishReview, 2);
  assert.equal(audit.gaps.find((gap) => gap.id === 'proven-english').reason, 'ingles-comprovado');
  assert.ok(!batch.entries.some((entry) => entry.id === 'proven-english'));
  assert.match(batch.entries.find((entry) => entry.id === 'intentional-english').reason, /evidência/i);
  assert.equal(batch.totals.translations.assessed, catalog.terms.length + 1);
  for (const { assessed, resolved, pending, duplicateRequests } of Object.values(batch.totals)) {
    assert.equal(resolved + pending, assessed);
    assert.equal(duplicateRequests, 0);
  }

  const markdown = auditScript.renderReviewBatch(batch);
  assert.match(markdown, /Outro texto.*: _/);
  assert.match(markdown, /imagem.*do próprio jogo ou da wiki oficial/i);
});

test('lote vazio exclui nome preservado e aprovação editorial com referência válida', () => {
  const catalog = {
    sources: [
      { id: 'wiki', kind: 'wiki' },
      { id: 'preserved', kind: 'preserved-name' },
      { id: 'editorial', kind: 'editorial' },
    ],
    terms: [
      { id: 'alice', kind: 'npc', nameEn: 'Alice', namePtBr: 'Alice', ptBrStatus: 'preserved-name', sourceId: 'wiki', ptBrSourceId: 'preserved', ptBrReference: 'nome próprio' },
      { id: 'unlock', kind: 'unlock', nameEn: 'Started with', namePtBr: 'Disponível desde o início', ptBrStatus: 'editorial-approved', sourceId: 'wiki', ptBrSourceId: 'editorial', ptBrReference: 'aprovação registrada' },
    ],
  };
  const batch = auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão');

  assert.deepEqual(batch.entries, []);
  assert.deepEqual(batch.totals.translations, { assessed: 2, resolved: 2, pending: 0, duplicateRequests: 0 });
  assert.deepEqual(batch.totals.icons, { assessed: 0, resolved: 0, pending: 0, duplicateRequests: 0 });
  assert.match(auditScript.renderReviewBatch(batch), /Nenhuma pendência/);
});

test('inclui aprovação editorial com fonte errada no lote de traduções', () => {
  const catalog = {
    sources: [{ id: 'wiki', kind: 'wiki' }],
    terms: [{ id: 'unlock', kind: 'unlock', nameEn: 'Started with', namePtBr: 'Desde o início', ptBrStatus: 'editorial-approved', sourceId: 'wiki', ptBrSourceId: 'wiki', ptBrReference: 'aprovação registrada' }],
  };

  const batch = auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão');
  const entry = batch.entries.find((candidate) => candidate.id === 'unlock');

  assert.equal(entry.category, 'translations');
  assert.match(entry.reason, /evidência/i);
  assert.ok(entry.suggestions.some((suggestion) => suggestion.includes('Desde o início')));
});

test('oferece alternativas contextualizadas e campo livre para termo comum não confirmado', () => {
  const batch = auditScript.buildReviewBatch(auditCatalog(fixture(), catalogRoot), 'revisão');
  const entry = batch.entries.find((candidate) => candidate.id === 'missing-translation');
  const section = auditScript.renderReviewBatch(batch).split('### Missing Translation')[1].split('### ')[0];

  assert.equal(entry.category, 'translations');
  assert.ok(entry.suggestions.length >= 2);
  assert.ok(entry.suggestions.some((suggestion) => suggestion.includes(entry.context[0])));
  assert.match(section, /Outro texto ou observação: _+/);
});

test('pede arquivos identificados para ícones de item, grupo e receita sem produto', () => {
  const catalog = fixture();
  catalog.items[0].id = 'produto / especial';
  catalog.recipes[0].outputItemId = 'produto / especial';
  catalog.recipes[1].outputItemId = 'produto / especial';
  catalog.recipes.push({ id: 'sem-produto', termId: 'receita-sem-produto', kind: 'crafting' });
  catalog.terms.push({ id: 'receita-sem-produto', kind: 'recipe', nameEn: 'Standalone Recipe', ptBrStatus: 'unconfirmed', sourceId: 'source-ok' });

  const batch = auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão');
  const icons = batch.entries.filter((entry) => entry.category === 'icons');

  for (const [kind, id, filename] of [
    ['item', 'produto / especial', 'item-produto%20%2F%20especial.png'],
    ['ingredient-group', 'group', 'ingredient-group-group.png'],
    ['recipe', 'sem-produto', 'recipe-sem-produto.png'],
  ]) {
    const entry = icons.find((candidate) => candidate.kind === kind && candidate.id === id);
    assert.ok(entry, `deve pedir o ícone de ${kind}`);
    assert.ok(entry.attachment.includes(`.ingest/review-attachments/${filename}`));
  }
});

test('oferece alternativas e campo livre para tradução pendente', () => {
  const catalog = fixture();
  catalog.sources.push({ id: 'game-text', kind: 'game-text' });
  catalog.terms.push(
    { id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', ptBrStatus: 'unconfirmed', sourceId: 'source-ok' },
  );

  const batch = auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão');
  const entry = batch.entries.find((candidate) => candidate.id === 'npc-example');
  const section = auditScript.renderReviewBatch(batch).split('### Example NPC')[1]?.split('### ')[0];

  assert.ok(entry.suggestions?.length >= 2, 'toda tradução pendente deve oferecer alternativas');
  assert.match(section, /Outro texto ou observação: _+/);
});

test('balanço acusa pedido omitido ou repetido depois de emitido', () => {
  const audit = auditCatalog(fixture(), catalogRoot);
  const batch = auditScript.buildReviewBatch(audit, 'revisão');
  const icons = batch.entries.filter(({ category }) => category === 'icons');
  const omitted = auditScript.summarizeReview(audit, batch.entries.filter((entry) => entry !== icons[0])).icons;
  const repeated = auditScript.summarizeReview(audit, [...batch.entries, icons[0]]).icons;

  assert.equal(omitted.assessed, 2);
  assert.equal(omitted.resolved, 0);
  assert.notEqual(omitted.resolved + omitted.pending, omitted.assessed);
  assert.equal(repeated.duplicateRequests, 1);
  assert.match(auditScript.renderReviewBatch({ ...batch, totals: { ...batch.totals, icons: omitted } }), /Balanço de ícones não fecha/);
});

test('PNG utilizável no produto encaminha receita ausente ou inválida para ajuste interno', async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'coral-audit-'));
  try {
    const catalog = fixture();
    await writeFile(path.join(tempRoot, 'product.png'), await readFile(path.join(catalogRoot, 'icons/seafood-jerky.png')));
    catalog.icons[0].assetPath = 'product.png';
    catalog.recipes[1].termId = 'recipe-b';
    catalog.icons.push({ termId: 'recipe-b', iconStatus: 'informed', assetPath: 'bad.png', sourceId: 'source-ok' });
    await writeFile(path.join(tempRoot, 'bad.png'), 'Não é PNG');

    const audit = auditCatalog(catalog, tempRoot);
    const batch = auditScript.buildReviewBatch(audit, 'revisão');
    const adjustments = batch.entries.filter((entry) => entry.adjustment);
    assert.deepEqual(adjustments.map(({ id }) => id), ['recipe-a', 'recipe-b']);
    assert.ok(adjustments.every((entry) => !entry.attachment && entry.adjustment.includes('product.png')));
    assert.ok(!batch.entries.some((entry) => entry.category === 'icons' && entry.id === 'product'));
    assert.deepEqual(batch.totals.icons, { assessed: 4, resolved: 1, pending: 3, duplicateRequests: 0 });
  assert.ok(audit.review.icons.targets.some((entry) => entry.adjustment && entry.id === 'recipe-a'));
    assert.match(auditScript.renderReviewBatch(batch), /ajustes internos: 2/);
    const section = auditScript.renderReviewBatch(batch).split('## Ajustes internos')[1];
    assert.match(section, /não precisam de resposta/);
    assert.doesNotMatch(section, /Anexo:/);
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
});

test('desbloqueios com o mesmo original reúnem IDs, receitas e candidatos divergentes', () => {
  const catalog = fixture();
  const original = 'Reach Town Rank C';
  for (const [index, candidate] of ['Atinja o nível C', 'Alcance a classificação C'].entries()) {
    const id = `rank-${index}`;
    catalog.terms.push({ id, kind: 'unlock', nameEn: original, namePtBr: candidate, ptBrStatus: 'unconfirmed', sourceId: 'source-ok' });
    catalog.recipes[index].unlockTermId = id;
  }
  catalog.recipes.push({ id: 'recipe-c', termId: 'intentional-english', kind: 'crafting', unlockText: original });
  catalog.sources.push({ id: 'unlock-trace', name: 'Tabela de criação', kind: 'wiki' });
  catalog.fieldTraces.push({ entityKind: 'recipe', entityId: 'recipe-c', fieldName: 'unlock', sourceId: 'unlock-trace' });

  const batch = auditScript.buildReviewBatch(auditCatalog(catalog, catalogRoot), 'revisão');
  const requests = batch.entries.filter((entry) => entry.original === original);
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0].links.map((link) => link.id), ['recipe-a', 'recipe-b', 'recipe-c', 'rank-0', 'rank-1']);
  assert.match(requests[0].reason, /divergentes/i);
  assert.match(requests[0].suggestions.join(' '), /Atinja o nível C/);
  assert.match(requests[0].suggestions.join(' '), /Alcance a classificação C/);
  assert.ok(requests[0].registeredSources.includes('Wiki oficial: Tabela de criação'));
  assert.deepEqual(requests[0].attemptedSources, []);
  assert.equal(batch.totals.translations.assessed, catalog.terms.length - 1);
});

test('Markdown separa fonte cadastrada, tentativa e resultado e explica como devolver o lote', () => {
  const batch = auditScript.buildReviewBatch(auditCatalog(fixture(), catalogRoot), 'revisão');
  const translation = batch.entries.find(({ id }) => id === 'missing-translation');
  const group = batch.entries.find(({ id }) => id === 'group');
  assert.deepEqual(translation.attemptedSources, []);
  assert.ok(translation.registeredSources.some((source) => source.includes('Fonte')));
  assert.ok(group.attemptedSources.some((source) => source.includes('PNG inválido')));
  assert.ok(!group.attemptedSources.some((source) => source.includes('Wiki oficial')));

  const markdown = auditScript.renderReviewBatch(batch);
  assert.match(markdown, /Fontes cadastradas: /);
  assert.match(markdown, /Tentativas e resultados: Sem registro/);
  assert.match(markdown.split('## Balanço')[0], /\.ingest\/review-batch-respondido\.md[\s\S]*\.ingest\/review-attachments\/[\s\S]*privado/);

  const documented = {
    terms: [{ id: 'any-gem', kind: 'ingredient-group', nameEn: 'Any gem', ptBrStatus: 'unconfirmed' }],
    ingredientGroups: [{ id: 'any-gem', termId: 'any-gem' }],
  };
  const documentedBatch = auditScript.buildReviewBatch(auditCatalog(documented, catalogRoot), 'revisão');
  assert.match(auditScript.renderReviewBatch(documentedBatch), /Wiki oficial — sem imagem própria do grupo/);
});
