"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  FileText,
  Languages,
  ShieldCheck,
  ShieldUser,
} from "lucide-react";
import { Field, Notice } from "@/components/ui/PortalUI";
import { portalLanguages } from "@/config/languages";
import { useText } from "@/hooks/useText";
import {
  accountLimits,
  passwordRuleError,
  validAccountName,
  validEmail,
  validPassword,
} from "@/lib/account-validation";
import { api } from "@/lib/api";
import "./auth.css";

const BENEFITS = [
  [Languages, "authBenefitLanguage"],
  [FileText, "authBenefitDrafts"],
  [ClipboardCheck, "authBenefitReview"],
];

const SIGN_IN_FIELDS = [
  { name: "email", type: "email", autoComplete: "username", maxLength: accountLimits.email },
  {
    name: "password",
    type: "password",
    autoComplete: "current-password",
    maxLength: accountLimits.passwordMax,
  },
];

// Reuse the sign-in fields with autocomplete settings for creating credentials.
const REGISTER_FIELDS = [
  { name: "name", autoComplete: "name", maxLength: accountLimits.name },
  { ...SIGN_IN_FIELDS[0], autoComplete: "email" },
  {
    ...SIGN_IN_FIELDS[1],
    autoComplete: "new-password",
    minLength: accountLimits.passwordMin,
  },
  {
    name: "confirm",
    type: "password",
    autoComplete: "new-password",
    maxLength: accountLimits.passwordMax,
  },
];

function validateFields(values, isRegister) {
  const issues = {};

  if (isRegister && !validAccountName(values.name)) {
    issues.name = "authNameError";
  }

  if (!values.email) {
    issues.email = "authEmailRequired";
  } else if (!validEmail(values.email)) {
    issues.email = "Invalid email address.";
  }

  // Apply the new-password minimum only at registration so older passwords still work at sign-in.
  if (!values.password) {
    issues.password = "authPasswordRequired";
  } else if (!validPassword(values.password, isRegister)) {
    issues.password = isRegister ? "passHint" : "authPasswordMax";
  }

  if (isRegister) {
    if (!values.confirm) {
      issues.confirm = "authConfirmRequired";
    } else if (values.password !== values.confirm) {
      issues.confirm = "mismatch";
    }
  }

  return issues;
}

function formatLimits(copy) {
  return copy
    .replace("{min}", accountLimits.passwordMin)
    .replace("{max}", accountLimits.passwordMax)
    .replace("{name}", accountLimits.name);
}

function getAuthHeaderKeys(isAdminMode, isRegister) {
  if (isAdminMode) {
    return { titleKey: "authAdminTitle", introKey: "authAdminIntro" };
  }
  if (isRegister) {
    return { titleKey: "join", introKey: "authRegisterIntro" };
  }
  return { titleKey: "welcome", introKey: "authLoginIntro" };
}

function getButtonLabelKey(isBusy, isRegister) {
  if (isBusy) {
    return isRegister ? "authCreating" : "authSigningIn";
  }
  return isRegister ? "register" : "login";
}

function WorkspaceIntro({ register, w }) {
  return (
    <aside className="auth-overview" aria-labelledby="auth-workspace-title">
      <div className="auth-brand">
        <ShieldCheck size={20} aria-hidden="true" />
        CyberSahay
      </div>
      <h2 id="auth-workspace-title">{w(register ? "authRegisterPanel" : "authLoginPanel")}</h2>
      <p>{w("authPanelIntro")}</p>
      <ul role="list">
        {BENEFITS.map(([Icon, labelKey]) => (
          <li key={labelKey}>
            <Icon size={17} aria-hidden="true" />
            {w(labelKey)}
          </li>
        ))}
      </ul>
    </aside>
  );
}

export default function Auth({ register = false, returnPath }) {
  const { w, lang, setLang } = useText();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState({});
  const [lengthMet, setLengthMet] = useState(false);
  const [passwordsMatch, setPasswordsMatch] = useState(false);

  const touchedRef = useRef(new Set());
  // Block a second submission even before React renders the disabled button.
  const submittingRef = useRef(false);

  const isAdminMode = !register && returnPath === "/admin";
  // Registration for visitors arriving from Admin leads to the member dashboard.
  const nextPath = register && returnPath === "/admin" ? "/dashboard" : returnPath;
  const nextQuery = nextPath === "/dashboard" ? "" : `?next=${encodeURIComponent(nextPath)}`;
  const fields = register ? REGISTER_FIELDS : SIGN_IN_FIELDS;

  const { titleKey, introKey } = getAuthHeaderKeys(isAdminMode, register);
  const buttonLabelKey = getButtonLabelKey(isBusy, register);

  function validateFormField(form, fieldName) {
    if (!fields.some(({ name }) => name === fieldName)) {
      return;
    }

    const values = Object.fromEntries(new FormData(form));
    const allIssues = validateFields(values, register);
    // During field edits, show errors only for fields the user has interacted with.
    const touchedIssues = {};

    for (const [name, message] of Object.entries(allIssues)) {
      if (touchedRef.current.has(name)) {
        touchedIssues[name] = message;
      }
    }
    setIssues(touchedIssues);

    if (register) {
      setLengthMet(validPassword(values.password, true));
      setPasswordsMatch(Boolean(values.confirm && values.password === values.confirm));
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) {
      return;
    }

    const form = event.currentTarget;
    // Read the current DOM values, including credentials filled by a password manager.
    const values = Object.fromEntries(new FormData(form));
    const validationIssues = validateFields(values, register);

    // A submit attempt reveals validation feedback for every field.
    fields.forEach(({ name }) => touchedRef.current.add(name));
    setError("");
    setIssues(validationIssues);

    if (register) {
      setLengthMet(validPassword(values.password, true));
      setPasswordsMatch(Boolean(values.confirm && values.password === values.confirm));
    }

    const firstInvalidField = Object.keys(validationIssues)[0];
    if (firstInvalidField) {
      form.elements.namedItem(firstInvalidField)?.focus();
      return;
    }

    submittingRef.current = true;
    setIsBusy(true);

    try {
      const credentials = { email: values.email, password: values.password };
      // Send only the fields the account API needs. Password confirmation stays in the form.
      const payload = register
        ? { ...credentials, action: "register", name: values.name, language: lang }
        : { ...credentials, action: "login", adminLogin: isAdminMode };

      const result = await api("/api/account", "POST", payload);
      if (!result.user) {
        throw new Error("authUnavailable");
      }

      const destination = new URL(nextPath, location.origin);
      // An explicit language in the assistant link takes priority over the account preference.
      const requestedLanguage =
        destination.pathname === "/assistant" && destination.searchParams.get("lang");

      if (requestedLanguage && Object.hasOwn(portalLanguages, requestedLanguage)) {
        setLang(requestedLanguage);
      } else if (result.user.language) {
        setLang(result.user.language);
      }

      location.assign(nextPath);
    } catch (err) {
      // Route account API errors to their input when the user can correct a specific field.
      const fieldErrorMap = {
        "Invalid email address.": "email",
        "An account already exists for this email.": "email",
        [passwordRuleError]: "password",
      };
      const mappedField = Object.hasOwn(fieldErrorMap, err.message) && fieldErrorMap[err.message];

      if (mappedField && err.status < 500) {
        let issueText = err.message;
        if (err.message === passwordRuleError) {
          issueText = register ? "passHint" : "authPasswordMax";
        }
        setIssues({ [mappedField]: issueText });
      } else if (err.status === 401) {
        setError("Invalid email or password.");
      } else if (err.status === 403 && isAdminMode) {
        setError("This account does not have Admin access.");
      } else {
        const isOffline = !err.status && err.message === "offline";
        setError(isOffline ? "authConnection" : "authUnavailable");
      }

      submittingRef.current = false;
      setIsBusy(false);
    }
  }

  return (
    <main className="portal-auth">
      <div className="portal-auth-layout">
        <section className="auth-form-panel" aria-labelledby="auth-title">
          <div className="auth-form-content">
            <header>
              {isAdminMode && (
                <span className="auth-admin-label">
                  <ShieldUser size={17} aria-hidden="true" />
                  {w("authAdminAccess")}
                </span>
              )}
              <h1 id="auth-title">{w(titleKey)}</h1>
              <p>{w(introKey)}</p>
            </header>

            {/* Use the form handlers to show localized feedback and focus the first invalid field. */}
            <form
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isBusy}
              onBlur={(event) => {
                touchedRef.current.add(event.target.name);
                validateFormField(event.currentTarget, event.target.name);
              }}
              onInput={(event) => validateFormField(event.currentTarget, event.target.name)}
            >
              {fields.map(({ name, ...options }) => {
                const issue = issues[name];
                const isPasswordHint = register && name === "password";
                const isConfirmMet = register && name === "confirm" && passwordsMatch;
                const hasFeedback = Boolean(issue || isPasswordHint || isConfirmMet);

                let feedbackClass;
                if (issue) {
                  feedbackClass = "auth-field-error";
                } else if ((lengthMet && isPasswordHint) || isConfirmMet) {
                  feedbackClass = "auth-field-met";
                }

                let feedbackContent = null;
                if (issue) {
                  feedbackContent = formatLimits(w(issue));
                } else if (isPasswordHint) {
                  feedbackContent = (
                    <>
                      {lengthMet && <Check size={15} aria-hidden="true" />}
                      {formatLimits(w("passHint"))}
                      {lengthMet && ` ${w("authLengthMet")}`}
                    </>
                  );
                } else if (isConfirmMet) {
                  feedbackContent = (
                    <>
                      <Check size={15} aria-hidden="true" />
                      {w("authMatch")}
                    </>
                  );
                }

                return (
                  <div className="auth-field" key={name}>
                    <Field
                      id={`auth-${name}`}
                      label={w(name)}
                      name={name}
                      required
                      disabled={isBusy}
                      aria-invalid={issue ? true : undefined}
                      aria-describedby={hasFeedback ? `auth-feedback-${name}` : undefined}
                      visibilityLabels={
                        name === "confirm"
                          ? [w("authShowConfirm"), w("authHideConfirm")]
                          : undefined
                      }
                      {...options}
                    />
                    {hasFeedback && (
                      <small
                        id={`auth-feedback-${name}`}
                        className={feedbackClass}
                        role={issue ? "alert" : undefined}
                        aria-live={issue ? undefined : "polite"}
                      >
                        {feedbackContent}
                      </small>
                    )}
                  </div>
                );
              })}

              <Notice error={error} />

              <button type="submit" className="portal-primary" disabled={isBusy}>
                {w(buttonLabelKey)}
                {!isBusy && <ArrowRight size={18} aria-hidden="true" />}
              </button>
            </form>

            <span className="sr-only" role="status">
              {isBusy ? w(buttonLabelKey) : ""}
            </span>

            <div className="auth-account-links">
              {isAdminMode ? (
                <Link href="/login">{w("authRegularSignIn")}</Link>
              ) : (
                <p>
                  {w(register ? "authExisting" : "authNew")}{" "}
                  <Link href={(register ? "/login" : "/register") + nextQuery}>
                    {w(register ? "login" : "register")}
                  </Link>
                </p>
              )}
              {!register && !isAdminMode && (
                <Link href="/login?next=%2Fadmin">{w("authAdminAccess")}</Link>
              )}
            </div>

            <p className="auth-privacy">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>
                {w("authPrivacy")} <Link href="/privacy">{w("privacyLink")}</Link>
              </span>
            </p>
          </div>
        </section>

        <WorkspaceIntro register={register} w={w} />
      </div>
    </main>
  );
}
