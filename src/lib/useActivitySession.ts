import { useEffect, useState } from 'react';
import { stopAudio } from './audio';
import { record } from './store';

// One visit to a game: records when it opens and, on leaving, how long it lasted.
// `onOpen` runs once, right after the opening record.
export function useActivitySession(contentId: string, onOpen?: (sessionId: string) => void) {
  const [sessionId] = useState(() => crypto.randomUUID());
  useEffect(() => {
    const started = Date.now();
    record({ kind: 'engagement', contentId, sessionId, event: 'activity_open' });
    onOpen?.(sessionId);
    return () => {
      stopAudio();
      record({
        kind: 'engagement',
        contentId,
        sessionId,
        event: 'activity_close',
        durationSeconds: Math.round((Date.now() - started) / 1000),
      });
    };
    // onOpen describes the visit as it starts, not a later render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentId, sessionId]);
  return sessionId;
}
