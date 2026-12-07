"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUp,
  CircleUser,
  ExternalLink,
  LayoutDashboard,
  Menu,
  PhoneCall,
  ShieldCheck,
  X,
} from "lucide-react";
import LanguageDropdown from "@/components/ui/LanguageDropdown";
import { portalLanguages } from "@/config/languages";
import { financialFraudHelpline, nationalCybercrimePortal } from "@/config/reporting";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { words } from "@/locales/portal";
import { useLanguage } from "./LanguageProvider";

const WORKSPACE_ROUTE = /^\/(?:assistant|dashboard|complaints|profile|admin|editor)(?:\/|$)/;
const ASSISTANT_ROUTE = /^\/assistant(?:\/|$)/;
const SiteAccountContext = createContext(null);

export function SiteAccountProvider({ children }) {
  const path = usePathname();
  const [user, setUser] = useState(null);

  // Refresh the header's account state on navigation and ignore outdated responses.
  useEffect(() => {
    let active = true;
    fetch("/api/account", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : { user: null }))
      .then((data) => {
        if (active) {
          setUser(data.user ?? null);
        }
      })
      .catch(() => {
        // Leave visitor mode active when the account check cannot complete.
      });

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
  const isAdmin = user?.role === "ADMIN";

  const [menuPath, setMenuPath] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef(null);
  const navigationRef = useRef(null);
  // Scope the open menu to the route where the visitor opened it.
  const isMenuOpen = menuPath === path;

  useEffect(() => {
    function handleScroll() {
      const nextScrolled = window.scrollY > 12;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [path]);

  useEffect(() => {
    if (isMenuOpen && menuButtonRef.current?.getClientRects().length) {
      navigationRef.current?.querySelector("a")?.focus();
    }
  }, [isMenuOpen]);

  const navItems = [
    ["/", t("Home", "मुखपृष्ठ", "ਮੁੱਖ ਪੰਨਾ")],
    ["/assistant", words("homeNavAssistant", lang)],
    ["/awareness", words("homeNavAwareness", lang)],
    ["/help", t("Help", "सहायता", "ਮਦਦ")],
  ].filter(([href]) => !isAdmin || href !== "/assistant");

  const isWorkspace = WORKSPACE_ROUTE.test(path);
  const activeHref = navItems.find(
    ([href]) => path === href || (href !== "/" && path.startsWith(`${href}/`))
  )?.[0];

  const registerLabel = t("Register", "पंजीकरण", "ਰਜਿਸਟਰ");
  const accountHref = isAdmin ? "/admin" : user ? "/dashboard" : "/login";
  const accountLabel = isAdmin
    ? words("adminRole", lang)
    : user
      ? t("Dashboard", "डैशबोर्ड", "ਡੈਸ਼ਬੋਰਡ")
      : t("Sign in", "लॉग इन", "ਲਾਗ ਇਨ");
  const AccountIcon = user ? LayoutDashboard : CircleUser;

  let activeAccountState;
  if (path === accountHref) {
    activeAccountState = "page";
  } else if (user && (path === "/profile" || /^\/complaints(?:\/|$)/.test(path))) {
    activeAccountState = "location";
  }

  const extraLink = !user && (
    <Link
      className="join-nav"
      href="/register"
      aria-current={path === "/register" ? "page" : undefined}
      onClick={() => setMenuPath(null)}
    >
      {registerLabel}
    </Link>
  );

  const siteLanguageLabel = words("siteLanguage", lang);

  function handleHeaderKeyDown(event) {
    if (event.key === "Escape" && isMenuOpen && menuButtonRef.current?.getClientRects().length) {
      event.preventDefault();
      setMenuPath(null);
      menuButtonRef.current.focus();
    }
  }

  return (
    <header
      className="mast"
      data-variant={isWorkspace ? "workspace" : "public"}
      data-scrolled={scrolled || undefined}
      onKeyDown={handleHeaderKeyDown}
    >
      <div className="mast-inner">
        <Link className="brand" href="/" onClick={() => setMenuPath(null)}>
          <ShieldCheck size={20} strokeWidth={1.9} aria-hidden="true" />
          <span className="brand-name">CyberSahay</span>
        </Link>

        <nav
          ref={navigationRef}
          id="site-navigation"
          data-open={isMenuOpen}
          aria-label={t("Navigation", "नेविगेशन", "ਨੇਵੀਗੇਸ਼ਨ")}
        >
          {navItems.map(([href, title]) => {
            let ariaCurrent;
            if (href === activeHref) {
              ariaCurrent = href === path ? "page" : "location";
            }

            return (
              <Link
                key={href}
                aria-current={ariaCurrent}
                href={href}
                onClick={() => setMenuPath(null)}
              >
                {title}
              </Link>
            );
          })}
          {extraLink && <div className="mast-menu-extra">{extraLink}</div>}
        </nav>

        <div className="mast-actions">
          <div className="mast-extra">{extraLink}</div>

          <LanguageDropdown
            options={portalLanguages}
            value={lang}
            onChange={setLang}
            ariaLabel={siteLanguageLabel}
            title={siteLanguageLabel}
            variant="mast"
            showGlobe
            menuAlign="end"
          />

          <Link
            className="btn small mast-account"
            href={accountHref}
            aria-label={accountLabel}
            aria-current={activeAccountState}
            onClick={() => setMenuPath(null)}
          >
            <AccountIcon size={16} strokeWidth={1.9} aria-hidden="true" />
            <span>{accountLabel}</span>
          </Link>

          <button
            className="mast-toggle"
            type="button"
            ref={menuButtonRef}
            aria-expanded={isMenuOpen}
            aria-controls="site-navigation"
            aria-label={
              isMenuOpen
                ? t("Close menu", "मेनू बंद करें", "ਮੀਨੂ ਬੰਦ ਕਰੋ")
                : t("Open menu", "मेनू खोलें", "ਮੀਨੂ ਖੋਲ੍ਹੋ")
            }
            onClick={() => setMenuPath(isMenuOpen ? null : path)}
          >
            {isMenuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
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
  const isAdmin = user?.role === "ADMIN";
  const isAssistant = ASSISTANT_ROUTE.test(path);
  const footerRef = useScrollReveal(isAssistant ? "assistant" : path);
  const year = new Date().getFullYear();

  if (isAssistant) {
    return null;
  }

  function handleScrollToTop() {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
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
              <li>
                <Link href="/">{t("Home", "मुखपृष्ठ", "ਮੁੱਖ ਪੰਨਾ")}</Link>
              </li>
              {!isAdmin && (
                <li>
                  <Link href="/assistant">{words("homeNavAssistant", lang)}</Link>
                </li>
              )}
              {user && !isAdmin && (
                <li>
                  <Link href="/dashboard">{t("Dashboard", "डैशबोर्ड", "ਡੈਸ਼ਬੋਰਡ")}</Link>
                </li>
              )}
              <li>
                <Link href="/awareness">{words("homeNavAwareness", lang)}</Link>
              </li>
            </ul>
          </div>

          <div className="foot-column">
            <h3>{words("footerResources", lang)}</h3>
            <ul role="list">
              <li>
                <Link href="/awareness#guide-results">{words("footerSafetyGuides", lang)}</Link>
              </li>
              <li>
                <Link href="/help#official-reporting">{words("reportingGuide", lang)}</Link>
              </li>
              <li>
                <Link href="/awareness/evidence-timeline">{words("footerEvidenceGuide", lang)}</Link>
              </li>
              <li>
                <Link href="/help">{words("footerHelpCentre", lang)}</Link>
              </li>
              <li>
                <Link href="/about">{t("About", "परिचय", "ਜਾਣਕਾਰੀ")}</Link>
              </li>
            </ul>
          </div>

          <div className="foot-column">
            <h3>{words("footerOfficial", lang)}</h3>
            <ul role="list">
              <li>
                <a className="foot-official-link" href={`tel:${financialFraudHelpline}`}>
                  <PhoneCall size={15} aria-hidden="true" />
                  <span>
                    {words("homeCall", lang)} {financialFraudHelpline}
                  </span>
                </a>
              </li>
              <li>
                <a
                  className="foot-official-link"
                  href={nationalCybercrimePortal}
                  target="_blank"
                  rel="noopener noreferrer"
                >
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
            <button type="button" className="foot-top" onClick={handleScrollToTop}>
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
