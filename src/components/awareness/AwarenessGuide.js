"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, LibraryBig } from "lucide-react";
import { guideGroups, guides } from "@/config/awareness";
import { awarenessPath, awarenessUiCopy, guideCopy } from "@/config/awareness/languages";
import { guideSources } from "@/config/awareness/sources";
import { starters } from "@/config/starters";
import { useSavedGuides } from "@/hooks/useSavedGuides";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import {
  AssistanceCallout,
  AwarenessLanguageSelect,
  BookmarkGuide,
  CategoryBadge,
  OfficialReportingCard,
  useAwarenessLanguage,
} from "./AwarenessShared";
import GuideToolkit, { toolkitWordCount } from "./GuideToolkit";

// Reuse one illustration per category for guides with a listed source.
const GUIDE_COVERS = {
  messages: "/awareness/messages-illustration.webp",
  accounts: "/awareness/accounts-illustration.webp",
};

export default function AwarenessGuide({ slug, notes, requestedLanguage }) {
  const { t, lang, selected } = useAwarenessLanguage(requestedLanguage);
  // Article copy comes from configuration. Optional editor notes arrive as props.
  const [title, summary, warning, next] = guideCopy(slug, lang);
  const guideRef = useScrollReveal(slug);
  const progressBarRef = useRef(null);
  // The category supplies the toolkit, while the slug identifies the article and its source.
  const group = guideGroups[slug];
  const source = guideSources[slug];
  const cover = source && GUIDE_COVERS[group];
  const savedGuides = useSavedGuides();
  const isSaved = savedGuides?.includes(slug) ?? false;
  const [activeSection, setActiveSection] = useState("warning-signs");

  // Estimate reading time from the localized article, editor note, and checklist copy.
  const proseWordCount = [title, summary, warning, next, notes[lang]]
    .filter(Boolean)
    .join(" ")
    .trim()
    .split(/\s+/u)
    .filter(Boolean).length;
  const articleWords = proseWordCount + toolkitWordCount(group, t);
  // Allow one minute for short guides and estimate longer ones at 150 words per minute.
  const readMinutes = Math.max(1, Math.round(articleWords / 150));

  // Keep the contents links in reading order and include only notes shown in this language.
  const tocSections = [
    ["warning-signs", t("Warning signs", "चेतावनी के संकेत", "ਚੇਤਾਵਨੀ ਦੇ ਸੰਕੇਤ")],
    ["safety-check", t("A safer response", "सुरक्षित प्रतिक्रिया", "ਸੁਰੱਖਿਅਤ ਜਵਾਬ")],
    ["action-checklist", t("Action checklist", "कार्य सूची", "ਕਾਰਵਾਈ ਸੂਚੀ")],
    ["next-steps", t("What you can do", "आप क्या कर सकते हैं", "ਤੁਸੀਂ ਕੀ ਕਰ ਸਕਦੇ ਹੋ")],
    ...(notes[lang]
      ? [["editor-note", t("Editor’s note", "संपादक का नोट", "ਸੰਪਾਦਕ ਦਾ ਨੋਟ")]]
      : []),
    ["official-reporting", t(...awarenessUiCopy.officialReportingHeading)],
  ];
  // Reconnect the observer when the available section IDs change, including the editor note.
  const tocKey = tocSections.map(([id]) => id).join(",");

  useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) {
      return undefined;
    }

    function updateProgress() {
      // Measure the full page, including the sidebar and any editor note.
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      // Update the bar directly to avoid re-rendering the article on every scroll event.
      bar.style.transform = `scaleX(${ratio})`;
    }

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [slug]);

  useEffect(() => {
    const root = guideRef.current;
    if (!root || !("IntersectionObserver" in window)) {
      return undefined;
    }

    const ids = tocKey.split(",").filter(Boolean);
    const targets = ids.map((id) => root.querySelector(`#${id}`)).filter(Boolean);
    if (targets.length === 0) {
      return undefined;
    }

    // Use an observation band near the top of the viewport to highlight the contents link.
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) {
          // When multiple sections enter the band together, highlight the uppermost one.
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -60% 0px", threshold: 0.05 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [guideRef, slug, tocKey]);

  function handleTocClick(event, sectionId) {
    const target = document.getElementById(sectionId);
    if (!target) {
      return;
    }
    event.preventDefault();
    // Use an instant jump when the reader has requested reduced motion.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    // Update the section anchor in the current history entry.
    window.history.replaceState(null, "", `#${sectionId}`);
  }

  const relatedGuides = Object.keys(guides).filter(
    (id) => id !== slug && guideGroups[id] === guideGroups[slug]
  );

  return (
    <main className="awareness-page awareness-guide" lang={lang} ref={guideRef}>
      <div className="reading-progress" aria-hidden="true">
        <span className="reading-progress-bar" ref={progressBarRef} />
      </div>

      <div className="guide-hero-band" data-topic={group}>
        <div className="container">
          <div className="guide-actions">
            <Link className="guide-back" href={awarenessPath({ lang: selected })}>
              <LibraryBig size={17} aria-hidden="true" />
              {t("All safety topics", "सभी सुरक्षा विषय", "ਸਾਰੇ ਸੁਰੱਖਿਆ ਵਿਸ਼ੇ")}
            </Link>
            <div className="guide-action-links">
              <a href="#official-reporting">{t(...awarenessUiCopy.officialReportingHeading)}</a>
              <BookmarkGuide slug={slug} saved={isSaved} t={t} />
            </div>
          </div>

          <header
            className={cover ? "guide-heading guide-heading-illustrated" : "guide-heading"}
            data-topic={group}
          >
            <div>
              <div className="guide-meta-row">
                <CategoryBadge slug={slug} t={t} />
                <span className="guide-read-time">
                  <Clock size={14} aria-hidden="true" />
                  {readMinutes} {t("min read", "मिनट पढ़ें", "ਮਿੰਟ ਪੜ੍ਹੋ")}
                </span>
              </div>
              <h1>{title}</h1>
              <p>{summary}</p>
            </div>

            {cover && (
              <Image
                className="awareness-cover"
                data-scroll-reveal="clip-x"
                src={cover}
                alt=""
                width={960}
                height={540}
                sizes="(max-width: 720px) 90vw, 420px"
              />
            )}
          </header>

          <AwarenessLanguageSelect slug={slug} lang={lang} t={t} />
        </div>
      </div>

      <div className="guide-reading-band">
        <div className="container guide-columns">
          <article className="guide-content" data-topic={group}>
            <section className="card warning-card" id="warning-signs">
              <h2>{t("Warning signs", "चेतावनी के संकेत", "ਚੇਤਾਵਨੀ ਦੇ ਸੰਕੇਤ")}</h2>
              <p>{warning}</p>
            </section>

            {/* Find the assistant starter for the guide category, which can span several topics. */}
            <AssistanceCallout
              article
              t={t}
              starter={starters.find(({ topic }) => topic === group)}
            />

            {/* Reset checklist answers when opening a different guide. */}
            <GuideToolkit key={slug} group={group} t={t} />

            <section className="card guide-prose-card" id="next-steps">
              <h2>{t("What you can do", "आप क्या कर सकते हैं", "ਤੁਸੀਂ ਕੀ ਕਰ ਸਕਦੇ ਹੋ")}</h2>
              <p>{next || summary}</p>
            </section>

            {/* Editor notes are published for individual languages. */}
            {notes[lang] && (
              <section className="card editor-note guide-prose-card" id="editor-note">
                <h2>{t("Editor’s note", "संपादक का नोट", "ਸੰਪਾਦਕ ਦਾ ਨੋਟ")}</h2>
                <p>{notes[lang]}</p>
              </section>
            )}
          </article>

          <aside className="guide-sidebar">
            <nav
              className="card guide-contents"
              aria-label={t("In this guide", "इस मार्गदर्शिका में", "ਇਸ ਗਾਈਡ ਵਿੱਚ")}
            >
              <strong>{t("In this guide", "इस मार्गदर्शिका में", "ਇਸ ਗਾਈਡ ਵਿੱਚ")}</strong>
              {tocSections.map(([id, sectionTitle]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={activeSection === id ? "location" : undefined}
                  onClick={(event) => handleTocClick(event, id)}
                >
                  {sectionTitle}
                </a>
              ))}
            </nav>

            <OfficialReportingCard translate={t} id="official-reporting" />

            <section className="card">
              <h2>{t("Related guides", "संबंधित मार्गदर्शिकाएँ", "ਸਬੰਧਤ ਗਾਈਡਾਂ")}</h2>
              <ul>
                {relatedGuides.map((id) => (
                  <li key={id}>
                    {/* Carry an explicit guide language through to the next article. */}
                    <Link href={awarenessPath({ slug: id, lang: selected })}>
                      {guideCopy(id, lang)[0]}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section className="card">
              <h2>{t("Further reading", "और पढ़ें", "ਹੋਰ ਪੜ੍ਹੋ")}</h2>
              <ul>
                {source && (
                  <li>
                    <a href={source[0]}>{t(...source.slice(1))}</a>
                  </li>
                )}
                <li>
                  <a href="https://ps.keralapolice.gov.in/malappuramcyberps-ps/notifications/WHAT-TO-DO-IF-YOU-ARE-A-VICTIM-OF-CYBER-FRAUD-3541">
                    {t(
                      "Kerala Police · Steps after cyber fraud",
                      "केरल पुलिस · साइबर ठगी के बाद",
                      "ਕੇਰਲ ਪੁਲਿਸ · ਸਾਈਬਰ ਠੱਗੀ ਤੋਂ ਬਾਅਦ"
                    )}
                  </a>
                </li>
                {guideGroups[slug] === "messages" && (
                  <li>
                    <a href="https://consumer.ftc.gov/articles/how-recognize-avoid-phishing-scams">
                      {t(
                        "FTC · Recognizing phishing",
                        "एफटीसी · फ़िशिंग पहचानें",
                        "ਐੱਫਟੀਸੀ · ਫਿਸ਼ਿੰਗ ਪਛਾਣੋ"
                      )}
                    </a>
                  </li>
                )}
                {["task-jobs", "shopping-and-job-scams"].includes(slug) && (
                  <li>
                    <a href="https://consumer.ftc.gov/articles/job-scams">
                      {t("FTC · Job scams", "एफटीसी · नौकरी की ठगी", "ਐੱਫਟੀਸੀ · ਨੌਕਰੀ ਠੱਗੀ")}
                    </a>
                  </li>
                )}
              </ul>
            </section>

            <section className="card source-card">
              <h2>{t("Trusted references", "विश्वसनीय संदर्भ", "ਭਰੋਸੇਯੋਗ ਹਵਾਲੇ")}</h2>
              <a href="https://www.npci.org.in/fraud-awareness">
                NPCI · {t("Payment safety", "भुगतान सुरक्षा", "ਭੁਗਤਾਨ ਸੁਰੱਖਿਆ")}
              </a>
              <a href="https://consumer.ftc.gov/articles/how-recover-your-hacked-email-or-social-media-account">
                FTC · {t("Account recovery", "खाता रिकवरी", "ਖਾਤਾ ਰਿਕਵਰੀ")}
              </a>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
