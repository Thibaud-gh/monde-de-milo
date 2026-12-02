import { LiveCafeControls } from './CafeControls';
import { LessonPlan } from './LessonPlan';
import { ParentAuth } from './ParentAuth';
import { useEffect, useMemo, useState } from 'react';
import { activities, foods, story } from '../content/week1';
import { cheeseStory } from '../content/mouseStory';
import { serviceOffer, serviceScenes } from '../content/session3';
import { metrics } from '../lib/model';
import type { Assessment, Attempt, Engagement } from '../lib/model';
import { exportProgress, getPersistenceError, record, setLesson, useProgress } from '../lib/store';
import { cloudStatus, isConfigured, session, supabase, sync } from '../lib/cloud';
import { cafeOwner } from '../lib/liveCafe';
import { Icon } from './Icon';
import { Milo } from './Art';
const terms = [
  'Je voudrais une pomme.',
  'Je voudrais une banane.',
  'Je voudrais du pain.',
  'Je voudrais de l’eau.',
  'Je voudrais du lait.',
  'Je voudrais du fromage.',
  'J’ai une pomme.',
  'J’ai une banane.',
  'J’ai du pain.',
  'J’ai de l’eau.',
  'J’ai du lait.',
  'J’ai du fromage.',
  'Du lait',
  'Du fromage',
  'J’ai faim.',
  'J’ai soif.',
  'Je mange.',
  'Je bois.',
  'Oui, s’il te plaît.',
  'Non, merci.',
  ...Object.keys(foods).map(food => serviceOffer(food as keyof typeof foods)),
  'Une pomme',
  'Une banane',
  'De l’eau',
  'Du pain',
  'Montre-moi…',
  'Donne-moi…',
  'Bonjour !',
  'Au revoir !',
];
function fraction({ correct, total }: { correct: number; total: number }) {
  return total ? `${correct} / ${total}` : '—';
}
function date(value: string) {
  return new Date(value).toLocaleString('en-GB', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
function pairedObservation(attempt: Attempt) {
  if (attempt.combinedCorrect) return 'Both foods recognised';
  if (!attempt.objectCorrect && !attempt.heldObjectCorrect) return 'Revisit both foods';
  return attempt.heldObjectCorrect ? 'Revisit the requested food' : 'Revisit what Milo has';
}
export function Dashboard({ onHome }: { onHome: () => void }) {
  const progress = useProgress();
  const [tab, setTab] = useState<'overview' | 'plan' | 'notes' | 'connection' | 'cafe'>('overview');
  const [, render] = useState(0);
  useEffect(() => {
    document.documentElement.lang = 'en';
    const update = () => render(n => n + 1);
    window.addEventListener('milo-cloud', update);
    // Dashboard remains current while another device is playing.
    const interval = setInterval(() => void sync(), 30000);
    return () => {
      document.documentElement.lang = 'fr';
      window.removeEventListener('milo-cloud', update);
      clearInterval(interval);
    };
  }, []);
  const [authMessage, setAuthMessage] = useState('');
  const [term, setTerm] = useState(terms[0]);
  const [level, setLevel] = useState<Assessment['level']>('prompted');
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState(false);
  const [filter, setFilter] = useState('all');
  const filtered = useMemo(
    () =>
      progress.events.filter(
        e => filter === 'all' || (e.payload.kind === 'attempt' && e.payload.activity === filter),
      ),
    [progress.events, filter],
  );
  const result = metrics(filtered);
  const engagements = progress.events
    .filter(e => e.payload.kind === 'engagement')
    .map(e => e.payload as Engagement);
  const serviceResponses = progress.events
    .filter(
      e => e.payload.kind === 'engagement' && e.payload.event === 'listening_response' && e.payload.listening,
    )
    .slice(-12)
    .reverse();
  const stories = engagements.filter(e =>
    [story.id, 'milo-snack', 'milo-cheese-hat', cheeseStory.id].includes(e.contentId),
  );
  const storyOpens = stories.filter(e => e.event === 'story_open').length;
  const completions = stories.filter(e => e.event === 'story_complete').length;
  const storyReplays =
    stories.filter(e => e.event === 'story_replay').length +
    stories.filter(e => e.event === 'story_open' && e.familiar).length;
  const notes = progress.events
    .filter(e => e.payload.kind === 'assessment')
    .slice()
    .reverse();
  const closed = engagements.filter(e => e.event === 'activity_close' || e.event === 'story_close');
  const minutes = Math.round(closed.reduce((n, e) => n + (e.durationSeconds || 0), 0) / 60);
  const guidedCorrect = result.guided.filter(p => p.combinedCorrect).length;
  const completedActivities = new Set(
    engagements.filter(e => e.event === 'activity_complete').map(e => e.contentId),
  );
  const familiar = engagements.filter(e => e.event === 'story_open' && e.familiar).length;
  const mistakes = result.gestures.filter(p => !p.combinedCorrect);
  const objectMistakes = mistakes.filter(p => !p.objectCorrect);
  const actionMistakes = mistakes.filter(p => !p.actionCorrect);
  const suggestion =
    result.gestures.length < 10
      ? 'Keep exploring together. There are too few independent attempts to draw conclusions yet.'
      : actionMistakes.length > objectMistakes.length
        ? 'Try showing and giving the same real object together. Watch for gesture confusion before interpreting an action mistake.'
        : objectMistakes.length
          ? 'Revisit the food words with real objects at snack time, then try a short familiar game.'
          : 'Try the next parent-led lesson when it feels comfortable. The practice game and stories remain available.';
  return (
    <main className="dashboard">
      <aside className="dashboard-sidebar">
        <button className="dashboard-brand" onClick={onHome}>
          <span className="brand-flower">
            <Icon name="flower" size={32} />
          </span>{' '}
          Milo<span>Le coin des parents</span>
        </button>
        <nav aria-label="Parent dashboard">
          <button className={tab === 'cafe' ? 'active' : ''} onClick={() => setTab('cafe')}>
            <Icon name="basket" /> Live games
          </button>
          <button className={tab === 'plan' ? 'active' : ''} onClick={() => setTab('plan')}>
            <Icon name="book" /> Session 2 · Lesson plan
          </button>
          <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}>
            <Icon name="book" /> Learning journal
          </button>
          <button className={tab === 'notes' ? 'active' : ''} onClick={() => setTab('notes')}>
            <Icon name="hand" /> Speaking & notes
          </button>
          <button className={tab === 'connection' ? 'active' : ''} onClick={() => setTab('connection')}>
            <Icon name="refresh" /> Connection
          </button>
        </nav>
        <div className="sidebar-illustration">
          <Milo waving />
          <p>
            A little French,
            <br />a little more confidence.
          </p>
        </div>
        <button className="back-to-cafe" onClick={onHome}>
          <Icon name="home" /> Back to the café
        </button>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <span>Le journal de Milo</span>
          <button className="text-button" onClick={exportProgress}>
            <Icon name="download" size={18} /> Export records
          </button>
        </header>
        <div className={`sync-banner ${!isConfigured() ? 'local' : ''}`} role="status">
          <span className="status-dot" />
          {cloudStatus()}{' '}
          {isConfigured() && session() && <button onClick={() => void sync({ full: true })}>Sync now</button>}
        </div>
        {getPersistenceError() && (
          <p className="error-banner" role="alert">
            {getPersistenceError()}
          </p>
        )}
        {isConfigured() && !session() ? (
          <ParentAuth />
        ) : (
          <>
            {tab === 'cafe' &&
              (cafeOwner() ? (
                <LiveCafeControls key={cafeOwner()!} owner={cafeOwner()!} />
              ) : (
                <section className="dashboard-section">
                  <h2>Live games</h2>
                  <p>The live speaking games need cloud sharing, which is not set up here.</p>
                </section>
              ))}
            {tab === 'plan' && <LessonPlan />}
            {tab === 'overview' && (
              <>
                <div className="dashboard-heading">
                  <div>
                    <p className="journal-date">The first little discoveries</p>
                    <h1>Learning, at their pace.</h1>
                    <p>Listening in the café. Speaking together at home.</p>
                  </div>
                  <div className="lesson-picker">
                    <label htmlFor="lesson-select">Latest parent lesson</label>
                    <select
                      id="lesson-select"
                      value={progress.lesson}
                      onChange={e => setLesson(Number(e.target.value))}
                    >
                      {[
                        'First discoveries',
                        'Requests at the café',
                        'Last service at the café',
                        'Moving in the garden',
                      ].map((title, i) => (
                        <option value={i + 1} key={title}>
                          Session {i + 1} · {title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <section className="journal-overview">
                  <div>
                    <span className="journal-number">{completedActivities.size || '—'}</span>
                    <span>game stages explored to the end</span>
                  </div>
                  <div>
                    <span className="journal-number">{minutes || '—'}</span>
                    <span>minutes in finished sessions</span>
                  </div>
                  <div>
                    <span className="journal-number">{storyOpens || '—'}</span>
                    <span>story visits</span>
                  </div>
                </section>
                <section className="dashboard-section">
                  <div className="section-heading">
                    <div>
                      <h2>What did they understand?</h2>
                      <p>
                        Independent attempts. Food words, gestures and the have/want contrast are kept
                        separate.
                      </p>
                    </div>
                    <label className="filter-label">
                      Activity
                      <select
                        aria-label="Filter activity"
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                      >
                        <option value="all">All activities</option>
                        {activities.map(a => (
                          <option value={a.id} key={a.id}>
                            Understanding · Stage {a.lesson}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="comprehension-grid">
                    {[
                      {
                        title: 'The object',
                        value: result.objects,
                        description: 'Recognised the requested food',
                        color: 'blue',
                      },
                      {
                        title: 'The action',
                        value: result.actions,
                        description: 'Showed or gave as requested',
                        color: 'yellow',
                      },
                      {
                        title: 'Has or asks for?',
                        value: result.wants,
                        description: 'Chose the requested food among the foods Milo names',
                        color: 'green',
                      },
                    ].map(item => (
                      <div className="comprehension" key={item.title}>
                        <h3>{item.title}</h3>
                        <strong>{fraction(item.value)}</strong>
                        <div className={`metric-track ${item.color}`}>
                          <span
                            style={{
                              width: item.value.total
                                ? `${(100 * item.value.correct) / item.value.total}%`
                                : '0%',
                            }}
                          />
                        </div>
                        <p>{item.description}</p>
                      </div>
                    ))}
                  </div>
                  {!result.attempts.length && (
                    <div className="empty-observation">
                      <Icon name="basket" size={30} />
                      <p>Play a little, then come back.</p>
                      <span>Observations will appear here after a game.</span>
                    </div>
                  )}
                  <div className="assistance-line">
                    <span>
                      <strong>{result.guided.length}</strong> guided attempts ({guidedCorrect} completed
                      correctly)
                    </span>
                    <span>
                      <strong>{result.motor}</strong> unfinished gestures, excluded from language ratios
                    </span>
                  </div>
                  <p className="data-caution">
                    These are observations across attempts, including retries, not a mastery score. Small
                    samples and gesture confusion need a parent’s judgement.
                  </p>
                </section>
                {serviceResponses.length > 0 && (
                  <section className="dashboard-section">
                    <h2>Session 3 · At Milo’s table</h2>
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Instruction</th>
                            <th>Response</th>
                            <th>Support</th>
                            <th>Observation</th>
                          </tr>
                        </thead>
                        <tbody>
                          {serviceResponses.map(event => {
                            const payload = event.payload;
                            if (payload.kind !== 'engagement' || !payload.listening) return null;
                            const result = payload.listening;
                            const choices = [
                              result.answer.scene && serviceScenes[result.answer.scene].text,
                              result.answer.food && foods[result.answer.food].english,
                              result.answer.action && (result.answer.action === 'give' ? 'Gave' : 'Showed'),
                            ]
                              .filter(Boolean)
                              .join(' · ');
                            const missed = [
                              result.sceneCorrect === false && 'scene',
                              result.foodCorrect === false && 'food or drink',
                              result.actionCorrect === false && 'show or give',
                            ]
                              .filter(Boolean)
                              .join(', ');
                            return (
                              <tr key={event.id}>
                                <td>{result.phrase}</td>
                                <td>{choices}</td>
                                <td>{result.assisted ? 'Supported' : 'Independent'}</td>
                                <td>{result.correct ? 'Matched' : `Revisit ${missed}`}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}
                <section className="review-note">
                  <span className="brand-flower">
                    <Icon name="flower" size={32} />
                  </span>
                  <div>
                    <h2>For your next moment together</h2>
                    <p>{suggestion}</p>
                  </div>
                </section>
                <div className="journal-columns">
                  <section className="dashboard-section story-journal">
                    <h2>Stories, enjoyed together.</h2>
                    <h3>Les histoires de Milo</h3>
                    <dl>
                      <div>
                        <dt>Opened</dt>
                        <dd>{storyOpens}</dd>
                      </div>
                      <div>
                        <dt>All pages visited</dt>
                        <dd>{completions}</dd>
                      </div>
                      <div>
                        <dt>Replay visits</dt>
                        <dd>{storyReplays}</dd>
                      </div>
                      <div>
                        <dt>Familiar / new visits</dt>
                        <dd>
                          {familiar} / {storyOpens - familiar}
                        </dd>
                      </div>
                    </dl>
                    <p>Engagement only. Page visits and replays don’t measure comprehension.</p>
                  </section>
                  <section className="dashboard-section">
                    <h2>The words to revisit</h2>
                    <div className="word-observations">
                      {(Object.keys(foods) as (keyof typeof foods)[]).map(food => {
                        const attempts = result.words.filter(p => p.targetObject === food);
                        return (
                          <div key={food}>
                            <span>{foods[food].label}</span>
                            <small>
                              {attempts.length
                                ? `${attempts.filter(p => p.objectCorrect).length} / ${attempts.length} recognised`
                                : 'No independent observations yet'}
                            </small>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
                <section className="dashboard-section">
                  <h2>Recent observations</h2>
                  {progress.events.some(e => e.payload.kind === 'attempt') ? (
                    <div className="table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>When</th>
                            <th>Instruction</th>
                            <th>Response</th>
                            <th>Support</th>
                            <th>Observation</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filtered
                            .filter(e => e.payload.kind === 'attempt')
                            .slice(-20)
                            .reverse()
                            .map(e => {
                              const p = e.payload;
                              if (p.kind !== 'attempt') return null;
                              return (
                                <tr key={e.id}>
                                  <td>{date(e.createdAt)}</td>
                                  <td>{p.phrase}</td>
                                  <td>
                                    {p.selectedHeldObject && (
                                      <>Has: {foods[p.selectedHeldObject].english} · </>
                                    )}
                                    {foods[p.selectedObject].english} · {p.performedAction}
                                  </td>
                                  <td>{p.assisted ? 'Guided' : 'Independent'}</td>
                                  <td>
                                    {p.selectedHeldObject
                                      ? pairedObservation(p)
                                      : p.learningTarget === 'have-want'
                                        ? !p.objectCorrect
                                          ? 'Revisit has / asks for (not a noun-only test)'
                                          : p.actionCorrect === false
                                            ? 'Requested food recognised; revisit show / give'
                                            : 'Requested food recognised'
                                        : p.learningTarget === 'vocabulary'
                                          ? p.combinedCorrect
                                            ? 'Recognised the new food word'
                                            : 'Revisit the food word'
                                          : p.outcome === 'motor'
                                            ? 'Control slip'
                                            : p.combinedCorrect
                                              ? 'Object + action'
                                              : !p.objectCorrect && !p.actionCorrect
                                                ? 'Revisit object + action'
                                                : !p.objectCorrect
                                                  ? 'Revisit object'
                                                  : 'Revisit action'}
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="muted">Your first observations will appear after play.</p>
                  )}
                </section>
              </>
            )}
            {tab === 'notes' && (
              <>
                <div className="dashboard-heading">
                  <div>
                    <p className="journal-date">French, together</p>
                    <h1>What did you hear?</h1>
                    <p>
                      Your observations, including parent-led speaking games. No automatic speech assessment.
                    </p>
                  </div>
                </div>
                <section className="dashboard-section">
                  <h2>Add a speaking observation</h2>
                  <form
                    className="assessment-form"
                    onSubmit={e => {
                      e.preventDefault();
                      record({ kind: 'assessment', term, level, note: note.trim(), lesson: progress.lesson });
                      setNote('');
                      setSaved(true);
                    }}
                  >
                    <label>
                      Word or expression
                      <select
                        value={term}
                        onChange={e => {
                          setTerm(e.target.value);
                          setSaved(false);
                        }}
                      >
                        {terms.map(t => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <fieldset>
                      <legend>How did they say it?</legend>
                      {(
                        [
                          { value: 'independent', label: 'Says independently' },
                          { value: 'prompted', label: 'Says with prompting / repetition' },
                          { value: 'not-yet', label: 'Not yet' },
                        ] as const
                      ).map(l => (
                        <label className="radio-option" key={l.value}>
                          <input
                            name="level"
                            type="radio"
                            value={l.value}
                            checked={level === l.value}
                            onChange={() => {
                              setLevel(l.value);
                              setSaved(false);
                            }}
                          />
                          {l.label}
                        </label>
                      ))}
                    </fieldset>
                    <label>
                      Your note <span className="muted">(optional)</span>
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={note}
                        onChange={e => {
                          setNote(e.target.value);
                          setSaved(false);
                        }}
                        placeholder="Understanding, a spontaneous word, or a gesture that felt tricky…"
                      />
                    </label>
                    <div className="save-line">
                      <button className="primary">Save observation</button>
                      {saved && (
                        <span role="status">
                          <Icon name="check" size={18} /> Saved on this device
                        </span>
                      )}
                    </div>
                  </form>
                </section>
                <section className="dashboard-section">
                  <h2>Your speaking notes</h2>
                  {notes.length ? (
                    notes.map(e => {
                      const p = e.payload as Assessment;
                      return (
                        <article className="speaking-note" key={e.id}>
                          <small>
                            {date(e.createdAt)} · Lesson {p.lesson}
                          </small>
                          <h3>{p.term}</h3>
                          <span className="note-level">
                            {p.level === 'independent'
                              ? 'Says independently'
                              : p.level === 'prompted'
                                ? 'Says with prompting / repetition'
                                : 'Not yet'}
                          </span>
                          {p.note && <p>{p.note}</p>}
                        </article>
                      );
                    })
                  ) : (
                    <p className="muted">No speaking observations yet. A single word at snack time counts.</p>
                  )}
                </section>
              </>
            )}
            {tab === 'connection' && (
              <>
                <div className="dashboard-heading">
                  <div>
                    <h1>A little café, connected.</h1>
                    <p>Keep play on the iPad and your journal on the web together.</p>
                  </div>
                </div>
                <section className="dashboard-section">
                  <h2>{isConfigured() ? 'Your parent account' : 'Currently using local storage'}</h2>
                  {isConfigured() ? (
                    session() && (
                      <>
                        <p>
                          Signed in as <strong>{session()?.user.email}</strong>
                        </p>
                        <p>{progress.events.filter(e => !e.synced).length} records waiting to upload.</p>
                        <button className="secondary" onClick={() => void sync({ full: true })}>
                          <Icon name="refresh" /> Sync now
                        </button>
                        <button
                          className="text-button"
                          onClick={async () => {
                            const result = await supabase?.auth.signOut();
                            if (result?.error) setAuthMessage(result.error.message);
                          }}
                        >
                          Sign out
                        </button>
                        {authMessage && <p role="alert">{authMessage}</p>}
                      </>
                    )
                  ) : (
                    <>
                      <p>
                        Games, stories and notes work now. This browser’s dashboard can see this browser’s
                        records. Other devices will share progress once Supabase is connected.
                      </p>
                      <ol className="setup-list">
                        <li>Create a free Supabase project.</li>
                        <li>Run the supplied database setup.</li>
                        <li>
                          Add the project URL and publishable key to the app configuration, then rebuild.
                        </li>
                        <li>Create a parent account in the app, then sign in on both devices.</li>
                      </ol>
                      <p>The complete setup instructions are in the project README.</p>
                    </>
                  )}
                  <p className="data-caution">
                    Keep the app installed when rebuilding with a free Apple account. Deleting the app removes
                    local, unsynced records. Export a copy before reinstalling or changing devices.
                  </p>
                  <button className="secondary" onClick={exportProgress}>
                    <Icon name="download" /> Export progress
                  </button>
                </section>
              </>
            )}
          </>
        )}
        <footer className="dashboard-footer">
          Le monde de Milo <span>Little discoveries, never a race.</span>
        </footer>
      </div>
    </main>
  );
}
