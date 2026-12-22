import { partTitles } from './body';
import { moveTitles } from './garden';
import { picnicTitles } from './picnic';
import { serviceTitles } from './session3';
import { touchTitles } from './touch';
import type { ActivityId, Food } from './week1';

// Everything the menus say about a chapter. Its screens are registered in App.tsx,
// and the identifiers its progress is stored under are in lib/progression.ts.
// The places of Milo's world. Each has its own scene on the home screen and its own chapters.
export type ThemeId = 'cafe' | 'garden';
export const themes: { id: ThemeId; place: string; tagline: string }[] = [
  { id: 'cafe', place: 'Le café', tagline: 'Un petit café, de grandes découvertes.' },
  { id: 'garden', place: 'Le jardin', tagline: 'On saute, on danse, on joue !' },
];
export type ChapterPicture = Food | 'ball' | 'body' | 'bear' | 'picnic';

export type ChapterContent = {
  id: string;
  theme: ThemeId;
  title: string;
  subtitle: string;
  // An unavailable chapter is shown grey on the home screen and cannot be opened.
  available: boolean;
  picture: ChapterPicture;
  // Shown on the home tile and at the top of the chapter.
  summary?: string;
  welcome?: string;
  // The three-stage game answered by touch. Stage titles replace the description when given.
  listening: { title: string; description?: string; stageTitles?: Record<ActivityId, string> };
  // The game played with an adult.
  speaking?: { title: string; description: string };
  story?: { title: string; teaser?: string };
};

export const chapters: ChapterContent[] = [
  {
    id: 'bonjour-milo',
    theme: 'cafe',
    title: 'Bonjour, Milo !',
    subtitle: 'Les découvertes',
    available: true,
    picture: 'apple',
    summary: '1 jeu · 1 histoire',
    welcome: 'Un jeu et une histoire',
    listening: { title: 'Le panier de Milo', description: 'Écoute Milo. Montre ou donne.' },
    story: { title: 'Milo cherche sa pomme', teaser: 'Une pomme à retrouver au café…' },
  },
  {
    id: 'jai-faim',
    theme: 'cafe',
    title: 'Le goûter de Milo',
    subtitle: 'J’ai… Je voudrais…',
    available: true,
    picture: 'bread',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: { title: 'Le goûter de Milo', description: 'Il a déjà quelque chose… Que voudrait-il ?' },
    speaking: { title: 'Le petit café', description: 'J’ai… Je voudrais… À toi de parler avec Milo.' },
    story: { title: 'Le goûter de Milo', teaser: 'Un petit goûter à partager avec Milo.' },
  },
  {
    id: 'je-voudrais',
    theme: 'cafe',
    title: 'À table avec Milo',
    subtitle: 'J’ai faim… Tu veux… ?',
    available: true,
    picture: 'banana',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: {
      title: 'Le service du café',
      description: 'Écoute Milo, choisis une image et aide-le au café.',
      stageTitles: serviceTitles,
    },
    speaking: {
      title: 'À toi de servir !',
      description: 'Sers Milo et la souris : « Tu veux… ? » Puis on échange !',
    },
    story: { title: 'Pas mon fromage !', teaser: 'Une petite souris arrive au café…' },
  },
  // The garden: moving and the body. Its chapters are still being made.
  {
    id: 'bouge',
    theme: 'garden',
    title: 'Bouge avec Milo !',
    subtitle: 'Saute ! Danse ! Dors !',
    available: true,
    picture: 'ball',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: {
      title: 'La danse de Milo',
      description: 'Écoute Milo et la souris, puis touche la bonne image.',
      stageTitles: moveTitles,
    },
    speaking: { title: 'Que fait Milo ?', description: 'Milo bouge. Dis ce qu’il fait !' },
    story: { title: 'La pomme est trop haute !', teaser: 'Une belle pomme, tout en haut de l’arbre…' },
  },
  {
    id: 'corps',
    theme: 'garden',
    title: 'De la tête aux pieds',
    subtitle: 'La tête, le nez, la main…',
    available: true,
    picture: 'body',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: {
      title: 'Où est mon nez ?',
      description: 'Écoute Milo et la souris. Montre la tête, la main, le pied…',
      stageTitles: partTitles,
    },
    speaking: {
      title: 'Où est la coccinelle ?',
      description: 'Une coccinelle se pose sur Milo. Dis-lui où elle est !',
    },
    story: { title: 'Sur mon nez !', teaser: 'Une coccinelle se pose sur Milo…' },
  },
  {
    id: 'jacques',
    theme: 'garden',
    title: 'Touche ton nez !',
    subtitle: 'Jacques a dit…',
    available: true,
    picture: 'bear',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: {
      title: 'Écoute bien !',
      description: 'Milo et la souris se donnent des ordres : touche ton nez, lève les bras, tire la langue…',
      stageTitles: touchTitles,
    },
    speaking: {
      title: 'Jacques a dit',
      description: 'Dis à Milo et à la souris ce qu’ils doivent faire. N’oublie pas « Jacques a dit » !',
    },
    story: { title: 'Hic !', teaser: 'La souris a le hoquet…' },
  },
  {
    id: 'pique-nique',
    theme: 'garden',
    title: 'Le pique-nique',
    subtitle: 'Une pomme sur la tête !',
    available: true,
    picture: 'picnic',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: {
      title: 'Sur la tête !',
      description: 'Milo et la souris jouent avec le pique-nique : une pomme sur la tête, lève le pain…',
      stageTitles: picnicTitles,
    },
    speaking: {
      title: 'Le pique-nique',
      description: 'Milo et la souris ont faim ! Donne-leur à manger, et dis ce qu’ils font.',
    },
    story: { title: 'Où est le fromage ?', teaser: 'Qui a pris le fromage ?' },
  },
];

// A chapter's number is its place within its own theme: each place counts from one.
export function chapterNumber(index: number) {
  const { theme } = chapters[index];
  return chapters.slice(0, index + 1).filter(chapter => chapter.theme === theme).length;
}
