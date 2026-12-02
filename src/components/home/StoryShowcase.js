import { Check, Download, Eye, FileText, MessageSquareText, ShieldCheck } from "lucide-react";
import { label } from "@/lib/complaints/workflow";
import { words } from "@/locales/portal";

const amount = "₹12,500";
const method = "PhonePe UPI";
const phases = ["storyScroll", "storyExtract", "homeUnderstand", "homeOrganize", "homeReview"];

function exampleFields(lang) {
  return [
    ["amount", label("amount", lang), amount],
    ["method", words("storyPaymentMethod", lang), method],
    ["date", label("date", lang), words("storySampleDate", lang)],
  ];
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
            <div key={key}><dt>{title}</dt><dd>{value}</dd></div>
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
  return (
    <section className="home-demo home-story" aria-labelledby="home-demo-title" data-beat="0">
      <div className="story-stage">
        <header className="story-stage-bar">
          <h2 id="home-demo-title"><ShieldCheck size={17} aria-hidden="true" />{w("homeDemo")}</h2>
          <span>{w("homeExample")}</span>
        </header>
        <div className="story-progress" aria-hidden="true"><span /></div>
        <div className="story-stage-content">
          <div className="story-canvas">
            <div className="story-pane-chat">
              <h3 className="story-pane-label"><MessageSquareText size={17} aria-hidden="true" />{w("homeOwnWords")}</h3>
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
            <div className="story-pane-facts">
              <h3 className="story-pane-label"><Check size={17} aria-hidden="true" />{w("incidentWorkspaceSummary")}</h3>
              <dl>
                {fields.map(([key, title, value]) => (
                  <div key={key}><dt>{title}</dt><dd><span data-target-token={key}>{value}</span></dd></div>
                ))}
                <div><dt>{w("category")}</dt><dd><span className="story-category">{label("payment", lang)}</span></dd></div>
                <div><dt>{w("assemblyEvidenceLabel")}</dt><dd><span className="story-evidence">{w("storyReceipt")}</span></dd></div>
              </dl>
            </div>
            <div className="story-flight-layer" aria-hidden="true">
              {fields.map(([key, , value]) => <span className="story-flight-chip" data-flight-token={key} key={key}>{value}</span>)}
            </div>
          </div>
          <div className="story-pane-draft">
            <h3 className="story-pane-label"><FileText size={17} aria-hidden="true" />{w("homeDraftPreview")}</h3>
            <ExampleDocument className="story-paper" lang={lang}>
              <span><Eye size={15} aria-hidden="true" />{w("view")}</span>
              <span><Download size={15} aria-hidden="true" />{w("pdf")}</span>
            </ExampleDocument>
          </div>
        </div>
        <footer className="story-stage-footer">
          <span className="story-caption" aria-hidden="true">
            {phases.map((key, index) => <span data-caption={index} key={key}>{w(key)}</span>)}
          </span>
          <a className="skip-walkthrough" href="#how-it-works">{w("storySkip")}</a>
        </footer>
      </div>
    </section>
  );
}
