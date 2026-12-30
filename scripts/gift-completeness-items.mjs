// Identidades conferidas na captura oficial e na chave básica de DT_InventoryItems.
const animal = (title, itemKey, groups = []) => ({
  title, page: title, itemKey, infobox: true, type: 'animal-product', groups,
})
// Origem da cadeia de insumos das linhas nominais de Artisan Equipment e Farm animal.
const artisan = (origin) => (title, label = title, giftGroups = []) => ({
  title, page: 'Artisan Equipment', label, reportType: 'artisan-product',
  giftGroups: ['artisan', `${origin}-artisan`, ...giftGroups],
})
const land = artisan('land')
const ocean = artisan('ocean')
const named = (title, page, reportType, giftGroups) => ({ title, page, reportType, giftGroups })
const farmProduct = (title, needle, giftGroups) => ({ ...named(title, 'Farm animal', 'animal-product', giftGroups), needle })
const rawMilk = ['milk', 'animal-product']
const rawEgg = ['egg', 'animal-product']

export const giftItems = [
  animal('Feather', '32004'),
  animal('Gesha coffee bean', '32003'),
  animal('Large starlet milk', '31041', ['any-milk', 'any-edible-ingredient']),
  animal('Small starlet milk', '31039', ['any-milk', 'any-edible-ingredient']),
  { title: 'Failed dish', page: 'Failed dish', itemKey: '80084', inventoryName: '???',
    infobox: true, baseOnly: true, reportType: 'food' },
  land('Aged barley beer'),
  land('Aged beer'),
  land('Aged coffee'),
  land('Aged gesha coffee'),
  land('Aged large gesha coffee', 'Large Aged Gesha Coffee'),
  land('Aged sake'),
  ocean('Black oil'),
  land('Buffalo butter'),
  land('Buffalo cheese', undefined, ['cheese']),
  land('Buffalo cheese wheel', undefined, ['cheese']),
  ocean('Cara mayonnaise', undefined, ['mayonnaise']),
  ocean('Century cara egg', 'Cara century egg'),
  land('Century duck egg'),
  land('Century egg'),
  land('Century ostrich egg', 'Century Ostritch Egg'),
  land('Century quail egg', 'Century Quaill Egg'),
  land('Fermented cheese'),
  land('Fermented cheese wheel'),
  land('Fermented goat cheese'),
  land('Gesha coffee', undefined, ['coffee']),
  ocean('Large black oil'),
  land('Large buffalo butter'),
  ocean('Large cara mayonnaise', undefined, ['mayonnaise']),
  ocean('Large century cara egg', 'Large cara century egg'),
  land('Large century duck egg'),
  land('Large century egg'),
  land('Large century quail egg', 'Large Century Quaill Egg'),
  ocean('Large mermoo butter'),
  ocean('Large salted cara egg', 'Large cara salted egg'),
  land('Large salted ostrich egg', 'Large ostritch salted egg'),
  ocean('Large seashroud yarn'),
  land('Large wool cloth', undefined, ['cloth']),
  ocean('Mermoo butter'),
  ocean('Mermoo cheese', undefined, ['cheese']),
  land('Ostrich mayonnaise', 'Ostritch mayonnaise', ['mayonnaise']),
  land('Rice vinegar'),
  ocean('Salted cara egg', 'Cara salted egg'),
  land('Salted ostrich egg', 'Ostritch salted egg'),
  ocean('Seashroud yarn'),
  named('Black pearl', 'Shell cluck', 'animal-product'),
  named('White pearl', 'Shell cluck', 'animal-product'),
  named('Mermoo milk', 'Mermoo', 'animal-product', rawMilk),
  named('Deepvoid ink', 'Ink Hog', 'animal-product'),
  named('Buffalo milk', 'Buffalo', 'animal-product', rawMilk),
  farmProduct('Cara egg', 'Cara egg.png', rawEgg),
  farmProduct('Large cara egg', 'Cara egg L.png', rawEgg),
  farmProduct('Large deepvoid ink', 'Deepvoid ink L.png'),
  farmProduct('Large mermoo milk', 'Mermoo milk L.png', rawMilk),
  farmProduct('Large ostrich egg', 'Ostritch egg L.png', rawEgg),
  farmProduct('Ostrich egg', 'Ostritch egg.png', rawEgg),
  ocean('Mermoo cheese wheel', 'Large mermoo cheese wheel', ['cheese']),
  named('Earth geode', 'Blacksmith', 'geode'),
  named('Fire geode', 'Blacksmith', 'geode'),
  named('Mystery geode', 'Blacksmith', 'geode'),
  named('Water geode', 'Blacksmith', 'geode'),
  named('Wind geode', 'Gem', 'geode'),
  named('Pearl', 'Dinda'),
  named('Blue dye', 'Alice'),
  named('Green dye', 'Alice'),
  named('Purple dye', 'Alice'),
  named('Red dye', 'Alice'),
  named('Yellow dye', 'Alice'),
  named('Temperature machine', 'Ranch'),
  named('Warp Sesajen', 'Lake Temple'),
]

export const missingGiftItems = [
  { title: 'Wild seeds', itemKey: '21049', type: 'seed', reason: 'Chave de inventário 21049; semente fora da política P-REF2, com ficha e grau confirmados.' },
  { title: 'Kombucha', type: 'artisan-product', reason: 'Tabela Aging Barrel e linhas Gifts identificam o produto; falta comprovação de que é um item disponível na versão do jogo (sem chave de inventário na captura).' },
  { title: 'Black rose', type: 'flower', reason: 'Linha de Noah e texto fora do inventário; falta comprovar item, distinguindo a rosa de outros itens ou referências à personagem.' },
  { title: 'Coconut oil', itemKey: '41432', type: 'artisan-product', reason: 'Chave de inventário 41432; Sunny identifica o óleo direto de coco/canola. Oil press (rev. 27020) não traz a linha nominal de obtenção para publicar o item.' },
  { title: 'Peas kimchi', type: 'artisan-product', reason: 'O inventário traz Pea kimchi (41248); falta conferir o resultado nominal de Pickled peas no barril oficial antes de vincular.' },
  { title: 'Dried sea mushroom', type: 'artisan-product', reason: 'O inventário traz Sea mushroom chips (41304); falta linha nominal do desidratador para confirmar a identidade e distingui-la de outros produtos de Sea mushroom.' },
  { title: 'Starfruit wine', type: 'artisan-product', reason: 'O inventário traz Star fruit wine (41224); falta linha nominal do barril para verificar se a fonte trata do mesmo resultado.' },
  { title: 'Fermented buffalo cheese', itemKey: '41354', type: 'artisan-product', reason: 'Chave 41354; Artisan Equipment nomeia só Fermented buffalo cheese wheel, que já está publicado. Falta linha nominal do queijo sem wheel.' },
  { title: 'Tofu', type: 'artisan-product', reason: 'A tabela Cheese Press cita 40 e Soybean; falta comprovação de que o item está disponível na versão atual (sem chave de inventário na captura).' },
]

export const excludedFandomPages = new Map([
  ['Artisan product.', 'rascunho genérico marcado para exclusão'],
  ['Fruit juice', 'verbete que a fonte marca como removido; a regra de grupo não é um item'],
  ['Wakame weed', 'verbete que a fonte marca como removido'],
])
