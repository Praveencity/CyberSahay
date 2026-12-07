"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bookmark, PhoneCall } from "lucide-react";
import { useLanguage } from "@/components/layout/LanguageProvider";
import { useSiteAccount } from "@/components/layout/SiteShell";
import LanguageDropdown from "@/components/ui/LanguageDropdown";
import { guideGroups } from "@/config/awareness";
import { groups } from "@/config/awareness/groups";
import {
  awarenessLanguages,
  awarenessPath,
  awarenessText,
  awarenessUiCopy,
} from "@/config/awareness/languages";
import { financialFraudHelpline, nationalCybercrimePortal } from "@/config/reporting";
import { toggleSavedGuide } from "@/hooks/useSavedGuides";

export function useAwarenessLanguage(requestedLanguage) {
  const { lang: portalLanguage } = useLanguage();
  // A supported language in the URL overrides the portal preference.
  const isSupported =
    typeof requestedLanguage === "string" && Object.hasOwn(awarenessLanguages, requestedLanguage);
  // Preserve a supported URL override in links and use the portal preference as the display fallback.
  const selected = isSupported ? requestedLanguage : undefined;
  const lang = selected || portalLanguage;

  return {
    lang,
    selected,
    t: (...copy) => awarenessText(lang, ...copy),
  };
}

export function AwarenessLanguageSelect({ slug, group, lang, saved, t }) {
  const router = useRouter();
  const { transition } = useLanguage();
  const labelText = t("Guide language", "मार्गदर्शिका की भाषा", "ਗਾਈਡ ਦੀ ਭਾਸ਼ਾ");

  // Keep the guide language in the URL so it survives reloads and shared links.
  function handleLanguageChange(nextLang) {
    transition(() => {
      router.push(awarenessPath({ slug, group, lang: nextLang, saved }), { scroll: false });
    });
  }

  return (
    <div className="awareness-languages">
      <strong>{labelText}</strong>
      <LanguageDropdown
        options={awarenessLanguages}
        value={lang}
        ariaLabel={labelText}
        variant="field"
        menuAlign="start"
        onChange={handleLanguageChange}
      />
    </div>
  );
}

export function CategoryBadge({ slug, t }) {
  const group = guideGroups[slug];
  const [Icon, ...name] = groups[group];

  return (
    <small className={`topic-kind ${group}`}>
      <Icon size={18} aria-hidden="true" />
      {t(...name)}
    </small>
  );
}

export function BookmarkGuide({ slug, title, saved, t }) {
  // A guide card passes its title so the icon-only button can identify which guide it saves.
  const labelText = t("Save guide", "मार्गदर्शिका सहेजें", "ਗਾਈਡ ਸੰਭਾਲੋ");

  return (
    <button
      type="button"
      className="guide-save"
      aria-pressed={saved}
      onClick={() => toggleSavedGuide(slug)}
      aria-label={title ? `${labelText} · ${title}` : undefined}
      title={labelText}
    >
      <Bookmark size={18} aria-hidden="true" />
      {!title && labelText}
    </button>
  );
}

export function AssistanceCallout({ t, starter, article = false }) {
  const user = useSiteAccount();
  if (user?.role === "ADMIN") {
    return null;
  }

  // Pass a guide-specific prompt as a suggestion so the reader can choose whether to use it.
  const href = starter ? `/assistant?suggest=${starter.id}` : "/assistant";
  const headingCopy = article
    ? awarenessUiCopy.assistanceArticleHeading
    : awarenessUiCopy.assistanceLibraryHeading;
  const buttonCopy = article
    ? awarenessUiCopy.assistanceArticleButton
    : awarenessUiCopy.assistanceLibraryButton;

  return (
    <section className={article ? "guide-cta" : "library-cta"}>
      <div>
        <h2>{t(...headingCopy)}</h2>
        <p>{t(...awarenessUiCopy.assistanceBody)}</p>
      </div>
      <Link className="btn" href={href}>
        {t(...buttonCopy)}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function OfficialReportingCard({ translate, id }) {
  const { t: portalText } = useLanguage();
  // Guides pass their own translator. General information pages follow the portal language.
  const t = translate || portalText;

  // Make the section focusable as an anchor target when callers supply an ID.
  return (
    <section tabIndex={id ? -1 : undefined} id={id} className="block card official-card">
      <PhoneCall size={23} aria-hidden="true" />
      <h2>
        {t(
          "Official reporting in India",
          "भारत में आधिकारिक रिपोर्टिंग",
          "ਭਾਰਤ ਵਿੱਚ ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ"
        )}
      </h2>
      <p>
        {t(
          "For financial cyber fraud, contact your bank immediately and call the national helpline.",
          "वित्तीय साइबर ठगी में तुरंत अपने बैंक से संपर्क करें और राष्ट्रीय हेल्पलाइन पर कॉल करें।",
          "ਵਿੱਤੀ ਸਾਈਬਰ ਠੱਗੀ ਵਿੱਚ ਤੁਰੰਤ ਆਪਣੇ ਬੈਂਕ ਨਾਲ ਸੰਪਰਕ ਕਰੋ ਅਤੇ ਰਾਸ਼ਟਰੀ ਹੈਲਪਲਾਈਨ ਨੂੰ ਕਾਲ ਕਰੋ।"
        )}
      </p>
      <p>{t(...awarenessUiCopy.officialDirectNote)}</p>
      <div className="official-actions">
        <a href={`tel:${financialFraudHelpline}`}>
          {t("Call", "कॉल करें", "ਕਾਲ ਕਰੋ", "কল করুন", "அழைக்கவும்")} {financialFraudHelpline}
        </a>
        <a href={nationalCybercrimePortal}>
          {t(
            "Official reporting portal",
            "आधिकारिक रिपोर्टिंग पोर्टल",
            "ਅਧਿਕਾਰਤ ਰਿਪੋਰਟਿੰਗ ਪੋਰਟਲ",
            "সরকারি অভিযোগ পোর্টাল",
            "அதிகாரப்பூர்வப் புகார் தளம்"
          )}
        </a>
      </div>
    </section>
  );
}
