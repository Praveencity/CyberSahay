"use client";
import { portalLanguages } from "@/config/languages";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  LayoutDashboard,
  FolderOpen,
  FilePenLine,
  MessagesSquare,
  Settings,
  Plus,
  LogOut,
  Paperclip,
  Eye,
  EyeOff,
} from "lucide-react";
import { useLanguage } from "../layout/Language";
import { words } from "@/locales/portal";
import "./portal.css";

// Portal components use t for inline translations and w for keys in the shared dictionary.
export function useText() {
  const { lang, setLang, t } = useLanguage();
  return { lang, setLang, t, w: (key) => words(key, lang) };
}

// Include the current page in the login link so the user can return to it.
export function loginPath() {
  return (
    "/login?next=" + encodeURIComponent(location.pathname + location.search)
  );
}

// Send JSON or multipart requests and keep HTTP status codes for callers.
export async function api(url, method = "GET", data) {
  let response;
  try {
    const options = { method, cache: "no-store" };
    if (data instanceof FormData) {
      // The browser adds the multipart boundary when a form contains a file.
      options.body = data;
    } else if (data) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(data);
    }
    response = await fetch(url, options);
  } catch {
    throw Error("offline");
  }
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && url !== "/api/account") {
      location.assign(loginPath());
    }
    throw Object.assign(
      Error(typeof json.error === "string" ? json.error : "offline"),
      { status: response.status },
    );
  }
  return json;
}

// Load data for a screen and let the screen request a fresh copy.
export function useResource(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    // Ignore responses from an earlier URL or a screen that has been closed.
    let active = true;
    setData(null);
    setError("");

    async function load() {
      try {
        const value = await api(url);
        if (active) {
          setData(value);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      }
    }
    if (url) {
      load();
    }
    return () => {
      active = false;
    };
  }, [url, revision]);
  return {
    data,
    setData,
    error,
    reload: useCallback(() => setRevision((i) => i + 1), []),
  };
}

// Show the message returned by a failed request.
export function Notice({ error, onRetry, retryLabel = "retry", disabled = false }) {
  const { w } = useText();
  return error ? (
    <div className="portal-alert" role="alert">
      {w(error)}{" "}
      {onRetry && (
        <button type="button" onClick={onRetry} disabled={disabled}>
          {w(retryLabel)}
        </button>
      )}
    </div>
  ) : null;
}

// Let the user choose a supported portal language.
export function LanguageSelect({ value, onChange, disabled }) {
  const { w } = useText();
  return (
    <label className="portal-field">
      {w("lang")}
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {Object.entries(portalLanguages).map(([id, name]) => (
          <option key={id} value={id}>{name}</option>
        ))}
      </select>
    </label>
  );
}

// Show the signed-in navigation around the active screen.
export function Workspace({ children, section }) {
  const router = useRouter();
  const { w } = useText();
  const [error, setError] = useState("");
  const links = [
    ["overview", "/dashboard", LayoutDashboard],
    ["new", "/assistant", Plus],
    ["evidenceReport", "/complaints/evidence", Paperclip],
    ["complaints", "/complaints", FolderOpen],
    ["drafts", "/complaints?filter=drafts", FilePenLine],
    ["chats", "/complaints?filter=chats", MessagesSquare],
    ["awareness", "/awareness", BookOpen],
    ["profile", "/profile", Settings],
  ];

  // End the session and return to the home page.
  async function logout() {
    try {
      await api("/api/account", "POST", { action: "logout" });
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <main className="portal-shell">
      <aside className="portal-rail">
        <div className="portal-rail-title">{w("rail")}</div>
        <nav aria-label={w("rail")}>
          {links.map(([key, href, Icon]) => (
            <Link
              key={key}
              aria-current={key === section ? "page" : undefined}
              href={href}
            >
              <Icon size={18} />
              {w(key)}
            </Link>
          ))}
          <button onClick={logout}>
            <LogOut size={18} />
            {w("logout")}
          </button>
        </nav>
        <Notice error={error} />
      </aside>
      <section className="portal-main">{children}</section>
    </main>
  );
}

// Render a labelled input with a visibility toggle for passwords.
export function Field({ label, type, ...props }) {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";
  const toggleLabel = visible
    ? t("Hide password", "पासवर्ड छिपाएँ", "ਪਾਸਵਰਡ ਲੁਕਾਓ")
    : t("Show password", "पासवर्ड दिखाएँ", "ਪਾਸਵਰਡ ਦਿਖਾਓ");

  return (
    <label className="portal-field">
      {label}
      {isPassword ? (
        <span className="portal-password-wrap">
          <input type={visible ? "text" : "password"} {...props} />
          <button
            type="button"
            className="portal-password-toggle"
            aria-label={toggleLabel}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
          >
            {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </span>
      ) : (
        <input type={type} {...props} />
      )}
    </label>
  );
}
