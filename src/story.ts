import type { CutsceneState, Line } from './types'

export const rivals = [
  {
    name: 'Weevil Underwood',
    title: 'DER INSEKTENMEISTER',
    quote: 'Meine Strategie wird dich in die Knie zwingen!',
    card: 35052053,
  },
  {
    name: 'Mai Valentine',
    title: 'DIE HARPYIEN-KÖNIGIN',
    quote: 'Zeig mir, ob du wirklich das Zeug zum Duellanten hast.',
    card: 76812113,
  },
  {
    name: 'Joey Wheeler',
    title: 'DER AUFSTEIGER',
    quote: 'Zeit für ein Duell, Kumpel! Ich gebe alles!',
    card: 74677422,
  },
  {
    name: 'Seto Kaiba',
    title: 'DER RIVALE',
    quote: 'Gegen meine Drachen hast du keine Chance.',
    card: 89631139,
  },
  {
    name: 'Yami Yugi',
    title: 'DER KÖNIG DER SPIELE',
    quote: 'Das Herz der Karten wird über dieses Duell entscheiden.',
    card: 46986414,
  },
]
export const portraits = [
  '/home/weevil-underwood.png',
  '/home/mai-valentine.png',
  '/home/joey-wheeler.png',
  '/home/seto-kaiba.png',
  '/home/yami-yugi.png',
]
export const story: Record<CutsceneState['kind'], Line[][]> = {
  before: [
    [
      { speaker: 'narrator', text: 'Am Hafen versperrt dir ein grinsender Duellant den Weg.' },
      {
        speaker: 'rival',
        text: 'Na, ein Neuling? Mein Deck wird dich schneller umzingeln, als du Karten ziehen kannst!',
      },
      { speaker: 'player', text: 'Dann finde ich eben einen Weg durch deine Verteidigung.' },
    ],
    [
      {
        speaker: 'narrator',
        text: 'Zwischen den Bäumen wartet Mai bereits auf die nächste Herausforderung.',
      },
      {
        speaker: 'rival',
        text: 'Du hast es also bis hierher geschafft. Hoffentlich hast du mehr zu bieten als große Worte.',
      },
      { speaker: 'player', text: 'Finden wir es im Duell heraus.' },
    ],
    [
      { speaker: 'rival', text: 'Hey! Du bist auch auf dem Weg nach oben, was? Ich bin Joey!' },
      { speaker: 'player', text: 'Ich bin bereit. Aber leicht mache ich es dir nicht.' },
      {
        speaker: 'rival',
        text: 'Genau das wollte ich hören! Los, zeigen wir allen ein richtig gutes Duell!',
      },
    ],
    [
      { speaker: 'narrator', text: 'Kaiba wartet bereits. Sein Blick fällt auf dein Deck.' },
      {
        speaker: 'rival',
        text: 'Du hast einige Duelle gewonnen. Gegen mich wird dir das wenig nützen.',
      },
      { speaker: 'player', text: 'Das werden wir sehen.' },
      { speaker: 'rival', text: 'Bereite dich vor. Ich dulde keinen Gegner, der sich zurückhält.' },
    ],
    [
      {
        speaker: 'narrator',
        text: 'Im letzten Licht des Tages betrittst du die Arena. Yugi wartet bereits.',
      },
      {
        speaker: 'rival',
        text: 'Du hast einen langen Weg hinter dir. Dein Deck erzählt die Geschichte jedes einzelnen Duells.',
      },
      { speaker: 'player', text: 'Und jetzt schreiben wir das letzte Kapitel.' },
      {
        speaker: 'rival',
        text: 'Dann lass uns mit allem antreten, was wir gelernt haben. Zeit für ein Duell!',
      },
    ],
  ],
  victory: [
    [
      {
        speaker: 'rival',
        text: 'Was?! Du bist tatsächlich durchgekommen? Das war noch nicht mein bestes Deck!',
      },
      { speaker: 'narrator', text: 'Weevil tritt beiseite. Der Weg zur nächsten Runde ist frei.' },
    ],
    [
      {
        speaker: 'rival',
        text: 'Nicht schlecht. Du hast einen kühlen Kopf bewahrt, auch als es schwierig wurde.',
      },
      {
        speaker: 'rival',
        text: 'Nimm diese Erfahrung mit. Die nächsten Gegner werden es dir nicht leichter machen.',
      },
    ],
    [
      { speaker: 'rival', text: 'Wow, das war knapp! Ich dachte wirklich, ich hätte dich schon.' },
      {
        speaker: 'rival',
        text: 'Du hast dir den Sieg verdient. Mach weiter und gewinn das Turnier!',
      },
    ],
    [
      { speaker: 'rival', text: 'Unmöglich ... Meine Drachen wurden besiegt?' },
      {
        speaker: 'rival',
        text: 'Genieße deinen Sieg. Beim nächsten Mal werde ich vorbereitet sein.',
      },
    ],
    [
      {
        speaker: 'rival',
        text: 'Ein unglaubliches Duell. Du hast deinen Karten bis zum Schluss vertraut.',
      },
      {
        speaker: 'player',
        text: 'Danke, Yugi. Ohne die Duelle auf dem Weg hierher hätte ich es nicht geschafft.',
      },
      { speaker: 'rival', text: 'Der Titel gehört dir. Du bist der neue König der Spiele!' },
    ],
  ],
  defeat: [
    [
      {
        speaker: 'rival',
        text: 'Hehe! Ich habe dich gewarnt. Gegen mich kommt man nicht so leicht an!',
      },
      {
        speaker: 'narrator',
        text: 'Dein Turnierlauf endet, doch jede gewonnene Seele bleibt bei dir.',
      },
    ],
    [
      {
        speaker: 'rival',
        text: 'Du hast Potenzial. Komm wieder, wenn du deinem Deck noch mehr vertraust.',
      },
      {
        speaker: 'narrator',
        text: 'Dein Turnierlauf endet, doch jede gewonnene Seele bleibt bei dir.',
      },
    ],
    [
      {
        speaker: 'rival',
        text: 'Puh! Das war ein tolles Duell. Beim nächsten Mal sieht es vielleicht ganz anders aus.',
      },
      {
        speaker: 'narrator',
        text: 'Dein Turnierlauf endet, doch jede gewonnene Seele bleibt bei dir.',
      },
    ],
    [
      {
        speaker: 'rival',
        text: 'Du hast Einsatz gezeigt. Doch um mich zu besiegen, brauchst du mehr als das.',
      },
      {
        speaker: 'narrator',
        text: 'Dein Turnierlauf endet, doch jede gewonnene Seele bleibt bei dir.',
      },
    ],
    [
      {
        speaker: 'rival',
        text: 'Ein Sieg entscheidet nicht darüber, was für ein Duellant du bist.',
      },
      {
        speaker: 'rival',
        text: 'Bleib bei deinen Karten. Ich freue mich auf unser nächstes Duell.',
      },
    ],
  ],
}
