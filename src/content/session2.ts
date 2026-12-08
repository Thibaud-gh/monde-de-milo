import type { Food, Trial } from './week1';
export const requestFood: Record<Food, string> = {
  apple: 'une pomme',
  banana: 'une banane',
  bread: 'du pain',
  water: 'de l’eau',
  milk: 'du lait',
  cheese: 'du fromage',
};
export function request(food: Food) {
  return `Je voudrais ${requestFood[food]}.`;
}
export function have(food: Food) {
  return `J’ai ${requestFood[food]}.`;
}
export function understandingPrompt(trial: Pick<Trial, 'food' | 'action'>) {
  return `${request(trial.food)} ${trial.action === 'show' ? 'Montre-moi !' : 'Donne-moi !'}`;
}
export const snackStory = [
  {
    audio: 's2-story-1',
    food: null,
    thought: null,
    hat: false,
    speaker: 'Milo',
    text: 'C’est l’heure du goûter. J’ai faim !',
    direction: 'Rub Milo’s tummy. Let your child watch; no question yet.',
  },
  {
    audio: 's2-story-2',
    food: null,
    thought: 'apple',
    hat: false,
    speaker: 'Milo',
    text: 'Je voudrais une pomme.',
    direction: 'Your child can give the real or pretend apple to the bear.',
  },
  {
    audio: 's2-story-apple-received',
    food: 'apple',
    thought: null,
    hat: false,
    speaker: 'Milo',
    text: 'Maintenant, j’ai une pomme. Miam, miam !',
    direction: 'Make Milo hold and nibble his apple.',
  },
  {
    audio: 's2-story-4',
    food: null,
    thought: 'water',
    hat: false,
    speaker: 'Milo',
    text: 'Maintenant, j’ai soif. Je voudrais de l’eau.',
    direction: 'Milo looks for his glass. Mime drinking.',
  },
  {
    audio: 's2-story-5',
    food: 'water',
    thought: null,
    hat: false,
    speaker: 'Milo',
    text: 'Merci ! Et toi, tu voudrais quoi ?',
    direction: 'Optional invitation: accept a word, expand it into a request, then serve her.',
  },
  {
    audio: 's2-request-cheese',
    food: null,
    thought: 'cheese',
    hat: true,
    speaker: 'Milo',
    text: 'Je voudrais du fromage.',
    direction: 'Put a toy or paper piece of cheese on Milo’s head. Pause so your child can spot it.',
  },
  {
    audio: 'cafe-story-3',
    food: null,
    thought: null,
    hat: true,
    speaker: 'Milo',
    text: 'Oh ! J’ai du fromage sur la tête ! Quel drôle de chapeau !',
    direction: 'Have Milo feel his head with his paw and discover the cheese.',
  },
  {
    audio: 's2-story-6',
    food: null,
    thought: null,
    hat: false,
    speaker: 'Milo',
    text: 'Quel bon goûter ! À bientôt !',
    direction: 'Wave together. The story can be read again whenever she wants.',
  },
] as const;
export const lessonMaterials =
  'Milo, the four familiar foods, milk and cheese (real, toy or drawn), two plates and a napkin. Print the plan, then put screens away.';
export const lessonSteps = [
  {
    time: '0–3 min',
    title: 'Hello, familiar foods',
    setup:
      'Set out pomme, banane, pain and eau. Give a few familiar show/give instructions; let her direct Milo too.',
    parent: 'Montre-moi la pomme. Donne-moi la banane.',
    milo: 'Bonjour ! Donne-moi le pain !',
    child: 'Show or give. Invite one familiar instruction to Milo; a word is welcome too.',
    support:
      'Model the whole instruction once if she wants to give Milo a turn. Keep this short: she already knows these foods.',
  },
  {
    time: '3–6 min',
    title: 'Two new things on the menu',
    setup:
      'Introduce milk and cheese separately. Show and name each, then place them beside familiar objects.',
    parent: 'Voici du lait. Voici du fromage. Montre-moi le lait.',
    milo: 'Donne-moi le fromage ! Merci !',
    child:
      'Handle or point to each new object, then try naming it. This part teaches the nouns, before sentence contrasts.',
    support:
      'Show the object while naming it first. If unsure later, name it again without turning it into a repeated quiz.',
  },
  {
    time: '6–10 min',
    title: 'What I have, what I want',
    setup:
      'Use the familiar apple and banana. Give Milo the apple: touch it for “J’ai”. Reach towards the banana for “Je voudrais”. Then give her an object and swap roles.',
    parent: 'Tu as quoi ? Tu voudrais quoi ?',
    milo: 'J’ai une pomme. Je voudrais une banane.',
    child:
      'Try “J’ai…” for the thing in her hands, then “Je voudrais…” for something she chooses. Practise separately before linking them.',
    support:
      'Offer the right starter, then a whole model if needed. When listening, later hide what Milo has and vary which clause comes first so the pictures or last word cannot answer for her.',
  },
  {
    time: '10–17 min',
    title: 'Our little café',
    setup:
      'Each has an object on a plate. Take turns describing what you have and asking for something different. Bring in milk and cheese when the familiar-food exchanges feel comfortable.',
    parent: 'Qu’est-ce que tu as ? Tu voudrais quoi en plus ?',
    milo: 'J’ai du pain. Je voudrais du fromage. […] Je voudrais du lait. J’ai une banane.',
    child:
      'Make two useful statements in her own turn: “J’ai…” and “Je voudrais…”. Serve the request, then swap customer and café keeper.',
    support:
      'Wait a few seconds. Offer a starter or model; serve her anyway. A food word communicates successfully, but record it separately from a complete sentence. No pressure to say both together.',
  },
  {
    time: '17–22 min',
    title: 'Milo’s snack story',
    setup: 'Tell the story below with Milo, an apple, a glass of water and a toy or paper piece of cheese.',
    parent: 'C’est l’heure du goûter !',
    milo: 'J’ai faim ! Je voudrais une pomme.',
    child: 'Enjoy the story, help Milo with his snack or join in if she wants.',
    support:
      'Let the story flow without questions on every page. Offer Milo the apple and water, then let her spot the cheese on his head.',
  },
  {
    time: '22–25 min',
    title: 'My snack and goodbye',
    setup: 'Return to a real or pretend snack-time choice. End while it is still enjoyable, or stop sooner.',
    parent: 'Tu as quoi ? Tu voudrais quoi ?',
    milo: 'Voilà ! Merci ! À bientôt !',
    child:
      'Try either or both phrases with the help she needs, then wave goodbye. Eating or drinking is optional.',
    support:
      'On paper, note an exact example of each phrase and whether it was independent, after a starter, or after a model. Tomorrow, use both phrases naturally at snack time for two minutes.',
  },
];
