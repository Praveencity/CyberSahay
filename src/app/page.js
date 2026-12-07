"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown, ArrowRight, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  FileCheck2, FolderOpen, Globe, History, ListChecks,
  MessageSquareText, PhoneCall, ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/layout/LanguageProvider";
import { useSiteAccount } from "@/components/layout/SiteShell";
import StoryShowcase, { ExampleDocument, HeroConversationPreview } from "@/components/home/StoryShowcase";
import { useHomepageMotion } from "@/components/home/useHomepageMotion";
import { guideGroups } from "@/config/awareness";
import { groups } from "@/config/awareness/groups";
import { feedTypes } from "@/config/feed";
import { label } from "@/lib/complaints/workflow";
import { guideCopy } from "@/config/awareness/languages";
import { portalLanguages } from "@/config/languages";
import { financialFraudHelpline, nationalCybercrimePortal } from "@/config/reporting";
import { starters } from "@/config/starters";
import { words } from "@/locales/portal";
import "./home.css";

const showcaseGuides = [
  "qr-refund",
  "impersonation",
  "account-recovery",
  "payment-and-investment-fraud",
  "digital-arrest",
];
const steps = [
  [MessageSquareText, "homeDescribe", "homeDescribeBody"],
  [ListChecks, "homeUnderstand", "homeUnderstandBody"],
  [FolderOpen, "homeOrganize", "homeOrganizeBody"],
  [FileCheck2, "homeReview", "homeReviewBody"],
];
const topicDescriptions = {
  money: "homeTopicMoney",
  messages: "homeTopicMessages",
  accounts: "homeTopicAccounts",
  reporting: "homeTopicReporting",
};
const questions = ["What", "File", "Missing", "Languages", "Edit", "Report", "Privacy"];

function OfficialLink({ children }) {
  return <a href={nationalCybercrimePortal} target="_blank" rel="noopener noreferrer"><span>{children}</span></a>;
}

function StartComplaint({ children }) {
  return (
    <Link className="btn home-start" href="/assistant">
      <span>{children}</span><ArrowRight size={17} aria-hidden="true" />
    </Link>
  );
}

function LanguageNames() {
  return Object.entries(portalLanguages).map(([code, name], index) => (
    <span key={code}>
      {index > 0 && <span aria-hidden="true"> · </span>}
      <span lang={code}>{name}</span>
    </span>
  ));
}

export default function Home() {
  const { t, lang, setLang } = useLanguage();
  const user = useSiteAccount();
  const isAdmin = user?.role === "ADMIN";
  const homeRef = useRef(null);
  const guidesViewportRef = useRef(null);
  useHomepageMotion(homeRef, lang);

  const w = (key) => words(key, lang);

  function nudgeGuides(direction) {
    const viewport = guidesViewportRef.current;
    if (!viewport) {
      return;
    }
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const card = viewport.querySelector(".awareness-topic");
    const step = card ? card.offsetWidth + 16 : viewport.clientWidth;
    viewport.scrollBy({
      left: direction * step,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  return (
    <main className="home" ref={homeRef}>
      <section className="home-urgent" aria-labelledby="home-urgent-title">
        <div className="container">
          <p><strong id="home-urgent-title">{w("homeUrgent")}</strong>{" "}{w("homeBank")}</p>
          <div className="home-urgent-actions">
            <a className="home-call" href={`tel:${financialFraudHelpline}`}>
              <PhoneCall size={14} aria-hidden="true" /><span>{w("homeCall")} {financialFraudHelpline}</span>
            </a>
            <OfficialLink>{w("homeOfficial")}</OfficialLink>
          </div>
        </div>
      </section>

      <div className="home-aurora-band">
        <div className="home-hero-ambient gradient-layer gradient-animate-ambient" aria-hidden="true" />
        <section className="home-feature" aria-labelledby="home-title">
          <div className="container home-hero">
            <div className="home-hero-copy">
              <h1 id="home-title">
                <span className="hero-title-line">{w("homeHeadline")}</span>
              </h1>
              <p className="home-intro">{w("homeIntro")}</p>
              <div className="actions">
                {isAdmin ? (
                  <Link className="btn home-start" href="/admin">
                    <span>{w("adminDashboard")}</span><ArrowRight size={17} aria-hidden="true" />
                  </Link>
                ) : (
                  <StartComplaint>{w("homeStart")}</StartComplaint>
                )}
                {user && !isAdmin && (
                  <Link className="btn secondary" href="/complaints?filter=drafts">
                    <History size={16} aria-hidden="true" /><span>{w("homeResume")}</span>
                  </Link>
                )}
                {!user && (
                  <a className="btn secondary" href="#how-it-works">
                    <ArrowDown size={16} aria-hidden="true" /><span>{w("homeHowLink")}</span>
                  </a>
                )}
              </div>
              <div className="home-hero-meta">
                <p>
                  <Globe size={15} aria-hidden="true" />
                  <span>
                    <LanguageNames />
                  </span>
                </p>
                <p>
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>
                    {w("homeTrust")} <Link href="/privacy">{w("homePrivacy")}</Link>
                  </span>
                </p>
              </div>
            </div>
            <HeroConversationPreview lang={lang} />
          </div>
        </section>

        <section className="home-demo-section" aria-labelledby="home-story-heading">
          <div className="container home-section home-demo-layout">
            <div className="home-demo-header">
              <h2 id="home-story-heading" className="reveal-mask">
                <span>{w("homeStoryHeading")}</span>
              </h2>
              <p>{w("homeStoryBody")}</p>
            </div>
            <StoryShowcase lang={lang} />
          </div>
        </section>
      </div>

      <section className="home-process" aria-labelledby="how-it-works">
        <div className="container home-section">
          <h2 id="how-it-works" tabIndex={-1}>
            <span>{w("homeSteps")}</span>
          </h2>
          <ol className="home-step-grid" role="list">
            {steps.map(([Icon, title, description], index) => (
              <li key={title}>
                <div className="home-step-node">
                  <span className="home-step-num" aria-hidden="true">0{index + 1}</span>
                </div>
                <div className="home-step-copy">
                  <h3><Icon size={17} strokeWidth={1.75} aria-hidden="true" />{w(title)}</h3>
                  <p>{w(description)}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {!isAdmin && (
        <section className="home-band" aria-labelledby="home-assistant-title">
          <div className="container home-section home-assistant">
            <div className="home-assistant-editorial">
              <h2 id="home-assistant-title">
                <span>{w("homeAssistantHeading")}</span>
              </h2>
              <p>{w("homeAssistantIntro")}</p>
              <Link className="home-text-link" href="/assistant"><span>{w("homeFreeform")}</span><ArrowRight size={16} aria-hidden="true" /></Link>
              <div className="home-editorial-frame">
                <Image
                  className="home-editorial-image"
                  src="/complaint-illustration.webp"
                  width={1280}
                  height={960}
                  sizes="(max-width: 900px) 100vw, 420px"
                  alt=""
                />
              </div>
            </div>
            <div className="home-starters-panel">
              <h3>{w("startWithPrompt")}</h3>
              <div className="home-starters">
                {starters.map(({ id, topic, Icon, title }) => (
                  <Link key={id} data-topic={topic} href={`/assistant?starter=${id}`}>
                    <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                    <span>{w(title)}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="container home-resources">
        <section className="home-section home-topics-stage" aria-labelledby="home-topics-title">
          <div className="home-topics-intro">
            <h2 id="home-topics-title">
              <span>{w("homeTopics")}</span>
            </h2>
            <p>{w("homeTopicsBody")}</p>
            <Link className="home-text-link" href="/awareness"><span>{w("homeLibrary")}</span><ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          <div className="home-topic-grid">
            {Object.entries(groups).map(([id, [Icon, ...name]], index) => (
              <Link
                key={id}
                className="home-card"
                data-topic={id}
                href={`/awareness?group=${id}`}
                style={{ "--stack-index": index }}
              >
                <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
                <div>
                  <h3>{t(...name)}</h3>
                  <p>{w(topicDescriptions[id])}</p>
                  <ul className="home-card-categories" role="list">
                    {Object.entries(feedTypes)
                      .filter(([, [slug]]) => guideGroups[slug] === id)
                      .map(([category]) => (
                        <li key={category}>{label(category, lang)}</li>
                      ))}
                  </ul>
                </div>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>


      </div>

      <section className="home-language" aria-labelledby="home-language-title">
        <div className="container home-section">
          <div className="lang-editorial">
            <h2 id="home-language-title">
              <span>{w("homeLanguages")}</span>
            </h2>
            <p>{w("homeLanguagesBody")}</p>
            <div className="home-language-links">
              {Object.entries(portalLanguages).map(([code, name]) => (
                <Link
                  lang={code}
                  key={code}
                  href={isAdmin ? `/awareness?lang=${code}` : `/assistant?lang=${code}`}
                  onClick={() => setLang(code)}
                >
                  {name}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>

          <div className="lang-showcase-stage" aria-label={w("homeLanguages")}>
            <div className="lang-mask-window">
              {Object.entries(portalLanguages).map(([code, name]) => (
                <div key={code} className="lang-phrase-line" lang={code}>
                  <span className="lang-code-tag">{name}</span>
                  <strong>{words("incidentWelcome", code)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="home-awareness-band" aria-labelledby="home-guides-title">
        <div className="container home-library">
          <div className="section-heading">
            <div>
              <h2 id="home-guides-title">
                <span>{w("homeGuides")}</span>
              </h2>
            </div>
            <div className="home-guides-controls">
              <button type="button" className="home-guide-nav" aria-label={w("prevGuide")} onClick={() => nudgeGuides(-1)}>
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <button type="button" className="home-guide-nav" aria-label={w("nextGuide")} onClick={() => nudgeGuides(1)}>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
              <Link className="home-text-link" href="/awareness"><span>{w("homeLibrary")}</span><ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </div>
          <div className="home-guides-viewport" ref={guidesViewportRef}>
            <div className="home-guides-layout">
              {showcaseGuides.map((slug, index) => {
                const [title, summary] = guideCopy(slug, lang);
                const topic = guideGroups[slug];
                const [Icon, ...category] = groups[topic];
                return (
                  <Link
                    key={slug}
                    className={"awareness-topic" + (index === 0 ? " home-guide-featured" : "")}
                    data-topic={topic}
                    href={`/awareness/${slug}`}
                  >
                    <small className="topic-kind"><Icon size={15} aria-hidden="true" />{t(...category)}</small>
                    <h3>{title}</h3>
                    <p>{summary}</p>
                    <span>{w("homeRead")}<ArrowRight size={15} aria-hidden="true" /></span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="home-faq" aria-labelledby="home-faq-title">
        <div className="container home-section">
          <h2 id="home-faq-title">{w("homeFaq")}</h2>
          <div>
            {questions.map((question) => (
              <details key={question}>
                <summary>
                  {w(`homeFaq${question}`)}
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <p>
                  {question === "Languages" ? (
                    <LanguageNames />
                  ) : (
                    w(`homeFaq${question}Answer`)
                  )}
                  {question === "Privacy" && (
                    <>
                      {" "}
                      <Link href="/privacy">{w("homePrivacy")}</Link>
                    </>
                  )}
                  {question === "Report" && (
                    <>
                      {" "}
                      <OfficialLink>{w("homeOfficial")}</OfficialLink>
                    </>
                  )}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="home-assembly" aria-labelledby="home-assembly-title">
        <div className="container home-section home-assembly-grid">
          <div className="home-assembly-copy">
            <p className="story-kicker">{w("homeExample")}</p>
            <h2 id="home-assembly-title">
              <span>{w("assemblyHeading")}</span>
            </h2>
            <p>{w("assemblyBody")}</p>
            <p className="assembly-disclaimer">{w("homeTrust")}</p>
          </div>

          <ExampleDocument className="assembly-paper" lang={lang}>
            <span className="assembly-ready-note">
              <CheckCircle2 size={16} aria-hidden="true" />{w("assemblyReviewLabel")}
            </span>
            <div className="actions">
              {!isAdmin && <StartComplaint>{w("homeStart")}</StartComplaint>}
              <OfficialLink>{w("homeOfficial")}</OfficialLink>
            </div>
          </ExampleDocument>
        </div>
      </section>

    </main>
  );
}
