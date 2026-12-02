"use client";
import { portalLanguages } from "@/config/languages";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { roleLabelKeys } from "@/locales/portal";
import { api, loginPath } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import {
  Field,
  Notice,
  Workspace,
} from "../ui/PortalUI";

// Sign-in and registration share this form (register={true} adds name + confirm password).
// Workflow:
// 1. User fills email/password (and name on register) and submits the form.
// 2. Client sends POST /api/account with action="login" or action="register".
// 3. Server verifies credentials, sets the signed session cookie, and returns the user profile.
// 4. Client updates language preference and redirects to dashboard/admin/next page.
export function Auth({ register = false }) {
  const { w: text, lang, setLang } = useText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adminLogin, setAdminLogin] = useState(false);
  const [next, setNext] = useState("/dashboard");
  useEffect(() => {
    const returnPath = new URLSearchParams(location.search).get("next");
    if (!returnPath) {
      return;
    }
    try {
      const destination = new URL(returnPath, location.origin);
      if (destination.origin !== location.origin) {
        return;
      }

      const allowedPage = /^\/(assistant|complaints|dashboard|profile|editor|admin|awareness)(\/|$)/;
      if (!allowedPage.test(destination.pathname)) {
        return;
      }
      if (/^\/admin\/?$/.test(destination.pathname)) {
        setAdminLogin(true);
      } else {
        setNext(destination.pathname + destination.search);
      }
    } catch {
      // An invalid return address leaves the dashboard as the destination.
    }
  }, []);

  // Read the form, send the account action and open the requested page after sign-in.
  async function submit(event) {
    event.preventDefault();
    if (busy) {
      return;
    }
    const form = Object.fromEntries(new FormData(event.currentTarget));
    if (register && form.password !== form.confirm) {
      setError("mismatch");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const payload = { email: form.email, password: form.password };
      if (register) {
        payload.action = "register";
        payload.name = form.name;
        payload.language = lang;
      } else {
        payload.action = "login";
        payload.adminLogin = adminLogin;
      }
      const result = await api("/api/account", "POST", payload);
      if (result.user?.language) {
        setLang(result.user.language);
      }
      location.assign(!register && adminLogin ? "/admin" : next);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  let buttonLabel = register ? "register" : "login";
  if (busy) {
    buttonLabel = "loading";
  }

  return (
    <main className="portal-auth">
      <div className="portal-auth-layout">
        <section className="portal-card">
          <span className="portal-auth-icon"><LockKeyhole size={23} aria-hidden="true" /></span>
          <h1>{text(register ? "join" : "welcome")}</h1>
          <p>{text("authIntro")}</p>
          <form onSubmit={submit}>
            {!register && (
              <label className="portal-field">
                {text("signInAs")}
                <select value={adminLogin ? "admin" : "user"} disabled={busy}
                  onChange={(event) => {
                    setAdminLogin(event.target.value === "admin");
                    setError("");
                  }}>
                  <option value="user">{text("userLogin")}</option>
                  <option value="admin">{text("adminRole")}</option>
                </select>
              </label>
            )}
            {register && (
              <Field
                label={text("name")}
                name="name"
                autoComplete="name"
                maxLength={100}
                required
              />
            )}
            <Field
              label={text("email")}
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
            />
            <Field
              label={text("password")}
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              aria-describedby={register ? "password-hint" : undefined}
              required
              minLength={register ? 12 : 1}
              maxLength={256}
            />
            {register && <small id="password-hint">{text("passHint")}</small>}
            {register && (
              <Field
                label={text("confirm")}
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
              />
            )}
            <Notice error={error} />
            <button className="portal-primary" disabled={busy}>
              {text(buttonLabel)}
            </button>
          </form>
          <div className="portal-auth-links">
            <Link
              className="portal-link"
              href={
                (register ? "/login" : "/register") +
                "?next=" +
                encodeURIComponent(next)
              }
            >
              {text(register ? "login" : "register")}
            </Link>
            <Link className="portal-link" href="/privacy">{text("privacyLink")}</Link>
          </div>
        </section>
      </div>
    </main>
  );
}

// Manage the signed-in account, including language and password settings.
export function Profile() {
  const router = useRouter();
  const { w: text, setLang } = useText();
  const resource = useResource("/api/account");
  const user = resource.data?.user;
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (resource.data && !user) {
      location.replace(loginPath());
    }
  }, [resource.data, user]);

  // Send the action chosen in the profile form, such as saving a name or changing a password.
  async function submit(event, action) {
    event.preventDefault();
    if (busy) {
      return;
    }
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const removesData = action === "delete" || action === "clear";
    if (removesData && !window.confirm(text("confirmRemove"))) {
      return;
    }
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await api("/api/account", "POST", { ...data, action });
      if (action === "delete") {
        router.replace("/");
        router.refresh();
        return;
      }
      if (action === "update") {
        setLang(data.language);
        window.dispatchEvent(new Event("account-updated"));
      } else {
        form.reset();
      }
      setMessage("saved");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Workspace section="profile">
      <h1>{text("profile")}</h1>
      <Notice
        error={resource.error || error}
        onRetry={resource.error ? resource.reload : undefined}
      />
      <p role="status">{text(message)}</p>
      {user ? (
        <div className="portal-profile">
          <form className="portal-card" onSubmit={(event) => submit(event, "update")}>
            <p className="portal-access">
              {text("access")} ·{" "}
              {text(roleLabelKeys[user.role])}
            </p>
            {user.role === "EDITOR" && (
              <Link href="/editor">{text("editorRole")}</Link>
            )}
            {user.role === "ADMIN" && (
              <Link href="/admin">{text("manageRoles")}</Link>
            )}
            <Field label={text("email")} value={user.email} readOnly />
            <Field
              label={text("name")}
              name="name"
              required
              maxLength={100}
              defaultValue={user.name}
            />
            <label className="portal-field">
              {text("lang")}
              <select name="language" defaultValue={user.language || "en"}>
                {Object.entries(portalLanguages).map(([id, name]) => (
                  <option key={id} value={id}>{name}</option>
                ))}
              </select>
            </label>
            <button className="portal-primary" disabled={busy}>
              {text("save")}
            </button>
          </form>
          <form className="portal-card" onSubmit={(event) => submit(event, "password")}>
            <h2>{text("changePass")}</h2>
            <Field
              label={text("current")}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            <Field
              label={text("newPass")}
              name="newPassword"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={256}
              required
            />
            <button className="portal-secondary" disabled={busy}>
              {text("changePass")}
            </button>
          </form>
          <form
            className="portal-card"
            onSubmit={(event) => submit(event, event.nativeEvent.submitter.value)}
          >
            <h2>{text("manage")}</h2>
            <Field
              label={text("current")}
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
            <div className="portal-actions">
              <button value="clear" className="portal-danger" disabled={busy}>
                {text("clear")}
              </button>
              <button value="delete" className="portal-danger" disabled={busy}>
                {text("deleteAccount")}
              </button>
            </div>
          </form>
        </div>
      ) : (
        !resource.error && <p role="status">{text("loading")}</p>
      )}
    </Workspace>
  );
}
