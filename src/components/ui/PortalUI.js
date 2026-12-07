"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  LayoutDashboard,
  FolderOpen,
  MessagesSquare,
  Settings,
  LogOut,
  Paperclip,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Menu,
  Eye,
  EyeOff,
} from "lucide-react";
import { portalLanguages } from "@/config/languages";
import { useLanguage } from "@/components/layout/LanguageProvider";
import { useSiteAccount } from "@/components/layout/SiteShell";
import { useText } from "@/hooks/useText";
import { api } from "@/lib/api";
import LanguageDropdown from "./LanguageDropdown";
import "./portal.css";

// Show an error banner with an optional Retry button.
export function Notice({ error, onRetry, retryLabel = "retry", disabled = false }) {
  const { w } = useText();
  if (!error) {
    return null;
  }

  return (
    <div className="portal-alert" role="alert">
      {w(error)}{" "}
      {onRetry && (
        <button type="button" onClick={onRetry} disabled={disabled}>
          {w(retryLabel)}
        </button>
      )}
    </div>
  );
}

// Language selector used inside complaint screens.
export function LanguageSelect({
  value,
  onChange,
  disabled,
  label,
  options = portalLanguages,
  menuPlacement = "down",
  menuAlign = "start",
}) {
  const { w } = useText();
  const fieldLabel = label || w("lang");
  return (
    <div className="portal-field">
      <span className="portal-field-label">{fieldLabel}</span>
      <LanguageDropdown
        options={options}
        value={value}
        onChange={onChange}
        disabled={disabled}
        ariaLabel={fieldLabel}
        variant="field"
        menuPlacement={menuPlacement}
        menuAlign={menuAlign}
      />
    </div>
  );
}

// Shared sidebar layout for signed-in workspace pages.
export function Workspace({ children, section }) {
  const { w } = useText();
  const isAdmin = useSiteAccount()?.role === "ADMIN";
  const [error, setError] = useState("");

  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const sections = [
    ["rail", isAdmin ? [["adminRole", "/admin", LayoutDashboard]] : [
      ["overview", "/dashboard", LayoutDashboard],
      ["complaints", "/complaints", FolderOpen],
      ["chats", "/complaints?filter=chats", MessagesSquare],
      ["evidenceReport", "/complaints/evidence", Paperclip, "dashboardEvidence"],
    ]],
    ["dashboardResources", [
      ["reportingGuide", "/help#official-reporting", ClipboardList],
      ["awareness", "/awareness", BookOpen],
      ["dashboardHelp", "/help", CircleHelp],
    ]],
    ["dashboardAccount", [["profile", "/profile", Settings]]],
  ];

  function closeOnEscape(event) {
    if (event.key === "Escape" && menuOpen && menuButton.current?.getClientRects().length) {
      event.preventDefault();
      setMenuOpen(false);
      menuButton.current.focus();
    }
  }

  async function logout() {
    try {
      await api("/api/account", "POST", { action: "logout" });
      // Leave the signed-in router cache behind when the session ends.
      location.replace("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="portal-shell">
      <aside className="portal-rail" data-open={menuOpen} onKeyDown={closeOnEscape}>
        <button
          className="portal-rail-toggle"
          ref={menuButton}
          type="button"
          aria-expanded={menuOpen}
          aria-controls="portal-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <Menu size={19} aria-hidden="true" />
          {w("dashboardNavigation")}
          <ChevronDown size={17} aria-hidden="true" />
        </button>

        <nav id="portal-navigation" aria-label={w("dashboardNavigation")}>
          {sections.map(([title, links]) => (
            <div className="portal-rail-group" key={title}>
              <p className="portal-rail-title">{w(title)}</p>
              {links.map(([key, href, Icon, titleKey]) => (
                <Link
                  key={key}
                  aria-current={key === section ? "page" : undefined}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{w(titleKey || key)}</span>
                </Link>
              ))}
              {title === "dashboardAccount" && (
                <button type="button" onClick={logout}>
                  <LogOut size={18} aria-hidden="true" />
                  <span>{w("logout")}</span>
                </button>
              )}
            </div>
          ))}
        </nav>
        <Notice error={error} />
      </aside>
      <section className="portal-main">{children}</section>
    </main>
  );
}

// Form field wrapper with a show/hide toggle for password inputs.
export function Field({ label, type, id, visibilityLabels, ...props }) {
  const autoId = useId();
  const inputId = id || autoId;
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const toggleLabel = visibilityLabels?.[visible ? 1 : 0] ?? (visible
    ? t("Hide password", "पासवर्ड छिपाएँ", "ਪਾਸਵਰਡ ਲੁਕਾਓ")
    : t("Show password", "पासवर्ड दिखाएँ", "ਪਾਸਵਰਡ ਦਿਖਾਓ"));

  return (
    <div className="portal-field">
      <label htmlFor={inputId}>{label}</label>
      {isPassword ? (
        <span className="portal-password-wrap">
          <input id={inputId} type={visible ? "text" : "password"} {...props} />
          <button
            type="button"
            className="portal-password-toggle"
            aria-label={toggleLabel}
            aria-controls={inputId}
            aria-pressed={visible}
            disabled={props.disabled}
            onClick={() => setVisible((prev) => !prev)}
          >
            {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </span>
      ) : (
        <input id={inputId} type={type} {...props} />
      )}
    </div>
  );
}
