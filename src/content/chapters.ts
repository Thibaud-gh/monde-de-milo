import { serviceTitles } from './session3';
import type { ActivityId, Food } from './week1';

// Everything the menus say about a chapter. Its screens are registered in App.tsx,
// and the identifiers its progress is stored under are in lib/progression.ts.
export type ChapterContent = {
  id: string;
  title: string;
  subtitle: string;
  available: boolean;
  food: Food;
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
    title: 'Bonjour, Milo !',
    subtitle: 'Les découvertes',
    available: true,
    food: 'apple',
    summary: '1 jeu · 1 histoire',
    welcome: 'Un jeu et une histoire',
    listening: { title: 'Le panier de Milo', description: 'Écoute Milo. Montre ou donne.' },
    story: { title: 'Milo cherche sa pomme', teaser: 'Une pomme à retrouver au café…' },
  },
  {
    id: 'jai-faim',
    title: 'Le goûter de Milo',
    subtitle: 'J’ai… Je voudrais…',
    available: true,
    food: 'bread',
    summary: '2 jeux · 1 histoire',
    welcome: 'Deux jeux et une histoire',
    listening: { title: 'Le goûter de Milo', description: 'Il a déjà quelque chose… Que voudrait-il ?' },
    speaking: { title: 'Le petit café', description: 'J’ai… Je voudrais… À toi de parler avec Milo.' },
    story: { title: 'Le goûter de Milo', teaser: 'Un petit goûter à partager avec Milo.' },
  },
  {
    id: 'je-voudrais',
    title: 'À table avec Milo',
    subtitle: 'J’ai faim… Tu veux… ?',
    available: true,
    food: 'banana',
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
  {
    id: 'restaurant',
    title: 'Mon petit restaurant',
    subtitle: 'Bienvenue au restaurant !',
    available: false,
    food: 'water',
    listening: { title: 'Le grand restaurant' },
    story: { title: 'Le restaurant de Milo' },
  },
];
