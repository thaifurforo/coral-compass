export const t52GiftSource = {
  id: 'gift-jogo-t52',
  name: 'Conferência de presentes no jogo pela mantenedora (T-52)',
  kind: 'game-gift',
  url: 'https://github.com/thaifurforo/coral-compass/issues/194',
  capturedAt: '2026-12-29',
}

// ID do item → grau geral conferido no jogo (#194, seção 1.2).
export const t52ConfirmedGenerals = new Map([
  ['amaranth', 'dislike'],
  ['barley', 'dislike'],
  ['barley-beer', 'like'],
  ['beer', 'like'],
  ['coffee', 'like'],
  ['daffodil', 'like'],
  ['green-tea', 'like'],
  ['helixpur-blossom-honey', 'neutral'],
  ['large-gesha-coffee', 'like'],
  ['mango', 'neutral'],
  ['marinethorn-blossom-honey', 'neutral'],
  ['papaya-juice', 'neutral'],
  ['petalia-honey', 'neutral'],
  ['pickled-eggplant', 'neutral'],
  ['soybean', 'dislike'],
  ['wheat', 'dislike'],
])

// IDs de personagem e item → grau conferido para o par (#194, seções 1.1, 1.3 e 1.4).
export const t52ConfirmedPairs = new Map([
  ['denali:bluebell-blossom-honey', 'neutral'],
  ['denali:helixpur-blossom-honey', 'neutral'],
  ['denali:marinethorn-blossom-honey', 'neutral'],
  ['denali:petalia-honey', 'neutral'],
  ['semeru:bluebell-blossom', 'neutral'],
  ['semeru:helixpur-blossom', 'neutral'],
  ['semeru:marinethorn-blossom', 'neutral'],
  ['semeru:petalia', 'neutral'],
  ['macy:coconut', 'dislike'],
  ['macy:mangosteen', 'dislike'],
  ['raj:tomato', 'like'],
  ['noah:yogurt', 'hate'],
  ['princess-miranjani:fairy-rose', 'like'],

  // Ressalva de Macy: membros identificados e produtos diretos de um só ingrediente.
  ['macy:coconut-de-mer', 'neutral'],
  ['macy:coral-tall-coconut', 'neutral'],
  ['macy:macapuno-coconut', 'neutral'],
  ['macy:coral-tall-kaya-jam', 'neutral'],
  ['macy:de-mer-kaya-jam', 'neutral'],
  ['macy:kaya-jam', 'neutral'],
  ['macy:macapuno-kaya-jam', 'neutral'],
  ['macy:whole-coconut-drink', 'neutral'],

  ['archie:beer', 'hate'],
  ['archie:coconut', 'neutral'],
  ['jack:black-truffle-oil', 'love'],
  ['king-krakatoa:kiracha-sauce', 'like'],

  ['emma:clam-shell', 'love'],
  ['emma:flame-scallop', 'love'],
  ['emma:wool-cloth', 'like'],
  ['ben:goat-yogurt', 'dislike'],
  ['oliver:bell-pepper', 'hate'],
  ['oliver:hot-pepper', 'hate'],
  ['luke:bronze-ore', 'like'],
  ['luke:ruby', 'like'],
])
