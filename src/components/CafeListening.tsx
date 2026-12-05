import { activities, type ActivityId } from '../content/week1';
import { serviceTitles } from '../content/session3';
import { checkpoint, serviceCheckpoint, stageNumber } from '../lib/progression';
import { CafeGame } from './CafeGame';
import { WithCafeExamples } from './CafeExamples';
import { Game } from './Game';
import { ServiceListening } from './ServiceListening';

// The café's three listening games, each level opened by its example cards.
type Props = { activity: ActivityId; onHome: () => void; onNext?: () => void };
const started = (saved?: { completedTurns: number }) => (saved?.completedTurns ?? 0) > 0;

export function BonjourListening({ activity, onHome, onNext }: Props) {
  return (
    <WithCafeExamples
      chapterId="bonjour-milo"
      activity={activity}
      title={activities.find(each => each.id === activity)!.title}
      resuming={events => started(checkpoint(events, 0, activity, 'understanding'))}
      onHome={onHome}
    >
      {review => <Game activity={activity} onHome={onHome} onNext={onNext} {...review} />}
    </WithCafeExamples>
  );
}

export function SnackListening({ activity, onHome, onNext }: Props) {
  return (
    <WithCafeExamples
      chapterId="jai-faim"
      activity={activity}
      title={`Le goûter de Milo · Étape ${stageNumber(activity)}`}
      resuming={events => started(checkpoint(events, 1, activity, 'understanding'))}
      onHome={onHome}
    >
      {review => <CafeGame activity={activity} onHome={onHome} onNext={onNext} {...review} />}
    </WithCafeExamples>
  );
}

export function ServiceListeningGame({ activity, onHome, onNext }: Props) {
  return (
    <WithCafeExamples
      chapterId="je-voudrais"
      activity={activity}
      title={serviceTitles[activity]}
      resuming={events => started(serviceCheckpoint(events, activity))}
      onHome={onHome}
    >
      {review => <ServiceListening activity={activity} onHome={onHome} onNext={onNext} {...review} />}
    </WithCafeExamples>
  );
}
