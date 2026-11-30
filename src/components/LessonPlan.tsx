import { lessonMaterials, lessonSteps, requestFood, snackStory } from '../content/session2';
export function LessonPlan() {
  return (
    <article className="lesson-plan">
      <div className="dashboard-heading">
        <div>
          <p className="journal-date">Session 2 · Screen-free · About 25 minutes</p>
          <h1>A snack at Milo’s café.</h1>
          <p>You, the teddy and real objects. Print the plan beforehand, then put screens away.</p>
          <p className="print-plan">
            <a href={`${import.meta.env.BASE_URL}guides/milo-lesson-2-screen-free.pdf`} download>
              Download the two-page printout (PDF)
            </a>
          </p>
        </div>
        <button className="secondary print-plan" onClick={() => window.print()}>
          Print this plan
        </button>
      </div>
      <section className="dashboard-section">
        <h2>Today’s two sentence goals</h2>
        <p className="target-phrase">J’ai une pomme. Je voudrais du fromage.</p>
        <p>
          Describe what you have, then ask for what you want. Practise both phrases with familiar objects
          before combining them or using new words.
        </p>
        <p>
          <strong>New words:</strong> lait and fromage. Review pomme, banane, pain, eau and montre / donne.
          “S’il te plaît” is optional.
        </p>
        <p>
          <strong>Prepare:</strong> {lessonMaterials} Never require eating or drinking as part of the
          activity.
        </p>
        <div className="phrase-strip">
          {Object.values(requestFood).map(food => (
            <span key={food}>Je voudrais {food}.</span>
          ))}
        </div>
      </section>
      <section className="dashboard-section">
        <h2>If she says only “pomme”</h2>
        <ol className="support-ladder">
          <li>Respond to her meaning: “Oui, une pomme !” Give her a few seconds to add more.</li>
          <li>Offer the matching starter: “J’ai…” or “Je voudrais…” and pause.</li>
          <li>
            If needed, model the whole phrase once: “Je voudrais une pomme.” Say it together if she wants.
          </li>
          <li>
            Serve her anyway. Keep the conversation going; no repeated demand to produce a perfect sentence.
          </li>
        </ol>
        <p>
          Use fewer turns or stop early when she is tired. Several enjoyable attempts matter more than
          completing every item.
        </p>
      </section>
      <div className="lesson-timeline">
        {lessonSteps.map((step, i) => (
          <section className="dashboard-section lesson-step" key={step.title}>
            <div className="lesson-step-heading">
              <span>{i + 1}</span>
              <div>
                <small>{step.time}</small>
                <h2>{step.title}</h2>
              </div>
            </div>
            <p>{step.setup}</p>
            <dl>
              <div>
                <dt>You, as yourself</dt>
                <dd lang="fr">{step.parent}</dd>
              </div>
              <div>
                <dt>You, as Milo</dt>
                <dd lang="fr">{step.milo}</dd>
              </div>
              <div>
                <dt>Her turn</dt>
                <dd>{step.child}</dd>
              </div>
              <div>
                <dt>If she needs help</dt>
                <dd>{step.support}</dd>
              </div>
            </dl>
          </section>
        ))}
      </div>
      <section className="dashboard-section">
        <h2>The whole story · Le goûter de Milo</h2>
        {snackStory.map((p, i) => (
          <div className="story-script" key={p.text}>
            <small>Moment {i + 1} · Milo</small>
            <p lang="fr">{p.text}</p>
            <span>{p.direction}</span>
          </div>
        ))}
        <p>
          Act this out with the teddy and props. Tell it again if she wants; there are no compulsory
          questions.
        </p>
      </section>
      <section className="dashboard-section">
        <h2>After the session</h2>
        <p>
          Write an example of each phrase on paper and the help you gave. For example: “Je voudrais de l’eau”
          after a starter. Repeating a model is different from a spontaneous request; both are useful
          observations.
        </p>
        <p>
          You can add it to Speaking &amp; notes later if useful. There is no screen, recording, game score or
          app-stage requirement in this lesson.
        </p>
        <p>
          <strong>Tomorrow:</strong> describe what you have and ask for what you want at snack time, for about
          two minutes. Keep both useful phrases in play.
        </p>
        <p className="data-caution">
          The modelling, gradual support and role-play choices are informed by{' '}
          <a
            href="https://help-for-early-years-providers.education.gov.uk/areas-of-learning/communication-and-language/exploring-language"
            target="_blank"
            rel="noreferrer"
          >
            DfE guidance on exploring language
          </a>
          . This is an informal family lesson, not a developmental assessment.
        </p>
      </section>
    </article>
  );
}
