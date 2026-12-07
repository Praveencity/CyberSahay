import Link from "next/link";
import { Check, Download, Eye, FileText, MessageSquareText, ShieldCheck } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { label } from "@/lib/complaints/workflow";
import { words } from "@/locales/portal";

const amount = "₹12,500";
const method = "PhonePe UPI";
const walkthroughSteps = [
  ["homeDescribe", 0.36],
  ["homeUnderstand", 0.70],
  ["storyPrepare", 0.88],
  ["homeReview", 0.98],
];

function exampleFields(lang) {
  return [
    ["amount", label("amount", lang), amount],
    ["method", words("storyPaymentMethod", lang), method],
    ["date", label("date", lang), words("storySampleDate", lang)],
  ];
}

export function HeroConversationPreview({ lang }) {
  const w = (key) => words(key, lang);
  return (
    <aside className="hero-preview" aria-label={w("homeExample")}>
      <div className="hero-preview-glow" aria-hidden="true" />
      <div className="hero-preview-card">
        <header className="story-stage-bar">
          <span className="hero-preview-title">
            <ShieldCheck size={17} aria-hidden="true" />
            {w("homeNavAssistant")}
          </span>
          <span>{w("homeExample")}</span>
        </header>
        <div className="hero-preview-body">
          <div className="hero-preview-section">
            <span className="story-pane-label">
              <MessageSquareText size={16} aria-hidden="true" />
              {w("homeOwnWords")}
            </span>
            <p className="story-bubble-user">{w("homeExampleMessage")}</p>
          </div>
          <div className="hero-preview-summary">
            <span className="story-pane-label">
              <Check size={16} aria-hidden="true" />
              {w("incidentWorkspaceSummary")}
            </span>
            <dl>
              <div>
                <dt>{w("category")}</dt>
                <dd>{w("homeExampleMethod")}</dd>
              </div>
              <div>
                <dt>{w("assemblyDetailsLabel")}</dt>
                <dd>{w("homeExampleDisclosed")}</dd>
              </div>
            </dl>
            <p className="hero-preview-note">{w("homeExampleNote")}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function ExampleDocument({ lang, children, className }) {
  const w = (key) => words(key, lang);
  return (
    <div className={className}>
      <div className="assembly-part assembly-subject">
        <small>{w("assemblySubjectLabel")}</small>
        <h3>{w("assemblySubjectText")}</h3>
      </div>
      <div className="assembly-part assembly-description">
        <small>{w("assemblyDescLabel")}</small>
        <p>{w("assemblyDescText")}</p>
      </div>
      <div className="assembly-part assembly-details">
        <small>{w("assemblyDetailsLabel")}</small>
        <dl>
          {exampleFields(lang).map(([key, title, value]) => (
            <div key={key}>
              <dt>{title}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="assembly-part assembly-evidence">
        <small>{w("assemblyEvidenceLabel")}</small>
        <p>{w("storyReceipt")}</p>
      </div>
      <div className="assembly-part assembly-request">
        <small>{w("assemblyRequestLabel")}</small>
        <p>{w("request")}</p>
      </div>
      <div className="assembly-part assembly-controls">{children}</div>
    </div>
  );
}

export default function StoryShowcase({ lang }) {
  const w = (key) => words(key, lang);
  const fields = exampleFields(lang);
  const values = Object.fromEntries(fields.map(([key, , value]) => [key, value]));

  function jumpToStage(progress) {
    // Use the animation's scroll range when available and estimate it from the section otherwise.
    const trigger = ScrollTrigger.getById("home-story-trigger");
    let targetTop;
    if (trigger) {
      targetTop = trigger.start + (trigger.end - trigger.start) * progress;
    } else {
      const section = document.querySelector(".home-demo-section");
      if (!section) {
        return;
      }
      const rect = section.getBoundingClientRect();
      const start = rect.top + window.scrollY - window.innerHeight * 0.78;
      const end = rect.bottom + window.scrollY - window.innerHeight * 0.85;
      targetTop = start + (end - start) * progress;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: Math.max(0, targetTop), behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <section className="home-demo home-story" aria-labelledby="home-demo-title" data-beat="0">
      <div className="story-spotlight" aria-hidden="true" />
      <div className="story-stage">
        <header className="story-stage-bar">
          <h2 id="home-demo-title"><ShieldCheck size={16} aria-hidden="true" />{w("homeDemo")}</h2>
          <span>{w("homeExample")}</span>
        </header>
        <div className="story-progress" aria-hidden="true"><span /></div>
        <div className="story-stage-content">
          <div className="story-canvas">
            <div className="story-pane-chat">
              <h3 className="story-pane-label"><MessageSquareText size={16} aria-hidden="true" />{w("homeOwnWords")}</h3>
              <blockquote className="story-bubble-user">
                {w("storyMessage").split(/({\w+})/).map((part, index) => {
                  const key = part.slice(1, -1);
                  return Object.hasOwn(values, key)
                    ? <mark className="story-token" data-token={key} key={key}>{values[key]}</mark>
                    : <span key={index}>{part}</span>;
                })}
              </blockquote>
              <div className="story-followup">
                <p>{w("storyQuestion")}</p>
                <p className="story-answer">{w("storyReply")}</p>
              </div>
            </div>

            <div className="story-pane-right">
              <div className="story-pane-facts">
                <h3 className="story-pane-label"><Check size={16} aria-hidden="true" />{w("incidentWorkspaceSummary")}</h3>
                <dl>
                  {fields.map(([key, title, value]) => (
                    <div key={key}>
                      <dt>{title}</dt>
                      <dd>
                        <span data-target-token={key}>{value}</span>
                      </dd>
                    </div>
                  ))}
                  <div>
                    <dt>{w("category")}</dt>
                    <dd>
                      <span className="story-category">{label("payment", lang)}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>{w("assemblyEvidenceLabel")}</dt>
                    <dd>
                      <span className="story-evidence">{w("storyReceipt")}</span>
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="story-pane-draft">
                <h3 className="story-pane-label"><FileText size={16} aria-hidden="true" />{w("homeDraftPreview")}</h3>
                <div className="story-paper">
                  <div className="story-draft-part">
                    <small>{w("assemblySubjectLabel")}</small>
                    <h4>{w("assemblySubjectText")}</h4>
                  </div>
                  <div className="story-draft-part">
                    <small>{w("assemblyDescLabel")}</small>
                    <p>{w("assemblyDescText")}</p>
                  </div>
                  <div className="story-draft-part story-draft-details">
                    <small>{w("assemblyDetailsLabel")}</small>
                    <dl>
                      {fields.map(([key, title, value]) => (
                        <div key={key}><dt>{title}</dt><dd>{value}</dd></div>
                      ))}
                    </dl>
                  </div>
                  <div className="story-draft-part">
                    <small>{w("assemblyEvidenceLabel")}</small>
                    <p>{w("storyReceipt")}</p>
                  </div>
                  <div className="story-draft-part assembly-controls">
                    <span><Eye size={14} aria-hidden="true" />{w("view")}</span>
                    <span><Download size={14} aria-hidden="true" />{w("pdf")}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="story-flight-layer" aria-hidden="true">
              {fields.map(([key, , value]) => (
                <span className="story-flight-chip" data-flight-token={key} key={key}>
                  {value}
                </span>
              ))}
            </div>
          </div>
        </div>
        <footer className="story-stage-footer">
          <ol className="story-steps" aria-label={w("homeDemo")}>
            {walkthroughSteps.map(([key, progress], index) => (
              <li data-step={index} key={key}>
                {index > 0 && <span className="story-step-sep" aria-hidden="true">→</span>}
                <button type="button" className="story-step-label" onClick={() => jumpToStage(progress)}>
                  {w(key)}
                </button>
              </li>
            ))}
          </ol>
          <Link
            className="skip-walkthrough"
            href="/#how-it-works"
            onClick={() => requestAnimationFrame(() => document.getElementById("how-it-works")?.focus({ preventScroll: true }))}
          >
            {w("storySkip")}
          </Link>
        </footer>
      </div>
    </section>
  );
}
