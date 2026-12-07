"use client";
import { portalLanguages } from "@/config/languages";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { accountLimits } from "@/lib/account-validation";
import { roleLabelKeys } from "@/locales/portal";
import { api, loginPath } from "@/lib/api";
import { useResource } from "@/hooks/useResource";
import { useText } from "@/hooks/useText";
import {
  Field,
  Notice,
  Workspace,
} from "../ui/PortalUI";

// Manage the signed-in account, including language and password settings.
export function Profile() {
  const router = useRouter();
  const { w: text, setLang } = useText();
  const resource = useResource("/api/account");
  const user = resource.data?.user;
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  // Wait for the account check before redirecting a signed-out visitor.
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
        // Apply the saved preference through the site's language provider.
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
              maxLength={accountLimits.name}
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
              minLength={accountLimits.passwordMin}
              maxLength={accountLimits.passwordMax}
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
