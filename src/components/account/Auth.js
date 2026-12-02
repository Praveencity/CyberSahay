"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ClipboardCheck, FileText, Languages, ShieldCheck, ShieldUser } from "lucide-react";
import { portalLanguages } from "@/config/languages";
import { useText } from "@/hooks/useText";
import { accountLimits, passwordRuleError, validAccountName, validEmail, validPassword } from "@/lib/account-validation";
import { api } from "@/lib/api";
import { Field, Notice } from "../ui/PortalUI";
import "./auth.css";

const benefits = [
  [Languages, "authBenefitLanguage"],
  [FileText, "authBenefitDrafts"],
  [ClipboardCheck, "authBenefitReview"],
];
const signInFields = [
  { name: "email", type: "email", autoComplete: "username", maxLength: accountLimits.email },
  { name: "password", type: "password", autoComplete: "current-password", maxLength: accountLimits.passwordMax },
];
const registerFields = [
  { name: "name", autoComplete: "name", maxLength: accountLimits.name },
  { ...signInFields[0], autoComplete: "email" },
  { ...signInFields[1], autoComplete: "new-password", minLength: accountLimits.passwordMin },
  { name: "confirm", type: "password", autoComplete: "new-password", maxLength: accountLimits.passwordMax },
];

function validateFields(values, register) {
  const issues = {};
  if (register && !validAccountName(values.name)) issues.name = "authNameError";
  if (!values.email) issues.email = "authEmailRequired";
  else if (!validEmail(values.email)) issues.email = "Invalid email address.";
  if (!values.password) issues.password = "authPasswordRequired";
  else if (!validPassword(values.password, register)) issues.password = register ? "passHint" : "authPasswordMax";
  if (register) {
    if (!values.confirm) issues.confirm = "authConfirmRequired";
    else if (values.password !== values.confirm) issues.confirm = "mismatch";
  }
  return issues;
}

function formatLimits(copy) {
  return copy.replace("{min}", accountLimits.passwordMin).replace("{max}", accountLimits.passwordMax)
    .replace("{name}", accountLimits.name);
}

function WorkspaceIntro({ register, w }) {
  return (
    <aside className="auth-overview" aria-labelledby="auth-workspace-title">
      <div className="auth-brand"><ShieldCheck size={20} aria-hidden="true" />CyberSahay</div>
      <h2 id="auth-workspace-title">{w(register ? "authRegisterPanel" : "authLoginPanel")}</h2>
      <p>{w("authPanelIntro")}</p>
      <ul role="list">
        {benefits.map(([Icon, label]) => <li key={label}><Icon size={17} aria-hidden="true" />{w(label)}</li>)}
      </ul>
    </aside>
  );
}

export default function Auth({ register = false, returnPath }) {
  const { w, lang, setLang } = useText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState({});
  const [lengthMet, setLengthMet] = useState(false);
  const [matches, setMatches] = useState(false);
  const touched = useRef(new Set());
  const submitting = useRef(false);
  const adminMode = !register && returnPath === "/admin";
  const next = register && returnPath === "/admin" ? "/dashboard" : returnPath;
  const nextQuery = next === "/dashboard" ? "" : "?next=" + encodeURIComponent(next);
  const fields = register ? registerFields : signInFields;
  const buttonLabel = busy ? (register ? "authCreating" : "authSigningIn") : register ? "register" : "login";

  function validate(form, field) {
    if (!fields.some(({ name }) => name === field)) return;
    const values = Object.fromEntries(new FormData(form));
    const all = validateFields(values, register);
    setIssues(Object.fromEntries(Object.entries(all).filter(([name]) => touched.current.has(name))));
    if (register) {
      setLengthMet(validPassword(values.password, true));
      setMatches(Boolean(values.confirm && values.password === values.confirm));
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    // Read the current DOM values, including credentials filled by a password manager.
    const values = Object.fromEntries(new FormData(form));
    const invalid = validateFields(values, register);
    fields.forEach(({ name }) => touched.current.add(name));
    setError("");
    setIssues(invalid);
    if (register) {
      setLengthMet(validPassword(values.password, true));
      setMatches(Boolean(values.confirm && values.password === values.confirm));
    }
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid)?.focus();
      return;
    }

    submitting.current = true;
    setBusy(true);
    try {
      const payload = { email: values.email, password: values.password };
      const result = await api("/api/account", "POST", register
        ? { ...payload, action: "register", name: values.name, language: lang }
        : { ...payload, action: "login", adminLogin: adminMode });
      if (!result.user) throw new Error("authUnavailable");

      const destination = new URL(next, location.origin);
      const requestedLanguage = destination.pathname === "/assistant" && destination.searchParams.get("lang");
      if (requestedLanguage && Object.hasOwn(portalLanguages, requestedLanguage)) {
        setLang(requestedLanguage);
      } else if (result.user.language) {
        setLang(result.user.language);
      }
      location.assign(next);
    } catch (err) {
      const fieldErrors = {
        "Invalid email address.": "email",
        "An account already exists for this email.": "email",
        [passwordRuleError]: "password",
      };
      const field = Object.hasOwn(fieldErrors, err.message) && fieldErrors[err.message];
      if (field && err.status < 500) {
        setIssues({ [field]: err.message === passwordRuleError ? (register ? "passHint" : "authPasswordMax") : err.message });
      } else if (err.status === 401) {
        setError("Invalid email or password.");
      } else if (err.status === 403 && adminMode) {
        setError("This account does not have Admin access.");
      } else {
        setError(!err.status && err.message === "offline" ? "authConnection" : "authUnavailable");
      }
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <main className="portal-auth">
      <div className="portal-auth-layout">
        <section className="auth-form-panel" aria-labelledby="auth-title">
          <div className="auth-form-content">
            <header>
              {adminMode && <span className="auth-admin-label"><ShieldUser size={17} aria-hidden="true" />{w("authAdminAccess")}</span>}
              <h1 id="auth-title">{w(adminMode ? "authAdminTitle" : register ? "join" : "welcome")}</h1>
              <p>{w(adminMode ? "authAdminIntro" : register ? "authRegisterIntro" : "authLoginIntro")}</p>
            </header>
            <form onSubmit={submit} noValidate aria-busy={busy}
              onBlur={(event) => {
                touched.current.add(event.target.name);
                validate(event.currentTarget, event.target.name);
              }}
              onInput={(event) => validate(event.currentTarget, event.target.name)}>
              {fields.map(({ name, ...options }) => {
                const issue = issues[name];
                const hint = register && name === "password";
                const confirmation = register && name === "confirm" && matches;
                const feedback = issue || hint || confirmation;
                const feedbackStyle = issue ? "auth-field-error" : (lengthMet && hint) || confirmation ? "auth-field-met" : undefined;
                return (
                  <div className="auth-field" key={name}>
                    <Field id={"auth-" + name} label={w(name)} name={name} required disabled={busy}
                      aria-invalid={issue ? true : undefined} aria-describedby={feedback ? "auth-feedback-" + name : undefined}
                      visibilityLabels={name === "confirm" ? [w("authShowConfirm"), w("authHideConfirm")] : undefined}
                      {...options} />
                    {feedback && (
                      <small id={"auth-feedback-" + name} className={feedbackStyle}
                        role={issue ? "alert" : undefined} aria-live={issue ? undefined : "polite"}>
                        {issue ? formatLimits(w(issue)) : hint
                          ? <>{lengthMet && <Check size={15} aria-hidden="true" />}{formatLimits(w("passHint"))}{lengthMet && " " + w("authLengthMet")}</>
                          : <><Check size={15} aria-hidden="true" />{w("authMatch")}</>}
                      </small>
                    )}
                  </div>
                );
              })}
              <Notice error={error} />
              <button type="submit" className="portal-primary" disabled={busy}>
                {w(buttonLabel)}{!busy && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>
            <span className="sr-only" role="status">{busy ? w(buttonLabel) : ""}</span>
            <div className="auth-account-links">
              {adminMode ? (
                <Link href="/login">{w("authRegularSignIn")}</Link>
              ) : (
                <p>
                  {w(register ? "authExisting" : "authNew")}{" "}
                  <Link href={(register ? "/login" : "/register") + nextQuery}>{w(register ? "login" : "register")}</Link>
                </p>
              )}
              {!register && !adminMode && <Link href="/login?next=%2Fadmin">{w("authAdminAccess")}</Link>}
            </div>
            <p className="auth-privacy">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{w("authPrivacy")}{" "}<Link href="/privacy">{w("privacyLink")}</Link></span>
            </p>
          </div>
        </section>
        <WorkspaceIntro register={register} w={w} />
      </div>
    </main>
  );
}
