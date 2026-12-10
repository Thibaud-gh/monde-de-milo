import type { Action, ActivityId, Food, Trial } from '../content/week1';
import { phrase } from '../content/week1';
import type { ServiceAnswer, ServiceScene, ServiceTurn } from '../content/session3';
import type { Mime, Move, MoveTurn, Mover } from '../content/garden';
import type { GestureId, TouchTurn } from '../content/touch';
import type { PicnicId, PicnicTurn } from '../content/picnic';
import type { Part, PartTurn, Shown } from '../content/body';
export type PerformedAction = Action | 'tap' | 'incomplete';
export type Attempt = {
  kind: 'attempt';
  activity: ActivityId;
  chapter: 'week-1' | 'session-2';
  sessionId: string;
  trialId: string;
  phrase: string;
  targetObject: Food;
  targetAction: Action;
  selectedObject: Food;
  performedAction: PerformedAction;
  assisted: boolean;
  attemptNumber: number;
  objectCorrect: boolean;
  actionCorrect: boolean | null;
  combinedCorrect: boolean;
  outcome: 'correct' | 'retry' | 'motor';
  interactionVersion?: 'tap-show-v2' | 'cafe-contrast-v1' | 'cafe-actions-v2';
  learningTarget?: 'vocabulary' | 'instructions' | 'have-want';
  heldObject?: Food;
  selectedHeldObject?: Food;
  heldObjectCorrect?: boolean;
};
export type Engagement = {
  kind: 'engagement';
  contentId: string;
  sessionId: string;
  event:
    | 'activity_hint'
    | 'activity_checkpoint'
    | 'activity_open'
    | 'activity_complete'
    | 'activity_close'
    | 'activity_reset'
    | 'listening_response'
    // A listening game: she went through a level's examples to the end.
    | 'examples_complete'
    | 'story_open'
    | 'story_page'
    | 'story_complete'
    | 'story_replay'
    | 'story_audio_replay'
    | 'story_close';
  trialId?: string;
  page?: number;
  durationSeconds?: number;
  familiar?: boolean;
  resetId?: string;
  trials?: Trial[];
  serviceTurns?: ServiceTurn[];
  moveTurns?: MoveTurn[];
  // The café's listening games: the example cards a level showed (content/cafeExamples.ts).
  examples?: string[];
  // Garden chapter 1: the new moves a level's examples showed.
  moves?: Move[];
  // Garden chapter 1's listening game: what she heard and which figure she chose.
  moveResponse?: { phrase: string; target: Mime; answer: Mime; correct: boolean; assisted: boolean };
  // Garden chapter 2, the same three records for the body parts.
  partTurns?: PartTurn[];
  parts?: Part[];
  partResponse?: { phrase: string; target: Shown; answer: Shown; correct: boolean; assisted: boolean };
  // Garden chapter 3, the same three records for the gestures. `order`: Milo gave the
  // mouse the order, rather than one of them saying what they do.
  touchTurns?: TouchTurn[];
  gestures?: GestureId[];
  touchResponse?: {
    phrase: string;
    target: { who: Mover; gesture: GestureId; order?: boolean };
    answer: { who: Mover; gesture: GestureId };
    correct: boolean;
    assisted: boolean;
  };
  // Garden chapter 4, the same three records for the picnic's cards. `order`: the other
  // one gave the order, rather than the one shown saying what they have.
  picnicTurns?: PicnicTurn[];
  picnics?: PicnicId[];
  picnicResponse?: {
    phrase: string;
    target: { who: Mover; picnic: PicnicId; order?: boolean };
    answer: { who: Mover; picnic: PicnicId };
    correct: boolean;
    assisted: boolean;
  };
  listening?: {
    phrase: string;
    targetScene: ServiceScene;
    answer: ServiceAnswer;
    correct: boolean;
    assisted: boolean;
    sceneCorrect?: boolean;
    foodCorrect?: boolean;
    actionCorrect?: boolean;
  };
  completedTurns?: number;
};
export type Assessment = {
  kind: 'assessment';
  term: string;
  level: 'independent' | 'prompted' | 'not-yet';
  note: string;
  lesson: number;
};
export type Payload = Attempt | Engagement | Assessment;
export type LearningEvent = {
  id: string;
  profileId: string;
  ownerId: string | null;
  createdAt: string;
  payload: Payload;
  synced: boolean;
};
export type Store = {
  profileId: string;
  profileOwner: string | null;
  learnerName?: string;
  events: LearningEvent[];
  lesson: number;
  lessonUpdatedAt: string;
};
export function assess(trial: Trial, selected: Food, performed: PerformedAction) {
  const motor = performed === 'incomplete' || (performed === 'tap' && trial.action === 'give');
  const action = performed === 'tap' ? 'show' : performed;
  const objectCorrect = selected === trial.food;
  const actionCorrect = motor ? null : action === trial.action;
  const combinedCorrect = objectCorrect && actionCorrect === true;
  return {
    objectCorrect,
    actionCorrect,
    combinedCorrect,
    outcome: (motor ? 'motor' : combinedCorrect ? 'correct' : 'retry') as Attempt['outcome'],
  };
}
export function attemptPayload(
  activity: ActivityId,
  sessionId: string,
  trial: Trial,
  selected: Food,
  performed: PerformedAction,
  assisted: boolean,
  attemptNumber: number,
): Attempt {
  return {
    kind: 'attempt',
    interactionVersion: 'tap-show-v2',
    chapter: 'week-1',
    activity,
    sessionId,
    trialId: trial.id,
    phrase: phrase(trial.action, trial.food),
    targetObject: trial.food,
    targetAction: trial.action,
    selectedObject: selected,
    performedAction: performed,
    assisted,
    attemptNumber,
    ...assess(trial, selected, performed),
  };
}
export function metrics(events: LearningEvent[]) {
  const attempts = events.map(e => e.payload).filter((p): p is Attempt => p.kind === 'attempt');
  // Motor slips are visible separately, not counted as failed language trials.
  const independent = attempts.filter(p => !p.assisted && p.outcome !== 'motor');
  const guided = attempts.filter(p => p.assisted && p.outcome !== 'motor');
  const ratio = (list: Attempt[], key: 'objectCorrect' | 'actionCorrect' | 'combinedCorrect') => ({
    correct: list.filter(p => p[key] === true).length,
    total: list.length,
  });
  const words = independent.filter(p => p.learningTarget !== 'have-want');
  const gestures = independent.filter(p => p.actionCorrect !== null);
  const contrasts = independent.filter(p => p.learningTarget === 'have-want');
  return {
    attempts,
    independent,
    guided,
    words,
    gestures,
    contrasts,
    objects: ratio(words, 'objectCorrect'),
    actions: ratio(gestures, 'actionCorrect'),
    combined: ratio(gestures, 'combinedCorrect'),
    wants: ratio(contrasts, 'objectCorrect'),
    motor: attempts.filter(p => p.outcome === 'motor').length,
  };
}
export function mergeEvents(local: LearningEvent[], remote: LearningEvent[]): LearningEvent[] {
  const all = new Map(local.map(e => [e.id, e]));
  for (const e of remote) {
    const previous = all.get(e.id);
    all.set(e.id, { ...e, synced: e.synced || previous?.synced || false });
  }
  return [...all.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

// Read a saved store, rejecting anything that is not a progress record.
export function parseStore(raw: string): Store {
  const candidate = JSON.parse(raw);
  if (
    !candidate ||
    typeof candidate.profileId !== 'string' ||
    !Array.isArray(candidate.events) ||
    ![1, 2, 3].includes(candidate.lesson)
  )
    throw new Error('Invalid progress file');
  return {
    ...candidate,
    profileOwner: candidate.profileOwner ?? null,
    lessonUpdatedAt: candidate.lessonUpdatedAt ?? '1970-01-01T00:00:00Z',
  };
}

export type UnreadableSave = { setAsideAt: string; raw: string };
// Copies of saves that could not be read, kept so that nothing is silently replaced.
export function parseUnreadableSaves(value: string | null): UnreadableSave[] {
  if (!value) return [];
  try {
    const copies = JSON.parse(value);
    if (Array.isArray(copies) && copies.every(copy => copy && typeof copy.raw === 'string')) return copies;
  } catch {
    /* Fall through: keep whatever is there as a copy of its own. */
  }
  return [{ setAsideAt: 'unknown', raw: value }];
}

// Events are read again from a little before the newest one already seen. The server
// stamps an event when its upload begins, so one from another device can become
// visible slightly after a later-stamped one. Merging by ID makes the overlap harmless.
const pullOverlapMs = 2 * 60 * 1000;
export function pullFrom(since: string) {
  return new Date(Date.parse(since) - pullOverlapMs).toISOString();
}
