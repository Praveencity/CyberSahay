"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Bookmark,
  LayoutGrid,
  List,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import CommunityFeed from "@/components/feed/CommunityFeed";
import { guideGroups, guides } from "@/config/awareness";
import { groups } from "@/config/awareness/groups";
import { awarenessPath, awarenessUiCopy, guideCopy } from "@/config/awareness/languages";
import { guideSources } from "@/config/awareness/sources";
import { useSavedGuides } from "@/hooks/useSavedGuides";
import { useParallax, useScrollReveal } from "@/hooks/useScrollReveal";
import {
  AssistanceCallout,
  AwarenessLanguageSelect,
  BookmarkGuide,
  CategoryBadge,
  OfficialReportingCard,
  useAwarenessLanguage,
} from "./AwarenessShared";
import { SafetyDiagram } from "./SafetyVisual";

// List guides with a source entry first and include the remaining catalog entries after them.
const FEATURED_TOPICS = Object.keys(guideSources);
const ORDERED_TOPICS = [
  ...FEATURED_TOPICS,
  ...Object.keys(guides).filter((slug) => !Object.hasOwn(guideSources, slug)),
];
const FEATURED_LIBRARY_SLUG = "digital-arrest";

// Normalize Unicode compatibility forms and case for both the query and catalog text.
function normalizeSearch(text) {
  return text.normalize("NFKC").toLowerCase();
}

export default function AwarenessLibrary({
  selectedGroup,
  requestedLanguage,
  savedOnly,
  showFeed,
}) {
  const { lang, selected, t } = useAwarenessLanguage(requestedLanguage);
  const [query, setQuery] = useState("");
  // Store grid or list preference locally while navigation controls the library filters.
  const [viewMode, setViewMode] = useState("grid");
  const savedGuides = useSavedGuides();
  // The saved-guides view waits for browser storage before showing its empty state.
  const isReady = !savedOnly || savedGuides !== null;
  const searchInputRef = useRef(null);
  const awarenessRef = useScrollReveal("awareness-library");
  useParallax(awarenessRef, "awareness-library");

  // Treat an absent or unrecognized category from the URL as the full catalog.
  const activeGroup = Object.hasOwn(groups, selectedGroup) ? selectedGroup : "all";
  const searchTerms = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);

  const visibleSlugs = ORDERED_TOPICS.filter((slug) => {
    // Apply bookmark and category filters before building the search text.
    if (savedOnly && !savedGuides?.includes(slug)) {
      return false;
    }
    const category = guideGroups[slug];
    if (activeGroup !== "all" && activeGroup !== category) {
      return false;
    }
    if (searchTerms.length === 0) {
      return true;
    }

    const categoryLabel = groups[category].slice(1);
    // Include the localized article text and the English catalog's technical terms.
    const searchableText = normalizeSearch(
      [...guideCopy(slug, lang), ...guideCopy(slug, "en"), t(...categoryLabel), categoryLabel[0]].join(
        " "
      )
    );
    // Each search word must occur somewhere in the combined text.
    return searchTerms.every((term) => searchableText.includes(term));
  });

  // Show the featured guide on the unfiltered library landing view.
  const showFeatured =
    !showFeed &&
    !savedOnly &&
    searchTerms.length === 0 &&
    activeGroup === "all" &&
    Object.hasOwn(guides, FEATURED_LIBRARY_SLUG);

  const [featuredTitle, featuredSummary, featuredWarning] = showFeatured
    ? guideCopy(FEATURED_LIBRARY_SLUG, lang)
    : [];

  function handleClearSearch() {
    setQuery("");
    // Return to the input when clearing removes the button that had focus.
    searchInputRef.current?.focus();
  }

  function handleSearchKeyDown(event) {
    // Let the input method handle Escape while the user is composing text.
    if (event.key === "Escape" && query && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleClearSearch();
    }
  }

  function renderGuideCount() {
    if (!isReady) {
      return null;
    }
    // English uses singular and plural labels. Other languages use the translated count label.
    if (lang === "en") {
      const noun = visibleSlugs.length === 1 ? "guide" : "guides";
      return `${visibleSlugs.length} ${noun}`;
    }
    const formattedCount = new Intl.NumberFormat(lang).format(visibleSlugs.length);
    return `${formattedCount} ${t("Guides", "मार्गदर्शिकाएँ", "ਗਾਈਡਾਂ")}`;
  }

  const showEmptySavedMessage = savedOnly && savedGuides?.length === 0;

  return (
    <main className="awareness-page awareness-library" lang={lang} ref={awarenessRef}>
      <div className="awareness-hero-band">
        <div className="container">
          <header className="library-hero">
            <div>
              <p className="library-eyebrow">
                {t("Cyber awareness", "साइबर जागरूकता", "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ")}
              </p>
              <h1 className="reveal-mask">
                <span>{t(...awarenessUiCopy.heroTitle)}</span>
              </h1>
              <p>{t(...awarenessUiCopy.heroSubtitle)}</p>

              {!showFeed && (
                <div className="awareness-search" role="search">
                  <label htmlFor="guide-search">
                    {t("Find a safety topic", "सुरक्षा विषय खोजें", "ਸੁਰੱਖਿਆ ਵਿਸ਼ਾ ਲੱਭੋ")}
                  </label>
                  <div className="guide-search-field">
                    <Search size={18} aria-hidden="true" />
                    <input
                      id="guide-search"
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      aria-controls="guide-results"
                      placeholder={t(...awarenessUiCopy.searchPlaceholder)}
                      onChange={(event) => setQuery(event.target.value)}
                      onKeyDown={handleSearchKeyDown}
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={handleClearSearch}
                        aria-label={t("Clear search", "खोज साफ़ करें", "ਖੋਜ ਸਾਫ਼ ਕਰੋ")}
                      >
                        <X size={18} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            <Image
              className="awareness-cover"
              data-scroll-reveal="clip-y"
              data-parallax="7"
              src="/awareness/library-illustration.webp"
              alt=""
              width={960}
              height={720}
              sizes="(max-width: 600px) 95px, 320px"
              fetchPriority="high"
            />
          </header>
        </div>
      </div>

      <div className="awareness-tabs-band">
        <div className="container">
          <nav
            className="awareness-sections"
            aria-label={t("Cyber awareness", "साइबर जागरूकता", "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ")}
          >
            <Link
              href={awarenessPath({ group: activeGroup, lang: selected, saved: savedOnly })}
              aria-current={!showFeed ? "page" : undefined}
              scroll={false}
            >
              <BookOpen size={17} aria-hidden="true" />
              {t(...awarenessUiCopy.safetyGuidesTab)}
            </Link>
            <Link
              href={`/awareness?view=feed${selected ? `&lang=${selected}` : ""}`}
              aria-current={showFeed ? "page" : undefined}
              scroll={false}
            >
              <UsersRound size={17} aria-hidden="true" />
              {t(...awarenessUiCopy.communityFeedTab)}
            </Link>
          </nav>
        </div>
      </div>

      {showFeed ? (
        <div className="awareness-feed-band">
          <div className="container">
            <CommunityFeed />
          </div>
        </div>
      ) : (
        <>
          <div className="awareness-mint-band">
            <div className="container">
              <section className="awareness-first-steps" aria-labelledby="scam-steps">
                <h2 id="scam-steps">{t(...awarenessUiCopy.scamStepsTitle)}</h2>
                <SafetyDiagram t={t} />
              </section>
            </div>
          </div>

          <div className="awareness-library-band">
            <div className="container">
              <section
                className="library-results"
                aria-labelledby="guide-results-title"
                id="guide-results"
              >
                <div className="library-toolbar">
                  <div className="library-toolbar-heading">
                    <h2 id="guide-results-title" className="reveal-mask" data-scroll-reveal="mask">
                      <span>{t(...awarenessUiCopy.safetyGuidesTab)}</span>
                    </h2>
                    <div className="library-toolbar-controls">
                      <AwarenessLanguageSelect
                        group={activeGroup}
                        lang={lang}
                        saved={savedOnly}
                        t={t}
                      />
                      <div
                        className="library-layout-toggle"
                        role="group"
                        aria-label={t("Guide collection", "मार्गदर्शिका संग्रह", "ਗਾਈਡ ਸੰਗ੍ਰਹਿ")}
                      >
                        <button
                          type="button"
                          aria-pressed={viewMode === "grid"}
                          aria-label={t("Grid view", "ग्रिड दृश्य", "ਗਰਿੱਡ ਦ੍ਰਿਸ਼")}
                          title={t("Grid view", "ग्रिड दृश्य", "ਗਰਿੱਡ ਦ੍ਰਿਸ਼")}
                          onClick={() => setViewMode("grid")}
                        >
                          <LayoutGrid size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-pressed={viewMode === "list"}
                          aria-label={t("List view", "सूची दृश्य", "ਸੂਚੀ ਦ੍ਰਿਸ਼")}
                          title={t("List view", "सूची दृश्य", "ਸੂਚੀ ਦ੍ਰਿਸ਼")}
                          onClick={() => setViewMode("list")}
                        >
                          <List size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Category links preserve the selected language and the saved-guides view. */}
                  <nav
                    className="library-filters"
                    aria-label={t(
                      "Guide topics",
                      "मार्गदर्शिका के विषय",
                      "ਗਾਈਡ ਦੇ ਵਿਸ਼ੇ",
                      "গাইডের বিষয়",
                      "வழிகாட்டித் தலைப்புகள்"
                    )}
                  >
                    {["all", ...Object.keys(groups)].map((id) => {
                      const [Icon, ...name] = groups[id] || [];
                      return (
                        <Link
                          key={id}
                          data-topic={id}
                          href={awarenessPath({ group: id, lang: selected, saved: savedOnly })}
                          scroll={false}
                          aria-current={activeGroup === id ? "true" : undefined}
                        >
                          {Icon && <Icon size={16} aria-hidden="true" />}
                          {Icon ? t(...name) : t("All topics", "सभी विषय", "ਸਾਰੇ ਵਿਸ਼ੇ")}
                        </Link>
                      );
                    })}
                  </nav>

                  <div className="library-results-heading">
                    {/* Announce the count as search and filters change. */}
                    <p className="guide-count" role="status" aria-busy={!isReady}>
                      {renderGuideCount()}
                    </p>
                    {/* Switch collections while keeping the same topic filter and language. */}
                    <nav
                      className="library-views"
                      aria-label={t("Guide collection", "मार्गदर्शिका संग्रह", "ਗਾਈਡ ਸੰਗ੍ਰਹਿ")}
                    >
                      <Link
                        href={awarenessPath({ group: activeGroup, lang: selected })}
                        scroll={false}
                        aria-current={!savedOnly ? "true" : undefined}
                      >
                        {t("All guides", "सभी मार्गदर्शिकाएँ", "ਸਾਰੀਆਂ ਗਾਈਡਾਂ")}
                      </Link>
                      <Link
                        href={awarenessPath({ group: activeGroup, lang: selected, saved: true })}
                        scroll={false}
                        aria-current={savedOnly ? "true" : undefined}
                      >
                        <Bookmark size={16} aria-hidden="true" />
                        {t("Saved guides", "सहेजी गई मार्गदर्शिकाएँ", "ਸੰਭਾਲੀਆਂ ਗਾਈਡਾਂ")}
                      </Link>
                    </nav>
                  </div>
                </div>

                {showFeatured && (
                  <article
                    className="library-featured"
                    data-topic={guideGroups[FEATURED_LIBRARY_SLUG]}
                    data-scroll-reveal="fade"
                  >
                    <div className="library-featured-copy">
                      <div className="library-card-top">
                        <span className="library-featured-eyebrow">
                          {t("Featured guide", "प्रमुख मार्गदर्शिका", "ਪ੍ਰਮੁੱਖ ਗਾਈਡ")}
                        </span>
                        <CategoryBadge slug={FEATURED_LIBRARY_SLUG} t={t} />
                      </div>
                      <h3>
                        <Link href={awarenessPath({ slug: FEATURED_LIBRARY_SLUG, lang: selected })}>
                          {featuredTitle}
                        </Link>
                      </h3>
                      <p>{featuredSummary}</p>
                      <p className="library-featured-warning">{featuredWarning}</p>
                      <div className="library-featured-actions">
                        <Link
                          className="btn small"
                          href={awarenessPath({ slug: FEATURED_LIBRARY_SLUG, lang: selected })}
                        >
                          {t("Read guide", "मार्गदर्शिका पढ़ें", "ਗਾਈਡ ਪੜ੍ਹੋ")}
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                        <BookmarkGuide
                          slug={FEATURED_LIBRARY_SLUG}
                          saved={savedGuides?.includes(FEATURED_LIBRARY_SLUG) ?? false}
                          t={t}
                        />
                      </div>
                    </div>

                    <Image
                      className="library-featured-image"
                      src="/awareness/messages-illustration.webp"
                      alt=""
                      width={960}
                      height={540}
                      sizes="(max-width: 760px) 100vw, 340px"
                    />
                  </article>
                )}

                {/* Distinguish an empty saved collection from filters that returned no guides. */}
                {isReady && visibleSlugs.length === 0 ? (
                  <div className="library-empty">
                    <h3>
                      {showEmptySavedMessage
                        ? t(...awarenessUiCopy.noSavedTitle)
                        : t("No matching topics.", "कोई विषय नहीं मिला।", "ਕੋਈ ਵਿਸ਼ਾ ਨਹੀਂ ਮਿਲਿਆ।")}
                    </h3>
                    <p>
                      {showEmptySavedMessage
                        ? t(...awarenessUiCopy.noSavedBody)
                        : t(...awarenessUiCopy.noMatchBody)}
                    </p>
                    <Link
                      href={awarenessPath({ lang: selected })}
                      scroll={false}
                      className="btn secondary"
                      onClick={() => setQuery("")}
                    >
                      {t("Show all guides", "सभी मार्गदर्शिकाएँ दिखाएँ", "ਸਾਰੀਆਂ ਗਾਈਡਾਂ ਦਿਖਾਓ")}
                    </Link>
                  </div>
                ) : (
                  <div
                    className={viewMode === "list" ? "resource-list" : "resource-grid"}
                    data-stagger
                  >
                    {visibleSlugs.map((slug) => {
                      const [title, summary] = guideCopy(slug, lang);
                      return (
                        <article
                          className="awareness-topic library-guide"
                          data-topic={guideGroups[slug]}
                          key={slug}
                        >
                          <div className="library-card-top">
                            <CategoryBadge slug={slug} t={t} />
                            <BookmarkGuide
                              slug={slug}
                              title={title}
                              saved={savedGuides?.includes(slug) ?? false}
                              t={t}
                            />
                          </div>
                          <h3>
                            <Link
                              className="library-guide-link"
                              href={awarenessPath({ slug, lang: selected })}
                            >
                              {title}
                            </Link>
                          </h3>
                          <p>{summary}</p>
                          <span aria-hidden="true">
                            {t("Read guide", "मार्गदर्शिका पढ़ें", "ਗਾਈਡ ਪੜ੍ਹੋ")}
                            <ArrowRight size={16} />
                          </span>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}

      <div className="awareness-cta-band">
        <div className="container">
          <OfficialReportingCard translate={t} />
          <AssistanceCallout t={t} />
        </div>
      </div>
    </main>
  );
}
