"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, BookOpen, ChevronDown, Compass, ExternalLink, FileCheck2,
  FileDown, Globe, Info, Lock, MessageSquareText, PhoneCall, Search, Shield,
  ShieldAlert, ShieldCheck, Wrench, X,
} from "lucide-react";
import { useLanguage } from "@/components/layout/LanguageProvider";
import { useSiteAccount } from "@/components/layout/SiteShell";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import {
  helpCategories, helpCopy, helpFaqEntries, helpPrivacyNotes,
  helpWorkflowSteps, matchesHelpEntry, pickHelpText,
} from "@/config/help";
import { financialFraudHelpline, nationalCybercrimePortal } from "@/config/reporting";
import "./help.css";

const categoryIcons = {
  Compass,
  MessageSquareText,
  FileCheck2,
  FileDown,
  ShieldAlert,
  Lock,
  BookOpen,
  Globe,
  Wrench,
};

function CategoryIcon({ name }) {
  const Icon = categoryIcons[name] || Compass;
  return <Icon size={17} aria-hidden="true" />;
}

function FaqItem({ entry, isOpen, onToggle, lang, categoryLabel, showCategoryLabel }) {
  const triggerId = `faq-trigger-${entry.id}`;
  const panelId = `faq-panel-${entry.id}`;

  return (
    <article className="help-faq-item" data-open={isOpen ? "true" : "false"}>
      <h3 className="help-faq-question">
        <button
          type="button"
          id={triggerId}
          className="help-faq-trigger"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => onToggle(entry.id)}
        >
          <span className="help-faq-title-group">
            {showCategoryLabel && (
              <span className="help-faq-topic-label">{categoryLabel}</span>
            )}
            <span>{pickHelpText(entry.question, lang)}</span>
          </span>
          <span className="help-faq-icon" aria-hidden="true">
            <ChevronDown size={18} />
          </span>
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        aria-hidden={!isOpen}
        className="help-faq-panel"
      >
        <div className="help-faq-panel-inner">
          <div className="help-faq-answer">
            <p>{pickHelpText(entry.answer, lang)}</p>
            {entry.link && (
              <Link
                href={entry.link.href}
                className="help-faq-link"
                tabIndex={isOpen ? undefined : -1}
              >
                <span>{pickHelpText(entry.link.label, lang)}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function HelpCentre() {
  const { lang } = useLanguage();
  const isAdmin = useSiteAccount()?.role === "ADMIN";
  const pageRef = useScrollReveal("help");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [openIds, setOpenIds] = useState(["what-is-cybersahay"]);

  const trimmedQuery = searchQuery.trim();

  const queryMatches = useMemo(
    () => helpFaqEntries.filter((entry) => matchesHelpEntry(entry, trimmedQuery, lang)),
    [trimmedQuery, lang],
  );

  const visibleEntries = useMemo(() => {
    if (activeCategory === "all") {
      return queryMatches;
    }
    return queryMatches.filter((entry) => entry.categoryId === activeCategory);
  }, [queryMatches, activeCategory]);

  // Count search matches across all categories so each filter shows its available results.
  const categoryCounts = useMemo(() => {
    const counts = { all: queryMatches.length };
    for (const category of helpCategories) {
      counts[category.id] = 0;
    }
    for (const entry of queryMatches) {
      counts[entry.categoryId] = (counts[entry.categoryId] || 0) + 1;
    }
    return counts;
  }, [queryMatches]);

  const activeCategoryObj = helpCategories.find((item) => item.id === activeCategory);
  const currentHeading = activeCategoryObj
    ? pickHelpText(activeCategoryObj.label, lang)
    : pickHelpText(helpCopy.faqHeading, lang);

  const visibleIds = visibleEntries.map((entry) => entry.id);
  const allVisibleOpen =
    visibleIds.length > 0 && visibleIds.every((id) => openIds.includes(id));

  function toggleEntry(id) {
    setOpenIds((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  }

  // Apply the bulk toggle to visible entries and preserve the state of hidden entries.
  function handleExpandCollapseAll() {
    if (allVisibleOpen) {
      setOpenIds((previous) => previous.filter((id) => !visibleIds.includes(id)));
      return;
    }
    setOpenIds((previous) => [...new Set([...previous, ...visibleIds])]);
  }

  function handleResetFilters() {
    setSearchQuery("");
    setActiveCategory("all");
  }

  const categoryLabelsById = Object.fromEntries(
    helpCategories.map((item) => [item.id, pickHelpText(item.label, lang)]),
  );

  return (
    <main ref={pageRef} className="help-page" lang={lang}>
      {/* Compact animated purple mesh hero with search */}
      <section className="help-hero-band">
        <div className="container help-hero-inner">
          <div className="help-hero-copy">
            <p className="help-hero-eyebrow">
              <Shield size={16} aria-hidden="true" />
              <span>{pickHelpText(helpCopy.heroEyebrow, lang)}</span>
            </p>
            <h1>{pickHelpText(helpCopy.heroTitle, lang)}</h1>
            <p className="help-hero-lead">
              {pickHelpText(helpCopy.heroDescription, lang)}
            </p>

            <div className="help-hero-search">
              <label className="sr-only" htmlFor="help-search-input">
                {pickHelpText(helpCopy.searchLabel, lang)}
              </label>
              <div className="help-search-field">
                <Search className="help-search-icon" size={18} aria-hidden="true" />
                <input
                  id="help-search-input"
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={pickHelpText(helpCopy.searchPlaceholder, lang)}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="help-search-clear"
                    onClick={() => setSearchQuery("")}
                    aria-label={pickHelpText(helpCopy.searchClear, lang)}
                  >
                    <X size={18} aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="help-search-hint">
                {trimmedQuery
                  ? pickHelpText(helpCopy.resultsCount(visibleEntries.length, trimmedQuery), lang)
                  : pickHelpText(helpCopy.searchHint, lang)}
              </p>
            </div>
          </div>

          <div className="help-hero-crest" aria-hidden="true">
            <ShieldCheck size={58} strokeWidth={1.65} />
          </div>
        </div>
      </section>

      {/* Prominent Urgent Official Reporting Banner (#official-reporting) */}
      <section className="help-official-band" aria-labelledby="official-reporting-heading">
        <div className="container">
          <div id="official-reporting" tabIndex={-1} className="help-official-card">
            <div>
              <div className="help-official-head">
                <span className="help-official-icon" aria-hidden="true">
                  <PhoneCall size={18} />
                </span>
                <h2 id="official-reporting-heading">
                  {pickHelpText(helpCopy.officialTitle, lang)}
                </h2>
                <span className="help-official-tag">
                  {pickHelpText(helpCopy.officialBadge, lang)}
                </span>
              </div>
              <p className="help-official-lead">
                {pickHelpText(helpCopy.officialLead, lang)}
              </p>
              <p className="help-official-note">
                {pickHelpText(helpCopy.officialNote, lang)}
              </p>
            </div>

            <div className="help-official-actions">
              <a className="help-official-call" href={`tel:${financialFraudHelpline}`}>
                <PhoneCall size={16} aria-hidden="true" />
                <span>
                  {pickHelpText(helpCopy.officialCall, lang)} {financialFraudHelpline}
                </span>
              </a>
              <a className="help-official-portal" href={nationalCybercrimePortal}>
                <span>{pickHelpText(helpCopy.officialPortal, lang)}</span>
                <ExternalLink size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Two-Column Categorized FAQ Workspace */}
      <section id="help-faq" className="help-faq-band" aria-labelledby="help-faq-heading">
        <div className="container help-workspace">
          <aside className="help-sidebar" aria-label={pickHelpText(helpCopy.categoriesLabel, lang)}>
            <p className="help-sidebar-heading">
              {pickHelpText(helpCopy.categoriesHeading, lang)}
            </p>
            <div className="help-category-list">
              <button
                type="button"
                className="help-category-btn"
                aria-pressed={activeCategory === "all"}
                onClick={() => setActiveCategory("all")}
              >
                <span className="help-category-btn-label">
                  <Compass size={17} aria-hidden="true" />
                  <span>{pickHelpText(helpCopy.allTopics, lang)}</span>
                </span>
                <span className="help-category-count">{categoryCounts.all}</span>
              </button>
              {helpCategories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className="help-category-btn"
                  aria-pressed={activeCategory === category.id}
                  onClick={() => setActiveCategory(category.id)}
                >
                  <span className="help-category-btn-label">
                    <CategoryIcon name={category.icon} />
                    <span>{pickHelpText(category.label, lang)}</span>
                  </span>
                  <span className="help-category-count">{categoryCounts[category.id] || 0}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="help-mobile-filter">
            <label htmlFor="help-category-select">
              {pickHelpText(helpCopy.categoriesHeading, lang)}
            </label>
            <select
              id="help-category-select"
              value={activeCategory}
              onChange={(event) => setActiveCategory(event.target.value)}
            >
              <option value="all">
                {pickHelpText(helpCopy.allTopics, lang)} ({categoryCounts.all})
              </option>
              {helpCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {pickHelpText(category.label, lang)} ({categoryCounts[category.id] || 0})
                </option>
              ))}
            </select>
          </div>

          <div className="help-faq-column">
            <div className="help-faq-toolbar">
              <div>
                <h2 id="help-faq-heading">{currentHeading}</h2>
                <p className="help-faq-meta" role="status">
                  {pickHelpText(helpCopy.resultsCount(visibleEntries.length, trimmedQuery), lang)}
                </p>
              </div>
              {visibleEntries.length > 0 && (
                <div className="help-toolbar-actions">
                  {trimmedQuery || activeCategory !== "all" ? (
                    <button
                      type="button"
                      className="help-text-action"
                      onClick={handleResetFilters}
                    >
                      {pickHelpText(helpCopy.resetFilters, lang)}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="help-text-action"
                    onClick={handleExpandCollapseAll}
                  >
                    {allVisibleOpen
                      ? pickHelpText(helpCopy.collapseAll, lang)
                      : pickHelpText(helpCopy.expandAll, lang)}
                  </button>
                </div>
              )}
            </div>

            {visibleEntries.length > 0 ? (
              <div className="help-faq-list">
                {visibleEntries.map((entry) => (
                  <FaqItem
                    key={entry.id}
                    entry={entry}
                    isOpen={openIds.includes(entry.id)}
                    onToggle={toggleEntry}
                    lang={lang}
                    categoryLabel={categoryLabelsById[entry.categoryId]}
                    showCategoryLabel={activeCategory === "all" || Boolean(trimmedQuery)}
                  />
                ))}
              </div>
            ) : (
              <div className="help-empty-state">
                <h3>{pickHelpText(helpCopy.emptyTitle, lang)}</h3>
                <p>{pickHelpText(helpCopy.emptyBody, lang)}</p>
                <div className="help-empty-actions">
                  <button
                    type="button"
                    className="btn"
                    onClick={handleResetFilters}
                  >
                    {pickHelpText(helpCopy.resetFilters, lang)}
                  </button>
                  {activeCategory !== "all" && queryMatches.length > 0 && (
                    <button
                      type="button"
                      className="btn secondary"
                      onClick={() => setActiveCategory("all")}
                    >
                      {pickHelpText(helpCopy.allTopics, lang)} ({queryMatches.length})
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Open Horizontal 4-Step Workflow Guide */}
      <section className="help-workflow-band" aria-labelledby="help-workflow-heading">
        <div className="container">
          <header className="help-section-header" data-scroll-reveal="">
            <p className="help-eyebrow">{pickHelpText(helpCopy.workflowEyebrow, lang)}</p>
            <h2 id="help-workflow-heading">{pickHelpText(helpCopy.workflowTitle, lang)}</h2>
            <p>{pickHelpText(helpCopy.workflowSubtitle, lang)}</p>
          </header>

          <ol className="help-steps" data-stagger="">
            {helpWorkflowSteps.map((step, index) => (
              <li key={step.number} className="help-step" data-stagger-item="">
                <div className="help-step-head">
                  <span className="help-step-number" aria-hidden="true">
                    {step.number}
                  </span>
                  {index < helpWorkflowSteps.length - 1 && (
                    <span className="help-step-connector" aria-hidden="true" />
                  )}
                </div>
                <h3>{pickHelpText(step.title, lang)}</h3>
                <p>{pickHelpText(step.description, lang)}</p>
              </li>
            ))}
          </ol>

          <p className="help-workflow-note" data-scroll-reveal="">
            <Info size={18} aria-hidden="true" />
            <span>{pickHelpText(helpCopy.workflowNote, lang)}</span>
          </p>
        </div>
      </section>

      {/* Privacy & Safe Information Reminder */}
      <section className="help-privacy-band" aria-labelledby="help-privacy-heading">
        <div className="container">
          <header className="help-section-header">
            <p className="help-eyebrow">{pickHelpText(helpCopy.privacyEyebrow, lang)}</p>
            <h2 id="help-privacy-heading">{pickHelpText(helpCopy.privacyTitle, lang)}</h2>
            <p>{pickHelpText(helpCopy.privacyIntro, lang)}</p>
          </header>

          <div className="help-privacy-grid">
            <div className="help-privacy-panel help-privacy-panel-caution">
              <h3>
                <ShieldAlert size={19} aria-hidden="true" />
                <span>{pickHelpText(helpCopy.privacyNeverTitle, lang)}</span>
              </h3>
              <ul className="help-privacy-list">
                {helpPrivacyNotes.neverShare.map((item) => (
                  <li key={item.en}>{pickHelpText(item, lang)}</li>
                ))}
              </ul>
            </div>

            <div className="help-privacy-panel">
              <h3>
                <Lock size={19} aria-hidden="true" />
                <span>{pickHelpText(helpCopy.privacySafeTitle, lang)}</span>
              </h3>
              <ul className="help-privacy-list">
                {helpPrivacyNotes.dataPractices.map((item) => (
                  <li key={item.en}>{pickHelpText(item, lang)}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="help-privacy-footer">
            <Link href="/privacy">
              <span>{pickHelpText(helpCopy.privacyLink, lang)}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      {/* Final Purple CTA Banner */}
      <section className="help-cta-band" aria-labelledby="help-cta-heading">
        <div className="container">
          <div className="help-cta-card">
            <div className="help-cta-copy">
              <h2 id="help-cta-heading">{pickHelpText(helpCopy.ctaTitle, lang)}</h2>
              <p>{pickHelpText(helpCopy.ctaBody, lang)}</p>
            </div>
            <div className="help-cta-actions">
              {!isAdmin && (
                <Link href="/assistant" className="btn help-cta-primary">
                  <span>{pickHelpText(helpCopy.ctaPrimary, lang)}</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
              )}
              <Link href="/awareness" className="btn help-cta-secondary">
                <span>{pickHelpText(helpCopy.ctaSecondary, lang)}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
