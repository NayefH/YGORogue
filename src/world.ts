export type WorldObject = {
  x: number
  y: number
  type: 'rival' | 'shop' | 'chest' | 'npc' | 'landmark'
  id?: string
}
export type WorldRegion = { name: string; theme: string; rival?: number; objects: WorldObject[] }
export type WorldNpc = {
  name: string
  kind: 'gift' | 'heal' | 'coins' | 'side'
  dialogue: string
  used: string
  card?: number
  amount?: number
  color: string
}

const rival: WorldObject = { x: 7, y: 2, type: 'rival' }
const chest: WorldObject = { x: 11, y: 5, type: 'chest' }
const shop: WorldObject = { x: 3, y: 5, type: 'shop' }
const npc = (id: string, x = 3, y = 7): WorldObject => ({ type: 'npc', id, x, y })
const landmark = (id: string): WorldObject => ({ type: 'landmark', id, x: 5, y: 3 })

export const landmarks: Record<
  string,
  {
    name: string
    description: string
    reward: string
    kind: 'gold' | 'heal' | 'card'
    amount?: number
    card?: number
  }
> = {
  grove: {
    name: 'Alter Hain',
    description: 'Zwischen den Wurzeln glitzert ein vergessener Münzbeutel.',
    reward: 'Du findest 35 Münzen im alten Hain.',
    kind: 'gold',
    amount: 35,
  },
  fountain: {
    name: 'Basarbrunnen',
    description: 'Das kühle Wasser erfrischt müde Duellanten.',
    reward: 'Der Brunnen stellt bis zu 800 Life Points wieder her.',
    kind: 'heal',
    amount: 800,
  },
  wreck: {
    name: 'Schiffswrack',
    description: 'In einem wasserdichten Behälter liegt eine seltene Karte.',
    reward: 'Im Wrack findest du den Flammenschwertkämpfer!',
    kind: 'card',
    card: 45231177,
  },
  tablet: {
    name: 'Steintafel',
    description: 'Ein Geheimfach verbirgt einen kleinen Schatz.',
    reward: 'Hinter der Steintafel findest du 50 Münzen.',
    kind: 'gold',
    amount: 50,
  },
}

// Nine places form a 3×3 island; adjacent edges always lead back to one another.
export const regions: WorldRegion[] = [
  {
    name: 'Duellanten-Hafen',
    theme: 'coast',
    rival: 0,
    objects: [rival, shop, chest, npc('solomon')],
  },
  {
    name: 'Wald der Prüfungen',
    theme: 'forest',
    objects: [chest, npc('tea', 3, 5), npc('rex', 11, 7), landmark('grove'), npc('bonz', 11, 3)],
  },
  {
    name: 'Harpyien-Garten',
    theme: 'garden',
    rival: 1,
    objects: [rival, chest, npc('tristan', 3, 5)],
  },
  {
    name: 'Basar der Duellanten',
    theme: 'market',
    objects: [shop, chest, npc('bakura', 7, 2), npc('keith', 11, 7), landmark('fountain')],
  },
  {
    name: 'Sonnenarena',
    theme: 'sunset',
    rival: 2,
    objects: [rival, shop, chest, npc('serenity', 3, 7), npc('espa', 11, 7)],
  },
  {
    name: 'Blaue Lagune',
    theme: 'lagoon',
    objects: [chest, npc('mako', 7, 2), npc('tea', 3, 5), landmark('wreck')],
  },
  {
    name: 'Drachenklippen',
    theme: 'cliff',
    rival: 3,
    objects: [rival, chest, npc('rex', 3, 5), npc('lumis', 11, 7)],
  },
  {
    name: 'Tempel der Erinnerungen',
    theme: 'desert',
    objects: [
      chest,
      npc('ishizu', 7, 2),
      npc('bakura', 3, 5),
      landmark('tablet'),
      npc('odion', 11, 7),
    ],
  },
  {
    name: 'Arena des Pharaos',
    theme: 'final',
    rival: 4,
    objects: [rival, shop, chest, npc('pegasus', 3, 7)],
  },
]

export const worldNpcs: Record<string, WorldNpc> = {
  solomon: {
    name: 'Solomon Muto',
    kind: 'gift',
    dialogue:
      'Ein gutes Deck wächst mit seinem Duellanten. Diese Karte soll dich auf deiner Reise begleiten.',
    used: 'Pass gut auf deine Karten auf. Sie werden dir den Weg zeigen.',
    card: 91152256,
    color: 'sage',
  },
  tea: {
    name: 'Téa Gardner',
    kind: 'heal',
    dialogue: 'Du siehst erschöpft aus. Mach eine Pause, bevor du weiterziehst!',
    used: 'Du schaffst das! Deine Freunde feuern dich an.',
    color: 'rose',
  },
  tristan: {
    name: 'Tristan Taylor',
    kind: 'coins',
    dialogue:
      'Ich habe ein paar Münzen übrig. Vielleicht findest du damit beim Händler etwas Nützliches.',
    used: 'Halt durch! Der nächste Gegner ist bestimmt schon in der Nähe.',
    amount: 40,
    color: 'brown',
  },
  serenity: {
    name: 'Serenity Wheeler',
    kind: 'heal',
    dialogue: 'Joey gibt immer sein Bestes. Ich helfe dir, dich auf euer Duell vorzubereiten.',
    used: 'Ich drücke euch beiden die Daumen!',
    color: 'rose',
  },
  ishizu: {
    name: 'Ishizu Ishtar',
    kind: 'gift',
    dialogue:
      'Das Schicksal hat uns zusammengeführt. Nimm diese Karte und entscheide selbst, welchen Weg du gehst.',
    used: 'Die Zukunft ist nicht in Stein gemeißelt. Vertraue deinen Entscheidungen.',
    card: 15025844,
    color: 'sand',
  },
  bakura: {
    name: 'Ryo Bakura',
    kind: 'gift',
    dialogue:
      'Zwischen den Ruinen habe ich eine Karte gefunden. Sie könnte dir bei deinen Duellen helfen.',
    used: 'Ich frage mich, welche Geheimnisse der Tempel noch verbirgt.',
    card: 41392891,
    color: 'sage',
  },
  rex: {
    name: 'Rex Raptor',
    kind: 'side',
    dialogue:
      'Denkst du, du bist bereit für meine Drachen? Ein Sieg bringt dir eine Karte und 40 Münzen.',
    used: 'Du hast gewonnen! Meine Drachen brauchen wohl noch etwas Training.',
    card: 28279543,
    color: 'red',
  },
  mako: {
    name: 'Mako Tsunami',
    kind: 'side',
    dialogue:
      'Wie die Wellen gebe ich niemals auf! Fordere mich heraus und gewinne eine Karte und 40 Münzen.',
    used: 'Ein großartiges Duell! Ich hoffe, wir begegnen uns eines Tages wieder.',
    card: 3643300,
    color: 'blue',
  },
  keith: {
    name: 'Bandit Keith',
    kind: 'side',
    dialogue:
      'Du willst eine zusätzliche Herausforderung? Besieg mich und kassiere eine Karte und 40 Münzen.',
    used: 'Genieß deinen Sieg, solange du noch kannst.',
    card: 14898066,
    color: 'red',
  },
  pegasus: {
    name: 'Maximillion Pegasus',
    kind: 'side',
    dialogue:
      'Bevor du ins Finale gehst: Wie wäre es mit einem kleinen Spiel? Ein Sieg bringt eine Karte und 40 Münzen.',
    used: 'Ein fabelhaftes Duell! Ich bin gespannt, wie weit du noch kommst.',
    card: 42386471,
    color: 'sand',
  },
  bonz: {
    name: 'Bonz',
    kind: 'side',
    dialogue:
      'Meine Zombies lauern schon im Wald! Besiege sie und gewinne eine Karte und 40 Münzen.',
    used: 'Meine Zombies brauchen wohl eine längere Ruhepause.',
    card: 66672569,
    color: 'sage',
  },
  odion: {
    name: 'Odion',
    kind: 'side',
    dialogue:
      'Die Wächter des Tempels prüfen deine Stärke. Ein Sieg bringt dir eine Karte und 40 Münzen.',
    used: 'Du hast die Prüfung der Wächter bestanden.',
    card: 47986555,
    color: 'sand',
  },
  espa: {
    name: 'Espa Roba',
    kind: 'side',
    dialogue:
      'Ich sehe ein Duell gegen meine Maschinen voraus! Ein Sieg bringt dir eine Karte und 40 Münzen.',
    used: 'Deine Strategie konnte ich nicht vorhersehen.',
    card: 75559356,
    color: 'blue',
  },
  lumis: {
    name: 'Lumis',
    kind: 'side',
    dialogue:
      'Kannst du die Geheimnisse hinter meiner Maske durchschauen? Gewinne eine Karte und 40 Münzen.',
    used: 'Du hast das Geheimnis meiner Maske gelüftet.',
    card: 47060154,
    color: 'red',
  },
}
