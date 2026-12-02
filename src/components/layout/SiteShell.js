"use client";
import { portalLanguages } from "@/config/languages";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { ArrowUp, ChevronDown, CircleUser, ExternalLink, Globe, LayoutDashboard, Menu, PhoneCall, ShieldCheck, X } from "lucide-react";
import { nationalCybercrimePortal, financialFraudHelpline } from "@/config/reporting";
import { words } from "@/locales/portal";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useLanguage } from "./LanguageProvider";

const workspaceRoute = /^\/(?:assistant|dashboard|complaints|profile|admin|editor)(?:\/|$)/;
const assistantRoute = /^\/assistant(?:\/|$)/;
const SiteAccountContext = createContext(null);

export function SiteAccountProvider({ children }) {
  const path = usePathname();
  const [user, setUser] = useState(null);
  useEffect(() => {
    let active = true;
    fetch("/api/account", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d) => {
        if (active) {
          setUser(d.user ?? null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [path]);
  return <SiteAccountContext.Provider value={user}>{children}</SiteAccountContext.Provider>;
}

export function useSiteAccount() {
  return useContext(SiteAccountContext);
}

export function Header() {
  const { t, lang, setLang } = useLanguage();
  const path = usePathname();
  const user = useSiteAccount();
  const [menuPath, setMenuPath] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef(null);
  const navigation = useRef(null);
  const menuOpen = menuPath === path;

  useEffect(() => {
    function onScroll() {
      const next = window.scrollY > 12;
      setScrolled((prev) => (prev === next ? prev : next));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [path]);

  useEffect(() => {
    if (menuOpen && menuButton.current?.getClientRects().length) {
      navigation.current?.querySelector("a")?.focus();
    }
  }, [menuOpen]);

  const items = [
    ["/", t("Home", "मुखपृष्ठ", "ਮੁੱਖ ਪੰਨਾ")],
    ["/assistant", words("homeNavAssistant", lang)],
    ["/awareness", words("homeNavAwareness", lang)],
    ["/help", t("Help", "सहायता", "ਮਦਦ")],
  ];
  const isWorkspace = workspaceRoute.test(path);
  const activeHref = items.find(([href]) => path === href || (href !== "/" && path.startsWith(href + "/")))?.[0];
  const register = t("Register", "पंजीकरण", "ਰਜਿਸਟਰ");
  const accountHref = user ? "/dashboard" : "/login";
  const accountLabel = user
    ? t("Dashboard", "डैशबोर्ड", "ਡੈਸ਼ਬੋਰਡ")
    : t("Sign in", "लॉग इन", "ਲਾਗ ਇਨ");
  const AccountIcon = user ? LayoutDashboard : CircleUser;
  let activeAccount;
  if (path === accountHref) activeAccount = "page";
  else if (user && (path === "/profile" || /^\/complaints(?:\/|$)/.test(path))) activeAccount = "location";
  const siteLanguage = words("siteLanguage", lang);
  const accountExtra = user?.role === "ADMIN"
    ? ["/admin", t("Admin", "प्रशासक", "ਪ੍ਰਬੰਧਕ")]
    : user ? null : ["/register", register];
  const extraLink = accountExtra && (
    <Link className="join-nav" href={accountExtra[0]} aria-current={path === accountExtra[0] ? "page" : undefined}
      onClick={() => setMenuPath(null)}>{accountExtra[1]}</Link>
  );

  function closeOnEscape(event) {
    if (event.key === "Escape" && menuOpen && menuButton.current?.getClientRects().length) {
      event.preventDefault();
      setMenuPath(null);
      menuButton.current.focus();
    }
  }

  return (
    <header className="mast" data-variant={isWorkspace ? "workspace" : "public"} data-scrolled={scrolled || undefined} onKeyDown={closeOnEscape}>
      <div className="mast-inner">
        <Link className="brand" href="/" onClick={() => setMenuPath(null)}>
          <ShieldCheck size={20} strokeWidth={1.9} aria-hidden="true" />
          <span className="brand-name">CyberSahay</span>
        </Link>
        <nav ref={navigation} id="site-navigation" data-open={menuOpen} aria-label={t("Navigation", "नेविगेशन", "ਨੇਵੀਗੇਸ਼ਨ")}>
          {items.map(([href, title]) => (
            <Link key={href} aria-current={href === activeHref ? (href === path ? "page" : "location") : undefined}
              href={href} onClick={() => setMenuPath(null)}>
              {title}
            </Link>
          ))}
          {extraLink && <div className="mast-menu-extra">{extraLink}</div>}
        </nav>
        <div className="mast-actions">
          <div className="mast-extra">{extraLink}</div>
          <label className="lang">
            <Globe size={15} aria-hidden="true" />
            <select aria-label={siteLanguage} title={siteLanguage} value={lang} onChange={(e) => setLang(e.target.value)}>
              {Object.entries(portalLanguages).map(([id, name]) => (
                <option key={id} value={id} lang={id}>{name}</option>
              ))}
            </select>
            <ChevronDown className="lang-chevron" size={13} aria-hidden="true" />
          </label>
          <Link className="btn small mast-account" href={accountHref} aria-label={accountLabel} aria-current={activeAccount}
            onClick={() => setMenuPath(null)}>
            <AccountIcon size={16} strokeWidth={1.9} aria-hidden="true" /><span>{accountLabel}</span>
          </Link>
          <button
            className="mast-toggle"
            type="button"
            ref={menuButton}
            aria-expanded={menuOpen}
            aria-controls="site-navigation"
            aria-label={menuOpen ? t("Close menu", "मेनू बंद करें", "ਮੀਨੂ ਬੰਦ ਕਰੋ") : t("Open menu", "मेनू खोलें", "ਮੀਨੂ ਖੋਲ੍ਹੋ")}
            onClick={() => setMenuPath(menuOpen ? null : path)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const { t, lang } = useLanguage();
  const path = usePathname();
  const user = useSiteAccount();
  const isAssistant = assistantRoute.test(path);
  const footerRef = useScrollReveal(isAssistant ? "assistant" : path);
  const year = new Date().getFullYear();

  if (isAssistant) return null;

  function scrollToTop() {
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  return (
    <footer className="foot" ref={footerRef}>
      <div className="container foot-shell">
        <div className="foot-grid" data-scroll-reveal="fade">
          <div className="foot-brand">
            <Link className="foot-logo" href="/">
              <ShieldCheck size={19} strokeWidth={1.9} aria-hidden="true" />
              <span>CyberSahay</span>
            </Link>
            <p>{words("homeFooterDescription", lang)}</p>
            <p className="foot-multilingual">{words("footerMultilingual", lang)}</p>
          </div>

          <div className="foot-column">
            <h3>{words("footerPlatform", lang)}</h3>
            <ul role="list">
              <li><Link href="/">{t("Home", "मुखपृष्ठ", "ਮੁੱਖ ਪੰਨਾ")}</Link></li>
              <li><Link href="/assistant">{words("homeNavAssistant", lang)}</Link></li>
              {user && <li><Link href="/dashboard">{t("Dashboard", "डैशबोर्ड", "ਡੈਸ਼ਬੋਰਡ")}</Link></li>}
              <li><Link href="/awareness">{words("homeNavAwareness", lang)}</Link></li>
            </ul>
          </div>

          <div className="foot-column">
            <h3>{words("footerResources", lang)}</h3>
            <ul role="list">
              <li><Link href="/awareness#guide-results">{words("footerSafetyGuides", lang)}</Link></li>
              <li><Link href="/help#official-reporting">{words("reportingGuide", lang)}</Link></li>
              <li><Link href="/awareness/evidence-timeline">{words("footerEvidenceGuide", lang)}</Link></li>
              <li><Link href="/help">{words("footerHelpCentre", lang)}</Link></li>
              <li><Link href="/about">{t("About", "परिचय", "ਜਾਣਕਾਰੀ")}</Link></li>
            </ul>
          </div>

          <div className="foot-column">
            <h3>{words("footerOfficial", lang)}</h3>
            <ul role="list">
              <li>
                <a className="foot-official-link" href={`tel:${financialFraudHelpline}`}>
                  <PhoneCall size={15} aria-hidden="true" />
                  <span>{words("homeCall", lang)} {financialFraudHelpline}</span>
                </a>
              </li>
              <li>
                <a className="foot-official-link" href={nationalCybercrimePortal} target="_blank" rel="noopener noreferrer">
                  <span>{words("homeOfficial", lang)}</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </li>
            </ul>
            <p className="foot-official-note">{words("footerOfficialNote", lang)}</p>
          </div>
        </div>

        <div className="foot-bottom">
          <div className="foot-legal-row">
            <span className="foot-copyright">© {year} CyberSahay</span>
            <nav aria-label={t("Footer legal links", "फ़ुटर कानूनी लिंक", "ਫੁੱਟਰ ਕਾਨੂੰਨੀ ਲਿੰਕ")}>
              <Link href="/privacy">{words("homePrivacy", lang)}</Link>
              <Link href="/terms">{t("Terms", "शर्तें", "ਸ਼ਰਤਾਂ")}</Link>
            </nav>
            <button type="button" className="foot-top" onClick={scrollToTop}>
              <ArrowUp size={15} aria-hidden="true" />
              <span>{words("backToTop", lang)}</span>
            </button>
          </div>
          <p className="foot-disclaimer">{words("homeIndependent", lang)}</p>
        </div>
      </div>
    </footer>
  );
}
