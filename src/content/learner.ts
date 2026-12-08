// The learner's own first name, and the clips in which Milo says it, are personal: they
// stay out of the repository, in two git-ignored places beside the other clips —
// `public/audio/personal.json` and `public/audio/named-*.mp3`. A build made where they
// exist (the family's own iPad app) greets the child by name, in writing and in Milo's
// voice. Any other build, the published website included, has no name of its own: a
// parent account can supply one, which is then written but never spoken.
//
// personal.json: { "firstName": "…", "clips": { "named-bonjour": { "file":
// "named-bonjour.mp3", "text": "…", … } } }, each clip as in catalog.json. A clip
// `named-<id>` replaces the line `<id>` (see narration.ts).
export type PersonalClip = {
  file: string;
  text: string;
  signature: string;
  contentHash?: string;
  voice?: string;
};
export type PersonalPack = { firstName: string; clips: Record<string, PersonalClip> };
const found = import.meta.glob<PersonalPack>('../../public/audio/personal.json', {
  eager: true,
  import: 'default',
});
export const personal: PersonalPack | null = Object.values(found)[0] ?? null;
// Empty when this build has no personal pack.
export const learner = { firstName: personal?.firstName ?? '' } as const;
