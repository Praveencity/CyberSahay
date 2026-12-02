"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLanguage } from "../layout/LanguageProvider";
import { useParallax, useScrollReveal } from "@/hooks/useScrollReveal";
import { toggleSavedGuide, useSavedGuides } from "@/hooks/useSavedGuides";
import {
  LibraryBig,
  PhoneCall,
  ArrowRight,
  BookOpen,
  UsersRound,
  Search,
  Bookmark,
  Clock,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import CommunityFeed from "../feed/CommunityFeed";
import GuideToolkit, { toolkitWordCount } from "./GuideToolkit";
import { SafetyDiagram } from "./SafetyVisual";
import { awarenessLanguages, awarenessPath, awarenessText, guideCopy } from "@/config/awareness/languages";
import { guideSources } from "@/config/awareness/sources";
import { guideGroups, guides } from "@/config/awareness";
import { groups } from "@/config/awareness/groups";
import { starters } from "@/config/starters";
import { financialFraudHelpline, nationalCybercrimePortal } from "@/config/reporting";

const guideCovers = {
  messages: "/awareness/messages-illustration.webp",
  accounts: "/awareness/accounts-illustration.webp",
};
const featuredTopics = Object.keys(guideSources);
const orderedTopics = [...featuredTopics, ...Object.keys(guides).filter((slug) => !Object.hasOwn(guideSources, slug))];
const featuredLibrarySlug = "digital-arrest";

function useAwarenessLanguage(requestedLanguage) {
  const { lang: portalLanguage } = useLanguage();
  // A supported language in the URL overrides the portal preference.
  const isSupported = typeof requestedLanguage === "string" && Object.hasOwn(awarenessLanguages, requestedLanguage);
  const selected = isSupported ? requestedLanguage : undefined;
  const lang = selected || portalLanguage;
  return { lang, selected, t: (...copy) => awarenessText(lang, ...copy) };
}

function AwarenessLanguageSelect({ slug, group, lang, saved, t }) {
  const router = useRouter();
  return (
    <label className="awareness-languages">
      <strong>{t("Guide language", "मार्गदर्शिका की भाषा", "ਗਾਈਡ ਦੀ ਭਾਸ਼ਾ")}</strong>
      <select value={lang} onChange={(event) => {
        router.push(awarenessPath({ slug, group, lang: event.target.value, saved }), { scroll: false });
      }}>
        {Object.entries(awarenessLanguages).map(([id, name]) => (
          <option value={id} lang={id} key={id}>{name}</option>
        ))}
      </select>
    </label>
  );
}

function Category({ slug, t }) {
  const group = guideGroups[slug];
  const [Icon, ...name] = groups[group];
  return (
    <small className={`topic-kind ${group}`}>
      <Icon size={18} aria-hidden="true" />
      {t(...name)}
    </small>
  );
}

function BookmarkGuide({ slug, title, saved, t }) {
  const label = t("Save guide", "मार्गदर्शिका सहेजें", "ਗਾਈਡ ਸੰਭਾਲੋ");
  return (
    <button type="button" className="guide-save" aria-pressed={saved} onClick={() => toggleSavedGuide(slug)}
      aria-label={title ? label + " · " + title : undefined} title={label}>
      <Bookmark size={18} aria-hidden="true" />
      {!title && label}
    </button>
  );
}

function AssistanceCallout({ t, starter, article = false }) {
  const href = starter ? "/assistant?suggest=" + starter.id : "/assistant";
  return (
    <section className={article ? "guide-cta" : "library-cta"}>
      <div>
        <h2>{article
          ? t("Experienced a similar incident?", "क्या आपके साथ ऐसी घटना हुई है?", "ਕੀ ਤੁਹਾਡੇ ਨਾਲ ਅਜਿਹੀ ਘਟਨਾ ਵਾਪਰੀ ਹੈ?", "এমন ঘটনার শিকার হয়েছেন?", "இதேபோன்ற சம்பவம் நடந்ததா?")
          : t("Need help preparing a cybercrime complaint?", "साइबर अपराध की शिकायत तैयार करने में मदद चाहिए?", "ਸਾਈਬਰ ਅਪਰਾਧ ਦੀ ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨ ਲਈ ਮਦਦ ਚਾਹੀਦੀ ਹੈ?", "সাইবার অপরাধের অভিযোগ তৈরি করতে সাহায্য চান?", "இணையக் குற்றப் புகார் தயாரிக்க உதவி வேண்டுமா?")}</h2>
        <p>{t(
          "Describe what happened in your preferred language. CyberSahay helps you organize the details into a complaint draft you can review and file yourself.",
          "अपनी पसंद की भाषा में घटना बताएँ। CyberSahay विवरण को मसौदे में व्यवस्थित करने में मदद करता है। शिकायत की समीक्षा करके आप उसे खुद दर्ज कर सकते हैं।",
          "ਆਪਣੀ ਪਸੰਦ ਦੀ ਭਾਸ਼ਾ ਵਿੱਚ ਘਟਨਾ ਦੱਸੋ। CyberSahay ਵੇਰਵਿਆਂ ਤੋਂ ਖਰੜਾ ਬਣਾਉਣ ਵਿੱਚ ਮਦਦ ਕਰਦਾ ਹੈ। ਖਰੜਾ ਚੈੱਕ ਕਰਕੇ ਤੁਸੀਂ ਖ਼ੁਦ ਸ਼ਿਕਾਇਤ ਦਰਜ ਕਰ ਸਕਦੇ ਹੋ।",
          "পছন্দের ভাষায় ঘটনাটি বলুন। CyberSahay তথ্য সাজিয়ে খসড়া করতে সাহায্য করে। খসড়াটি দেখে আপনি নিজেই অভিযোগ জমা দিতে পারবেন।",
          "உங்களுக்கு விருப்பமான மொழியில் என்ன நடந்தது என்று கூறுங்கள். CyberSahay விவரங்களைப் புகார் வரைபாகத் தொகுக்க உதவும். அதைச் சரிபார்த்து நீங்களே சமர்ப்பிக்கலாம்.",
        )}</p>
      </div>
      <Link className="btn" href={href}>
        {article
          ? t("Get complaint assistance", "शिकायत तैयार करने में मदद पाएँ", "ਸ਼ਿਕਾਇਤ ਤਿਆਰ ਕਰਨ ਲਈ ਮਦਦ ਲਵੋ", "অভিযোগ তৈরিতে সহায়তা নিন", "புகார் தயாரிக்க உதவி பெறுங்கள்")
          : t("Start a complaint", "शिकायत शुरू करें", "ਸ਼ਿਕਾਇਤ ਸ਼ੁਰੂ ਕਰੋ", "অভিযোগ তৈরি শুরু করুন", "புகார் தயாரிக்கத் தொடங்குங்கள்")}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}

function normalizeSearch(text) {
  return text.normalize("NFKC").toLowerCase();
}

export function Awareness({ selectedGroup, requestedLanguage, savedOnly, showFeed }) {
  const { lang, selected, t } = useAwarenessLanguage(requestedLanguage);
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const savedGuides = useSavedGuides();
  const ready = !savedOnly || savedGuides !== null;
  const search = useRef(null);
  const awarenessRef = useScrollReveal("awareness-library");
  useParallax(awarenessRef, "awareness-library");
  const group = Object.hasOwn(groups, selectedGroup) ? selectedGroup : "all";
  const terms = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
  const visible = orderedTopics.filter((slug) => {
    if (savedOnly && !savedGuides?.includes(slug)) return false;
    const category = guideGroups[slug];
    if (group !== "all" && group !== category) return false;
    if (!terms.length) return true;
    const categoryLabel = groups[category].slice(1);
    // Include the localized article text and the English catalog's technical terms.
    const text = normalizeSearch([...guideCopy(slug, lang), ...guideCopy(slug, "en"), t(...categoryLabel), categoryLabel[0]].join(" "));
    return terms.every((term) => text.includes(term));
  });

  const showFeatured = !showFeed && !savedOnly && !terms.length && group === "all" && Object.hasOwn(guides, featuredLibrarySlug);
  const [featuredTitle, featuredSummary, featuredWarning] = showFeatured ? guideCopy(featuredLibrarySlug, lang) : [];

  function clearSearch() {
    setQuery("");
    search.current?.focus();
  }

  return (
    <main className="awareness-page awareness-library" lang={lang} ref={awarenessRef}>
      <div className="awareness-hero-band">
        <div className="container">
          <header className="library-hero">
            <div>
              <p className="library-eyebrow">{t("Cyber awareness", "साइबर जागरूकता", "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ")}</p>
              <h1 className="reveal-mask">
                <span>{t("Recognize scams. Know what to do.", "ठगी पहचानें। जानें क्या करें।", "ਠੱਗੀ ਪਛਾਣੋ। ਜਾਣੋ ਕੀ ਕਰਨਾ ਹੈ।", "প্রতারণা চিনুন। কী করবেন জানুন।", "மோசடிகளை அறியுங்கள். என்ன செய்ய வேண்டும் என்று தெரிந்துகொள்ளுங்கள்.")}</span>
              </h1>
              <p>{t(
                "Spot the warning signs, protect your accounts and keep the evidence you may need.",
                "खतरे के संकेत पहचानें, अपने खाते सुरक्षित रखें और ज़रूरी सबूत संभालें।",
                "ਖ਼ਤਰੇ ਦੇ ਸੰਕੇਤ ਪਛਾਣੋ, ਆਪਣੇ ਖਾਤੇ ਸੁਰੱਖਿਅਤ ਰੱਖੋ ਅਤੇ ਲੋੜੀਂਦੇ ਸਬੂਤ ਸੰਭਾਲੋ।",
                "সতর্কতার লক্ষণ চিনুন, অ্যাকাউন্ট সুরক্ষিত রাখুন এবং প্রয়োজনীয় প্রমাণ সংরক্ষণ করুন।",
                "எச்சரிக்கை அறிகுறிகளைக் கண்டறியுங்கள், உங்கள் கணக்குகளைப் பாதுகாத்து தேவையான ஆதாரங்களைச் சேமியுங்கள்.",
              )}</p>
              {!showFeed && (
                <div className="awareness-search" role="search">
                  <label htmlFor="guide-search">{t("Find a safety topic", "सुरक्षा विषय खोजें", "ਸੁਰੱਖਿਆ ਵਿਸ਼ਾ ਲੱਭੋ")}</label>
                  <div className="guide-search-field">
                    <Search size={18} aria-hidden="true" />
                    <input id="guide-search" ref={search} type="search" value={query} aria-controls="guide-results"
                      placeholder={t("Try UPI or phishing", "यूपीआई या फ़िशिंग खोजें", "ਯੂਪੀਆਈ ਜਾਂ ਫਿਸ਼ਿੰਗ ਲੱਭੋ", "ইউপিআই বা ফিশিং খুঁজুন", "UPI அல்லது ஃபிஷிங் எனத் தேடுங்கள்")}
                      onChange={(event) => setQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape" && query && !event.nativeEvent.isComposing) {
                          event.preventDefault();
                          clearSearch();
                        }
                      }} />
                    {query && <button type="button" onClick={clearSearch} aria-label={t("Clear search", "खोज साफ़ करें", "ਖੋਜ ਸਾਫ਼ ਕਰੋ")}><X size={18} aria-hidden="true" /></button>}
                  </div>
                </div>
              )}
            </div>
            <Image className="awareness-cover" data-scroll-reveal="clip-y" data-parallax="7" src="/awareness/library-illustration.webp" alt=""
              width={960} height={720} sizes="(max-width: 600px) 95px, 320px" fetchPriority="high" />
          </header>
        </div>
      </div>

      <div className="awareness-tabs-band">
        <div className="container">
          <nav className="awareness-sections" aria-label={t("Cyber awareness", "साइबर जागरूकता", "ਸਾਈਬਰ ਜਾਗਰੂਕਤਾ")}>
            <Link href={awarenessPath({ group, lang: selected, saved: savedOnly })} aria-current={!showFeed ? "page" : undefined} scroll={false}>
              <BookOpen size={17} aria-hidden="true" />{t("Safety guides", "सुरक्षा मार्गदर्शिकाएँ", "ਸੁਰੱਖਿਆ ਗਾਈਡਾਂ", "সুরক্ষা গাইড", "பாதுகாப்பு வழிகாட்டிகள்")}
            </Link>
            <Link href={"/awareness?view=feed" + (selected ? "&lang=" + selected : "")} aria-current={showFeed ? "page" : undefined} scroll={false}>
              <UsersRound size={17} aria-hidden="true" />{t("Community feed", "सामुदायिक फ़ीड", "ਭਾਈਚਾਰਕ ਫੀਡ", "কমিউনিটি ফিড", "சமூகப் பதிவுகள்")}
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
                <h2 id="scam-steps">{t("If you think it’s a scam", "अगर आपको ठगी का शक है", "ਜੇ ਤੁਹਾਨੂੰ ਠੱਗੀ ਦਾ ਸ਼ੱਕ ਹੈ", "প্রতারণা মনে হলে", "மோசடியாகத் தோன்றினால்")}</h2>
                <SafetyDiagram t={t} />
              </section>
            </div>
          </div>

          <div className="awareness-library-band">
            <div className="container">
              <section className="library-results" aria-labelledby="guide-results-title" id="guide-results">
                <div className="library-toolbar">
                  <div className="library-toolbar-heading">
                    <h2 id="guide-results-title" className="reveal-mask" data-scroll-reveal="mask">
                      <span>{t("Safety guides", "सुरक्षा मार्गदर्शिकाएँ", "ਸੁਰੱਖਿਆ ਗਾਈਡਾਂ", "সুরক্ষা গাইড", "பாதுகாப்பு வழிகாட்டிகள்")}</span>
                    </h2>
                    <div className="library-toolbar-controls">
                      <AwarenessLanguageSelect group={group} lang={lang} saved={savedOnly} t={t} />
                      <div className="library-layout-toggle" role="group" aria-label={t("Guide collection", "मार्गदर्शिका संग्रह", "ਗਾਈਡ ਸੰਗ੍ਰਹਿ")}>
                        <button type="button" aria-pressed={viewMode === "grid"} aria-label={t("Grid view", "ग्रिड दृश्य", "ਗਰਿੱਡ ਦ੍ਰਿਸ਼")}
                          title={t("Grid view", "ग्रिड दृश्य", "ਗਰਿੱਡ ਦ੍ਰਿਸ਼")} onClick={() => setViewMode("grid")}>
                          <LayoutGrid size={16} aria-hidden="true" />
                        </button>
                        <button type="button" aria-pressed={viewMode === "list"} aria-label={t("List view", "सूची दृश्य", "ਸੂਚੀ ਦ੍ਰਿਸ਼")}
                          title={t("List view", "सूची दृश्य", "ਸੂਚੀ ਦ੍ਰਿਸ਼")} onClick={() => setViewMode("list")}>
                          <List size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <nav className="library-filters" aria-label={t("Guide topics", "मार्गदर्शिका के विषय", "ਗਾਈਡ ਦੇ ਵਿਸ਼ੇ", "গাইডের বিষয়", "வழிகாட்டித் தலைப்புகள்")}>
                    {["all", ...Object.keys(groups)].map((id) => {
                      const [Icon, ...name] = groups[id] || [];
                      return (
                        <Link key={id} data-topic={id} href={awarenessPath({ group: id, lang: selected, saved: savedOnly })}
                          scroll={false} aria-current={group === id ? "true" : undefined}>
                          {Icon && <Icon size={16} aria-hidden="true" />}
                          {Icon ? t(...name) : t("All topics", "सभी विषय", "ਸਾਰੇ ਵਿਸ਼ੇ")}
                        </Link>
                      );
                    })}
                  </nav>
                  <div className="library-results-heading">
                    <p className="guide-count" role="status" aria-busy={!ready}>
                      {ready && (lang === "en"
                        ? visible.length + (visible.length === 1 ? " guide" : " guides")
                        : new Intl.NumberFormat(lang).format(visible.length) + " " + t("Guides", "मार्गदर्शिकाएँ", "ਗਾਈਡਾਂ"))}
                    </p>
                    <nav className="library-views" aria-label={t("Guide collection", "मार्गदर्शिका संग्रह", "ਗਾਈਡ ਸੰਗ੍ਰਹਿ")}>
                      <Link href={awarenessPath({ group, lang: selected })} scroll={false} aria-current={!savedOnly ? "true" : undefined}>
                        {t("All guides", "सभी मार्गदर्शिकाएँ", "ਸਾਰੀਆਂ ਗਾਈਡਾਂ")}
                      </Link>
                      <Link href={awarenessPath({ group, lang: selected, saved: true })} scroll={false} aria-current={savedOnly ? "true" : undefined}>
                        <Bookmark size={16} aria-hidden="true" />{t("Saved guides", "सहेजी गई मार्गदर्शिकाएँ", "ਸੰਭਾਲੀਆਂ ਗਾਈਡਾਂ")}
                      </Link>
                    </nav>
                  </div>
                </div>

                {showFeatured && (
                  <article className="library-featured" data-topic={guideGroups[featuredLibrarySlug]} data-scroll-reveal="fade">
                    <div className="library-featured-copy">
                      <div className="library-card-top">
                        <span className="library-featured-eyebrow">{t("Featured guide", "प्रमुख मार्गदर्शिका", "ਪ੍ਰਮੁੱਖ ਗਾਈਡ")}</span>
                        <Category slug={featuredLibrarySlug} t={t} />
                      </div>
                      <h3>
                        <Link href={awarenessPath({ slug: featuredLibrarySlug, lang: selected })}>{featuredTitle}</Link>
                      </h3>
                      <p>{featuredSummary}</p>
                      <p className="library-featured-warning">{featuredWarning}</p>
                      <div className="library-featured-actions">
                        <Link className="btn small" href={awarenessPath({ slug: featuredLibrarySlug, lang: selected })}>
                          {t("Read guide", "मार्गदर्शिका पढ़ें", "ਗਾਈਡ ਪੜ੍ਹੋ")}<ArrowRight size={15} aria-hidden="true" />
                        </Link>
                        <BookmarkGuide slug={featuredLibrarySlug} saved={savedGuides?.includes(featuredLibrarySlug) ?? false} t={t} />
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

                {ready && !visible.length ? (
                  <div className="library-empty">
                    <h3>{savedOnly && !savedGuides.length
                      ? t("No saved guides yet", "अभी कोई मार्गदर्शिका सहेजी नहीं गई", "ਹਾਲੇ ਕੋਈ ਗਾਈਡ ਸੰਭਾਲੀ ਨਹੀਂ", "এখনও কোনো গাইড সেভ করা হয়নি", "இதுவரை எந்த வழிகாட்டியும் சேமிக்கப்படவில்லை")
                      : t("No matching topics.", "कोई विषय नहीं मिला।", "ਕੋਈ ਵਿਸ਼ਾ ਨਹੀਂ ਮਿਲਿਆ।")}</h3>
                    <p>{savedOnly && !savedGuides.length
                      ? t("Use a guide’s bookmark button to save it for later.", "बाद में पढ़ने के लिए मार्गदर्शिका का बुकमार्क बटन दबाएँ।", "ਬਾਅਦ ਵਿੱਚ ਪੜ੍ਹਨ ਲਈ ਗਾਈਡ ਦਾ ਬੁੱਕਮਾਰਕ ਬਟਨ ਦਬਾਓ।", "পরে পড়তে গাইডের বুকমার্ক বোতাম ব্যবহার করুন।", "பிறகு படிக்க வழிகாட்டியின் புக்மார்க் பொத்தானைப் பயன்படுத்துங்கள்.")
                      : t("Try another search term or show all topics.", "दूसरा शब्द खोजें या सभी विषय देखें।", "ਕੋਈ ਹੋਰ ਸ਼ਬਦ ਲੱਭੋ ਜਾਂ ਸਾਰੇ ਵਿਸ਼ੇ ਵੇਖੋ।", "অন্য শব্দে খুঁজুন বা সব বিষয় দেখুন।", "வேறு சொல்லைத் தேடுங்கள் அல்லது எல்லாத் தலைப்புகளையும் பாருங்கள்.")}</p>
                    <Link href={awarenessPath({ lang: selected })} scroll={false} className="btn secondary" onClick={() => setQuery("")}>
                      {t("Show all guides", "सभी मार्गदर्शिकाएँ दिखाएँ", "ਸਾਰੀਆਂ ਗਾਈਡਾਂ ਦਿਖਾਓ")}
                    </Link>
                  </div>
                ) : (
                  <div className={viewMode === "list" ? "resource-list" : "resource-grid"} data-stagger>
                    {visible.map((slug) => {
                      const [title, summary] = guideCopy(slug, lang);
                      return (
                        <article className="awareness-topic library-guide" data-topic={guideGroups[slug]} key={slug}>
                          <div className="library-card-top">
                            <Category slug={slug} t={t} />
                            <BookmarkGuide slug={slug} title={title} saved={savedGuides?.includes(slug) ?? false} t={t} />
                          </div>
                          <h3><Link className="library-guide-link" href={awarenessPath({ slug, lang: selected })}>{title}</Link></h3>
                          <p>{summary}</p>
                          <span aria-hidden="true">{t("Read guide", "मार्गदर्शिका पढ़ें", "ਗਾਈਡ ਪੜ੍ਹੋ")}<ArrowRight size={16} /></span>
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
          <Official translate={t} />
          <AssistanceCallout t={t} />
        </div>
      </div>
    </main>
  );
}

export function AwarenessGuide({ slug, notes, requestedLanguage }) {
  const { t, lang, selected } = useAwarenessLanguage(requestedLanguage);
  // Article copy comes from configuration. Optional editor notes arrive as props.
  const [title, summary, warning, next] = guideCopy(slug, lang);
  const guideRef = useScrollReveal(slug);
  const progressBar = useRef(null);
  const group = guideGroups[slug];
  const source = guideSources[slug];
  const cover = source && guideCovers[group];
  const savedGuides = useSavedGuides();
  const saved = savedGuides?.includes(slug) ?? false;
  const [activeSection, setActiveSection] = useState("warning-signs");

  const articleWords = [title, summary, warning, next, notes[lang]].filter(Boolean)
    .join(" ").trim().split(/\s+/u).filter(Boolean).length + toolkitWordCount(group, t);
  const readMinutes = Math.max(1, Math.round(articleWords / 150));

  const tocSections = [
    ["warning-signs", t("Warning signs", "चेतावनी के संकेत", "ਚੇਤਾਵਨੀ ਦੇ ਸੰਕੇਤ")],
    ["safety-check", t("A safer response", "सुरक्षित प्रतिक्रिया", "ਸੁਰੱਖਿਅਤ ਜਵਾਬ")],
    ["action-checklist", t("Action checklist", "कार्य सूची", "ਕਾਰਵਾਈ ਸੂਚੀ")],
    ["next-steps", t("What you can do", "आप क्या कर सकते हैं", "ਤੁਸੀਂ ਕੀ ਕਰ ਸਕਦੇ ਹੋ")],
    ...(notes[lang] ? [["editor-note", t("Editor’s note", "संपादक का नोट", "ਸੰਪਾਦਕ ਦਾ ਨੋਟ")]] : []),
    ["official-reporting", t("Official reporting", "आधिकारिक रिपोर्टिंग", "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ", "সরকারি অভিযোগ", "அதிகாரப்பூர்வப் புகார்")],
  ];
  const tocKey = tocSections.map(([id]) => id).join(",");

  useEffect(() => {
    const bar = progressBar.current;
    if (!bar) return;
    function updateProgress() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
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
    if (!root || !("IntersectionObserver" in window)) return;
    const ids = tocKey.split(",").filter(Boolean);
    const targets = ids.map((id) => root.querySelector("#" + id)).filter(Boolean);
    if (!targets.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length) {
          visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-90px 0px -60% 0px", threshold: 0.05 },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [guideRef, slug, tocKey]);

  return (
    <main className="awareness-page awareness-guide" lang={lang} ref={guideRef}>
      <div className="reading-progress" aria-hidden="true">
        <span className="reading-progress-bar" ref={progressBar} />
      </div>
      <div className="guide-hero-band" data-topic={group}>
        <div className="container">
          <div className="guide-actions">
            <Link className="guide-back" href={awarenessPath({ lang: selected })}>
              <LibraryBig size={17} aria-hidden="true" />{t("All safety topics", "सभी सुरक्षा विषय", "ਸਾਰੇ ਸੁਰੱਖਿਆ ਵਿਸ਼ੇ")}
            </Link>
            <div className="guide-action-links">
              <a href="#official-reporting">{t("Official reporting", "आधिकारिक रिपोर्टिंग", "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ", "সরকারি অভিযোগ", "அதிகாரப்பூர்வப் புகார்")}</a>
              <BookmarkGuide slug={slug} saved={saved} t={t} />
            </div>
          </div>
          <header className={cover ? "guide-heading guide-heading-illustrated" : "guide-heading"} data-topic={group}>
            <div>
              <div className="guide-meta-row">
                <Category slug={slug} t={t} />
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
            <AssistanceCallout article t={t} starter={starters.find(({ topic }) => topic === group)} />
            <GuideToolkit key={slug} group={group} t={t} />
            <section className="card guide-prose-card" id="next-steps">
              <h2>{t("What you can do", "आप क्या कर सकते हैं", "ਤੁਸੀਂ ਕੀ ਕਰ ਸਕਦੇ ਹੋ")}</h2>
              <p>{next || summary}</p>
            </section>
            {notes[lang] && (
              <section className="card editor-note guide-prose-card" id="editor-note">
                <h2>{t("Editor’s note", "संपादक का नोट", "ਸੰਪਾਦਕ ਦਾ ਨੋਟ")}</h2>
                <p>{notes[lang]}</p>
              </section>
            )}
          </article>
          <aside className="guide-sidebar">
            <nav className="card guide-contents" aria-label={t("In this guide", "इस मार्गदर्शिका में", "ਇਸ ਗਾਈਡ ਵਿੱਚ")}>
              <strong>{t("In this guide", "इस मार्गदर्शिका में", "ਇਸ ਗਾਈਡ ਵਿੱਚ")}</strong>
              {tocSections.map(([id, sectionTitle]) => (
                <a
                  key={id}
                  href={`#${id}`}
                  aria-current={activeSection === id ? "location" : undefined}
                  onClick={(event) => {
                    const target = document.getElementById(id);
                    if (!target) return;
                    event.preventDefault();
                    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
                    window.history.replaceState(null, "", `#${id}`);
                  }}
                >
                  {sectionTitle}
                </a>
              ))}
            </nav>
            <Official translate={t} id="official-reporting" />
            <section className="card">
              <h2>{t("Related guides", "संबंधित मार्गदर्शिकाएँ", "ਸਬੰਧਤ ਗਾਈਡਾਂ")}</h2>
              <ul>
                {Object.keys(guides)
                  .filter(
                    (id) => id !== slug && guideGroups[id] === guideGroups[slug],
                  )
                  .map((id) => (
                    <li key={id}>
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
                {source && <li><a href={source[0]}>{t(...source.slice(1))}</a></li>}
                <li>
                  <a href="https://ps.keralapolice.gov.in/malappuramcyberps-ps/notifications/WHAT-TO-DO-IF-YOU-ARE-A-VICTIM-OF-CYBER-FRAUD-3541">
                    {t(
                      "Kerala Police · Steps after cyber fraud",
                      "केरल पुलिस · साइबर ठगी के बाद",
                      "ਕੇਰਲ ਪੁਲਿਸ · ਸਾਈਬਰ ਠੱਗੀ ਤੋਂ ਬਾਅਦ",
                    )}
                  </a>
                </li>
                {guideGroups[slug] === "messages" && (
                  <li>
                    <a href="https://consumer.ftc.gov/articles/how-recognize-avoid-phishing-scams">
                      {t(
                        "FTC · Recognizing phishing",
                        "एफटीसी · फ़िशिंग पहचानें",
                        "ਐੱਫਟੀਸੀ · ਫਿਸ਼ਿੰਗ ਪਛਾਣੋ",
                      )}
                    </a>
                  </li>
                )}
                {["task-jobs", "shopping-and-job-scams"].includes(slug) && (
                  <li>
                    <a href="https://consumer.ftc.gov/articles/job-scams">
                      {t(
                        "FTC · Job scams",
                        "एफटीसी · नौकरी की ठगी",
                        "ਐੱਫਟੀਸੀ · ਨੌਕਰੀ ਠੱਗੀ",
                      )}
                    </a>
                  </li>
                )}
              </ul>
            </section>

            <section className="card source-card">
              <h2>{t("Trusted references", "विश्वसनीय संदर्भ", "ਭਰੋਸੇਯੋਗ ਹਵਾਲੇ")}</h2>
              <a href="https://www.npci.org.in/fraud-awareness">NPCI · {t("Payment safety", "भुगतान सुरक्षा", "ਭੁਗਤਾਨ ਸੁਰੱਖਿਆ")}</a>
              <a href="https://consumer.ftc.gov/articles/how-recover-your-hacked-email-or-social-media-account">FTC · {t("Account recovery", "खाता रिकवरी", "ਖਾਤਾ ਰਿਕਵਰੀ")}</a>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Official({ translate, id }) {
  const { t: portalText } = useLanguage();
  const t = translate || portalText;
  return (
    <section tabIndex={id ? -1 : undefined} id={id} className="block card official-card">
      <PhoneCall size={23} aria-hidden="true" />
      <h2>
        {t(
          "Official reporting in India",
          "भारत में आधिकारिक रिपोर्टिंग",
          "ਭਾਰਤ ਵਿੱਚ ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ",
        )}
      </h2>
      <p>
        {t(
          "For financial cyber fraud, contact your bank immediately and call the national helpline.",
          "वित्तीय साइबर ठगी में तुरंत अपने बैंक से संपर्क करें और राष्ट्रीय हेल्पलाइन पर कॉल करें।",
          "ਵਿੱਤੀ ਸਾਈਬਰ ਠੱਗੀ ਵਿੱਚ ਤੁਰੰਤ ਆਪਣੇ ਬੈਂਕ ਨਾਲ ਸੰਪਰਕ ਕਰੋ ਅਤੇ ਰਾਸ਼ਟਰੀ ਹੈਲਪਲਾਈਨ ਨੂੰ ਕਾਲ ਕਰੋ।",
        )}
      </p>
      <p>{t("You can report directly through official channels at any time.", "आप किसी भी समय सीधे आधिकारिक माध्यम से रिपोर्ट कर सकते हैं।", "ਤੁਸੀਂ ਕਿਸੇ ਵੀ ਵੇਲੇ ਸਿੱਧੇ ਅਧਿਕਾਰਤ ਮਾਧਿਅਮ ਰਾਹੀਂ ਰਿਪੋਰਟ ਕਰ ਸਕਦੇ ਹੋ।", "আপনি যেকোনো সময় সরাসরি সরকারি মাধ্যমে অভিযোগ করতে পারেন।", "எந்த நேரத்திலும் அதிகாரப்பூர்வ வழியில் நேரடியாகப் புகாரளிக்கலாம்.")}</p>
      <div className="official-actions">
        <a href={`tel:${financialFraudHelpline}`}>{t("Call", "कॉल करें", "ਕਾਲ ਕਰੋ", "কল করুন", "அழைக்கவும்")} {financialFraudHelpline}</a>
        <a href={nationalCybercrimePortal}>{t("Official reporting portal", "आधिकारिक रिपोर्टिंग पोर्टल", "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ ਪੋਰਟਲ", "সরকারি অভিযোগ পোর্টাল", "அதிகாரப்பூர்வப் புகார் தளம்")}</a>
      </div>
    </section>
  );
}

export function Help() {
  const { t } = useLanguage();
  const entries = [
    [
      t(
        "How do I prepare a complaint?",
        "शिकायत कैसे तैयार करूँ?",
        "ਸ਼ਿਕਾਇਤ ਕਿਵੇਂ ਤਿਆਰ ਕਰਾਂ?",
      ),
      t(
        "Sign in, describe the incident, then answer one question at a time. Review the details and correct anything that is inaccurate.",
        "लॉग इन करें, घटना बताएं और एक-एक सवाल का उत्तर दें। विवरण जाँचें और गलतियाँ सुधारें।",
        "ਲਾਗ ਇਨ ਕਰੋ, ਘਟਨਾ ਦੱਸੋ ਤੇ ਇੱਕ-ਇੱਕ ਸਵਾਲ ਦਾ ਜਵਾਬ ਦਿਓ। ਵੇਰਵੇ ਚੈੱਕ ਕਰਕੇ ਗਲਤੀਆਂ ਸੁਧਾਰੋ।",
      ),
    ],
    [
      t(
        "What evidence should I keep?",
        "कौन से सबूत रखूँ?",
        "ਕਿਹੜੇ ਸਬੂਤ ਰੱਖਾਂ?",
      ),
      t(
        "Keep original messages, dates, transaction references and screenshots in a safe place. Describe the evidence without sharing passwords, PINs or OTPs.",
        "मूल संदेश, तारीखें, लेनदेन संदर्भ और स्क्रीनशॉट सुरक्षित रखें। पासवर्ड, पिन या ओटीपी साझा किए बिना सबूत बताएं।",
        "ਅਸਲ ਸੁਨੇਹੇ, ਤਾਰੀਖਾਂ, ਲੈਣ-ਦੇਣ ਹਵਾਲੇ ਅਤੇ ਸਕਰੀਨਸ਼ਾਟ ਸੰਭਾਲੋ। ਪਾਸਵਰਡ, ਪਿੰਨ ਜਾਂ ਓਟੀਪੀ ਸਾਂਝੇ ਕੀਤੇ ਬਿਨਾਂ ਸਬੂਤ ਦੱਸੋ।",
      ),
    ],
    [
      t(
        "How do I download and submit?",
        "डाउनलोड और जमा कैसे करूँ?",
        "ਡਾਊਨਲੋਡ ਅਤੇ ਜਮ੍ਹਾਂ ਕਿਵੇਂ ਕਰਾਂ?",
      ),
      t(
        "Open the draft preview and download the PDF. Submit separately through the official portal or your local police station.",
        "मसौदे का पूर्वावलोकन खोलें और पीडीएफ डाउनलोड करें। आधिकारिक पोर्टल या थाने में अलग से जमा करें।",
        "ਖਰੜੇ ਦੀ ਝਲਕ ਖੋਲ੍ਹੋ ਤੇ ਪੀਡੀਐੱਫ ਡਾਊਨਲੋਡ ਕਰੋ। ਅਧਿਕਾਰਤ ਪੋਰਟਲ ਜਾਂ ਥਾਣੇ ਵਿੱਚ ਵੱਖਰੇ ਤੌਰ ਤੇ ਜਮ੍ਹਾਂ ਕਰੋ।",
      ),
    ],
  ];
  return (
    <main className="reading">
      <h1>{t("Help and resources", "सहायता और संसाधन", "ਮਦਦ ਅਤੇ ਸਰੋਤ")}</h1>
      {entries.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
      <Link href="/privacy">
        {t(
          "Privacy and data handling",
          "गोपनीयता और डेटा",
          "ਪਰਦੇਦਾਰੀ ਅਤੇ ਡਾਟਾ",
        )}
      </Link>
      <Official id="official-reporting" />
    </main>
  );
}

export function Information({ kind }) {
  const { t } = useLanguage();
  const pages = {
    about: [
      t("About CyberSahay", "CyberSahay के बारे में", "CyberSahay ਬਾਰੇ"),
      t(
        "CyberSahay helps you organize incident details into a complaint you can review and share with the appropriate authority. It is an independent project with no government or police affiliation.",
        "CyberSahay घटना का विवरण शिकायत में व्यवस्थित करता है। आप उसे जाँचकर उचित प्राधिकारी को दे सकते हैं। यह सरकार और पुलिस से स्वतंत्र परियोजना है।",
        "CyberSahay ਘਟਨਾ ਦੇ ਵੇਰਵੇ ਸ਼ਿਕਾਇਤ ਵਿੱਚ ਸੰਗਠਿਤ ਕਰਦਾ ਹੈ। ਤੁਸੀਂ ਇਸ ਨੂੰ ਚੈੱਕ ਕਰਕੇ ਸੰਬੰਧਿਤ ਅਧਿਕਾਰੀ ਨੂੰ ਦੇ ਸਕਦੇ ਹੋ। ਇਹ ਸਰਕਾਰ ਤੇ ਪੁਲਿਸ ਤੋਂ ਸੁਤੰਤਰ ਪ੍ਰੋਜੈਕਟ ਹੈ।",
      ),
    ],
    terms: [
      t("Terms of use", "उपयोग की शर्तें", "ਵਰਤੋਂ ਦੀਆਂ ਸ਼ਰਤਾਂ"),
      t(
        "Review the facts before sharing a draft. Classification is a drafting aid. Saving a document here does not submit an official complaint or register an FIR.",
        "मसौदा साझा करने से पहले तथ्य जाँचें। वर्गीकरण केवल मसौदा तैयार करने में सहायता करता है। यहाँ सहेजने से आधिकारिक शिकायत या एफआईआर दर्ज नहीं होती।",
        "ਖਰੜਾ ਸਾਂਝਾ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਤੱਥ ਚੈੱਕ ਕਰੋ। ਵਰਗੀਕਰਨ ਖਰੜਾ ਬਣਾਉਣ ਲਈ ਹੈ। ਇੱਥੇ ਸੰਭਾਲਣ ਨਾਲ ਅਧਿਕਾਰਤ ਸ਼ਿਕਾਇਤ ਜਾਂ ਐੱਫਆਈਆਰ ਦਰਜ ਨਹੀਂ ਹੁੰਦੀ।",
      ),
    ],
    privacy: [
      t("Privacy and data handling", "गोपनीयता और डेटा", "ਪਰਦੇਦਾਰੀ ਅਤੇ ਡਾਟਾ"),
      t(
        "Your account stores your name and email. Saved drafts and conversation details allow you to resume and review your complaint. Remove drafts in your complaint list or use your profile to delete your history. Keep passwords, PINs and payment credentials out of incident descriptions.",
        "आपके खाते में नाम और ईमेल सहेजे जाते हैं। मसौदे और बातचीत सहेजने से आप शिकायत जारी रख सकते हैं। शिकायत सूची से मसौदा या प्रोफ़ाइल से इतिहास हटाएँ। विवरण में पासवर्ड, पिन या भुगतान क्रेडेंशियल न दें।",
        "ਤੁਹਾਡੇ ਖਾਤੇ ਵਿੱਚ ਨਾਂ ਅਤੇ ਈਮੇਲ ਸੰਭਾਲੇ ਜਾਂਦੇ ਹਨ। ਖਰੜੇ ਤੇ ਗੱਲਬਾਤ ਸੰਭਾਲਣ ਨਾਲ ਤੁਸੀਂ ਸ਼ਿਕਾਇਤ ਜਾਰੀ ਰੱਖ ਸਕਦੇ ਹੋ। ਸ਼ਿਕਾਇਤ ਸੂਚੀ ਤੋਂ ਖਰੜਾ ਜਾਂ ਪ੍ਰੋਫਾਈਲ ਤੋਂ ਇਤਿਹਾਸ ਮਿਟਾਓ। ਵੇਰਵੇ ਵਿੱਚ ਪਾਸਵਰਡ, ਪਿੰਨ ਜਾਂ ਭੁਗਤਾਨ ਕ੍ਰੈਡੈਂਸ਼ੀਅਲ ਨਾ ਦਿਓ।",
      ),
    ],
  };
  const [title, body] = pages[kind];
  return (
    <main className="reading">
      <h1>{title}</h1>
      <p>{body}</p>
      {kind === "privacy" && (
        <>
          <p>{t(
            "Sharing to the public community feed is optional. Visitors see the complaint type, the summary you select and the sharing date. You can remove your post from the complaint review screen.",
            "सामुदायिक फ़ीड में साझा करना वैकल्पिक है। लोग शिकायत का प्रकार, चुना हुआ सारांश और साझा करने की तारीख देख सकते हैं। शिकायत समीक्षा से पोस्ट हटा सकते हैं।",
            "ਭਾਈਚਾਰਕ ਫੀਡ ਵਿੱਚ ਸਾਂਝਾ ਕਰਨਾ ਤੁਹਾਡੀ ਚੋਣ ਹੈ। ਲੋਕ ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ, ਚੁਣਿਆ ਸਾਰ ਅਤੇ ਸਾਂਝਾ ਕਰਨ ਦੀ ਤਾਰੀਖ ਵੇਖ ਸਕਦੇ ਹਨ। ਸ਼ਿਕਾਇਤ ਦੀ ਸਮੀਖਿਆ ਤੋਂ ਪੋਸਟ ਹਟਾ ਸਕਦੇ ਹੋ।",
          )}</p>
          <p>
            {t(
              "Admins can look up account names and email addresses to manage Member and Guide editor roles.",
              "प्रशासक सदस्य और मार्गदर्शिका संपादक भूमिकाएँ प्रबंधित करने के लिए खातों के नाम और ईमेल पते देख सकते हैं।",
              "ਪ੍ਰਬੰਧਕ ਮੈਂਬਰ ਅਤੇ ਗਾਈਡ ਸੰਪਾਦਕ ਭੂਮਿਕਾਵਾਂ ਦਾ ਪ੍ਰਬੰਧ ਕਰਨ ਲਈ ਖਾਤਿਆਂ ਦੇ ਨਾਂ ਅਤੇ ਈਮੇਲ ਪਤੇ ਵੇਖ ਸਕਦੇ ਹਨ।",
            )}
          </p>
          <p>
            {t(
              "Evidence files and notes are stored with your complaint. Only your signed-in account can retrieve them through CyberSahay. Removing a file, its complaint, or your account removes the associated files from the active database.",
              "साक्ष्य फ़ाइलें और नोट शिकायत के साथ सहेजे जाते हैं। CyberSahay में आपके साइन इन खाते से ही उन्हें पाया जा सकता है। फ़ाइल, उससे जुड़ी शिकायत या खाता हटाने से संबंधित फ़ाइलें सक्रिय डेटाबेस से हट जाती हैं।",
              "ਸਬੂਤ ਦੀਆਂ ਫ਼ਾਈਲਾਂ ਅਤੇ ਨੋਟ ਤੁਹਾਡੀ ਸ਼ਿਕਾਇਤ ਨਾਲ ਸੰਭਾਲੇ ਜਾਂਦੇ ਹਨ। CyberSahay ਵਿੱਚ ਤੁਹਾਡੇ ਸਾਈਨ ਇਨ ਖਾਤੇ ਰਾਹੀਂ ਹੀ ਉਹ ਮਿਲ ਸਕਦੇ ਹਨ। ਫ਼ਾਈਲ, ਉਸ ਦੀ ਸ਼ਿਕਾਇਤ ਜਾਂ ਖਾਤਾ ਮਿਟਾਉਣ ਨਾਲ ਸਬੰਧਿਤ ਫ਼ਾਈਲਾਂ ਚਾਲੂ ਡਾਟਾਬੇਸ ਤੋਂ ਮਿਟ ਜਾਂਦੀਆਂ ਹਨ।",
            )}
          </p>
          <p>
            {t(
              "When AI assistance is enabled, the provider receives your message, recent chat context, relevant incident fields and evidence status. Attachment contents and file names stay in CyberSahay. You can also enter incident details manually. A session cookie keeps you signed in.",
              "एआई सहायता चालू होने पर सेवा को आपका संदेश, हाल की बातचीत, घटना के संबंधित विवरण और सबूतों की स्थिति भेजी जाती है। फ़ाइलों की सामग्री और नाम CyberSahay में रहते हैं। आप विवरण खुद भी दर्ज कर सकते हैं। सत्र कुकी आपको लॉग इन रखती है।",
              "ਏਆਈ ਸਹਾਇਤਾ ਚਾਲੂ ਹੋਣ ’ਤੇ ਸੇਵਾ ਨੂੰ ਤੁਹਾਡਾ ਸੁਨੇਹਾ, ਹਾਲੀਆ ਗੱਲਬਾਤ, ਘਟਨਾ ਦੇ ਸਬੰਧਤ ਵੇਰਵੇ ਅਤੇ ਸਬੂਤਾਂ ਦੀ ਹਾਲਤ ਭੇਜੀ ਜਾਂਦੀ ਹੈ। ਫ਼ਾਈਲਾਂ ਦੀ ਸਮੱਗਰੀ ਅਤੇ ਨਾਂ CyberSahay ਵਿੱਚ ਰਹਿੰਦੇ ਹਨ। ਤੁਸੀਂ ਵੇਰਵੇ ਖ਼ੁਦ ਵੀ ਦਰਜ ਕਰ ਸਕਦੇ ਹੋ। ਸੈਸ਼ਨ ਕੂਕੀ ਤੁਹਾਨੂੰ ਲਾਗ ਇਨ ਰੱਖਦੀ ਹੈ।",
            )}
          </p>
        </>
      )}
      <Official />
    </main>
  );
}
