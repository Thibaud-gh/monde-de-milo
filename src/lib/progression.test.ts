import { describe, expect, it } from 'vitest';
import { mergeEvents, type Engagement, type LearningEvent } from './model';
import type { Trial } from '../content/week1';
import {
  activityKey,
  activityState,
  canStartActivity,
  checkpoint,
  gameStage,
  stageCompletions,
} from './progression';
const event = (
  contentId: string,
  name: Engagement['event'],
  extra: Partial<Engagement> = {},
): LearningEvent => ({
  id: crypto.randomUUID(),
  profileId: 'p',
  ownerId: null,
  synced: false,
  createdAt: new Date().toISOString(),
  payload: { kind: 'engagement', contentId, sessionId: 's', event: name, ...extra },
});
const plan: Trial[] = ['apple', 'banana', 'water', 'bread'].map((food, i) => ({
  id: `t${i}`,
  food: food as Trial['food'],
  action: 'show',
  guided: i === 0,
}));
describe('one-time introductions and repeatable practice', () => {
  it('opens only the first game for a new learner', () => {
    expect(activityState([], 1, 'find')).toBe('ready');
    expect(canStartActivity([], 1, 'give')).toBe(false);
    expect(canStartActivity([], 1, 'mission')).toBe(false);
  });
  it('requires both introductions, closes completed introductions and keeps practice replayable', () => {
    const first = event('chapter-2:v2:find', 'activity_complete');
    const second = event('chapter-2:v2:give', 'activity_complete');
    expect(canStartActivity([second], 1, 'mission')).toBe(false);
    expect(activityState([first], 1, 'find')).toBe('done');
    expect(canStartActivity([first], 1, 'give')).toBe(true);
    expect(canStartActivity([first], 1, 'mission')).toBe(false);
    expect(canStartActivity([first, second], 1, 'mission')).toBe(true);
    expect(
      canStartActivity([first, second, event('chapter-2:v2:mission', 'activity_complete')], 1, 'mission'),
    ).toBe(true);
    expect(canStartActivity([first, second], 1, 'find')).toBe(false);
    expect(canStartActivity([first, second], 1, 'give')).toBe(false);
  });
  it('retains old session-two history without treating it as the revised curriculum', () => {
    const old = [
      event('chapter-2:v2:understanding:find', 'activity_complete'),
      event('chapter-2:find', 'activity_complete'),
      event('chapter-2:understanding:find', 'activity_complete'),
    ];
    expect(gameStage(old, 1, 'understanding')).toBe(1);
    expect(gameStage(old, 1, 'speaking')).toBe(1);
  });
  it('honours legacy chapter-one completions without unlocking another chapter', () => {
    const events = [event('find', 'activity_complete'), event('give', 'activity_complete')];
    expect(activityKey(0, 'find')).toBe('find');
    expect(canStartActivity(events, 0, 'mission')).toBe(true);
    expect(canStartActivity(events, 1, 'mission')).toBe(false);
    expect(activityState(events, 1, 'find')).toBe('ready');
  });
  it('resumes the saved trial order and next turn, even after an older cloud checkpoint arrives late', () => {
    const events = [
      event('chapter-2:v2:find', 'activity_checkpoint', { trials: plan, completedTurns: 2 }),
      event('chapter-2:v2:find', 'activity_checkpoint', { trials: plan, completedTurns: 0 }),
    ];
    expect(checkpoint(events, 1, 'find')).toEqual({ trials: plan, completedTurns: 2 });
    expect(activityState(events, 1, 'find')).toBe('resume');
    expect(checkpoint(events, 0, 'find')).toBeUndefined();
    expect(activityState([...events, event('chapter-2:v2:find', 'activity_complete')], 1, 'find')).toBe(
      'done',
    );
  });
  it('starts a game afresh once it was left before its end, and resumes one that never closed', () => {
    const at = (minute: number, made: LearningEvent): LearningEvent => ({
      ...made,
      createdAt: new Date(Date.UTC(2026, 11, 8, 10, minute)).toISOString(),
    });
    const key = 'chapter-2:v2:find';
    const turn = (minute: number, completedTurns: number) =>
      at(minute, event(key, 'activity_checkpoint', { trials: plan, completedTurns }));
    const played = [at(0, event(key, 'activity_open')), turn(1, 1), turn(2, 2)];
    // The app stopped in the middle of the game: nothing says she left it.
    expect(checkpoint(played, 1, 'find')?.completedTurns).toBe(2);
    const left = [...played, at(3, event(key, 'activity_close'))];
    expect(checkpoint(left, 1, 'find')).toBeUndefined();
    expect(activityState(left, 1, 'find')).toBe('ready');
    // Leaving another game changes nothing here.
    expect(checkpoint([...played, at(3, event('chapter-2:v2:give', 'activity_close'))], 1, 'find')).toEqual({
      trials: plan,
      completedTurns: 2,
    });
    // The next visit counts from zero, and is itself resumed until it is left.
    const again = [...left, at(5, event(key, 'activity_open')), turn(5, 0), turn(6, 1)];
    expect(checkpoint(again, 1, 'find')?.completedTurns).toBe(1);
    expect(activityState(again, 1, 'find')).toBe('resume');
    expect(checkpoint([...again, at(7, event(key, 'activity_close'))], 1, 'find')).toBeUndefined();
  });
  it('ignores invalid checkpoints and starts practice with a fresh round', () => {
    expect(
      checkpoint([event('find', 'activity_checkpoint', { trials: plan, completedTurns: 99 })], 0, 'find'),
    ).toBeUndefined();
    expect(
      checkpoint(
        [event('mission', 'activity_checkpoint', { trials: plan, completedTurns: 2 })],
        0,
        'mission',
      ),
    ).toBeUndefined();
  });
});

describe('independent game squares', () => {
  it('advances each game square through its own stages and holds at three', () => {
    const speaking = [
      event('chapter-2:v2:find', 'activity_complete'),
      event('chapter-2:v2:give', 'activity_complete'),
    ];
    const understanding = [event('chapter-2:v3:understanding:find', 'activity_complete')];
    expect(gameStage([], 1, 'understanding')).toBe(1);
    expect(gameStage(speaking, 1, 'speaking')).toBe(3);
    expect(gameStage(speaking, 1, 'understanding')).toBe(1);
    expect(gameStage([...speaking, ...understanding], 1, 'understanding')).toBe(2);
    const all = [
      ...speaking,
      ...understanding,
      event('chapter-2:v3:understanding:give', 'activity_complete'),
      event('chapter-2:v3:understanding:mission', 'activity_complete'),
    ];
    expect(gameStage(all, 1, 'understanding')).toBe(3);
    expect(gameStage(all, 1, 'speaking')).toBe(3);
    expect(canStartActivity(all, 1, 'mission', 'understanding')).toBe(true);
  });
  it('keeps legacy speaking checkpoints away from understanding and retains Chapter 1 progress', () => {
    const saved = [event('chapter-2:v2:find', 'activity_checkpoint', { trials: plan, completedTurns: 2 })];
    expect(checkpoint(saved, 1, 'find', 'speaking')?.completedTurns).toBe(2);
    expect(checkpoint(saved, 1, 'find', 'understanding')).toBeUndefined();
    expect(gameStage([event('find', 'activity_complete')], 0, 'understanding')).toBe(2);
    expect(
      gameStage([event('find', 'activity_complete'), event('give', 'activity_complete')], 0, 'understanding'),
    ).toBe(3);
  });
});

describe('stage stars', () => {
  it('awards exactly one star per completed stage, including Stage 3, without adding stars for replays', () => {
    const events = [
      event('chapter-2:v2:find', 'activity_complete'),
      event('chapter-2:v2:give', 'activity_complete'),
    ];
    expect(stageCompletions([], 1, 'speaking')).toEqual([false, false, false]);
    expect(stageCompletions(events.slice(0, 1), 1, 'speaking')).toEqual([true, false, false]);
    expect(stageCompletions(events, 1, 'speaking')).toEqual([true, true, false]);
    events.push(
      event('chapter-2:v2:mission', 'activity_complete'),
      event('chapter-2:v2:mission', 'activity_complete'),
    );
    expect(stageCompletions(events, 1, 'speaking')).toEqual([true, true, true]);
    expect(stageCompletions(events, 1, 'understanding')).toEqual([false, false, false]);
    expect(gameStage(events, 1, 'speaking')).toBe(3);
  });
});

describe('lasting café reset', () => {
  const cafeKey = (activity: TrialActivity) => activityKey(1, activity, 'understanding');
  type TrialActivity = Parameters<typeof activityKey>[1];
  const reset = (createdAt: string) => ({ ...event(cafeKey('find'), 'activity_reset'), createdAt });

  it('starts at stage 1 after reopening and resumes progress made after the reset', () => {
    const previous = ['find', 'give', 'mission'].map(activity =>
      event(cafeKey(activity as TrialActivity), 'activity_complete'),
    );
    const restart = reset('2026-11-13T08:00:00.000Z');
    const saved = JSON.parse(JSON.stringify([...previous, restart])) as LearningEvent[];
    expect(gameStage(saved, 1, 'understanding')).toBe(1);
    expect(stageCompletions(saved, 1, 'understanding')).toEqual([false, false, false]);
    expect(canStartActivity(saved, 1, 'give', 'understanding')).toBe(false);
    const turn = event(cafeKey('find'), 'activity_checkpoint', {
      resetId: restart.id,
      trials: plan,
      completedTurns: 2,
    });
    expect(checkpoint([...saved, turn], 1, 'find', 'understanding')).toEqual({
      trials: plan,
      completedTurns: 2,
    });
    const finish = event(cafeKey('find'), 'activity_complete', { resetId: restart.id });
    expect(gameStage([...saved, turn, finish], 1, 'understanding')).toBe(2);
  });

  it('discards older café rounds from progress after another reset or a late sync', () => {
    const first = reset('2026-11-13T08:00:00.000Z');
    const latest = reset('2026-11-13T09:00:00.000Z');
    const staleRound = event(cafeKey('find'), 'activity_checkpoint', {
      resetId: first.id,
      trials: plan,
      completedTurns: 3,
    });
    const lateFinish = event(cafeKey('find'), 'activity_complete', { resetId: first.id });
    const speaking = event(activityKey(1, 'find', 'speaking'), 'activity_complete');
    const chapterOne = event(activityKey(0, 'find', 'understanding'), 'activity_complete');
    const events = mergeEvents([latest, speaking, chapterOne], [first, staleRound, lateFinish]);
    expect(checkpoint(events, 1, 'find', 'understanding')).toBeUndefined();
    expect(gameStage(events, 1, 'understanding')).toBe(1);
    expect(gameStage(events, 1, 'speaking')).toBe(2);
    expect(gameStage(events, 0, 'understanding')).toBe(2);
    expect(events).toContainEqual(lateFinish);
  });
});
