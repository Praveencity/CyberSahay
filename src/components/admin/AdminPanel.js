"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { validEmail } from "@/lib/account-validation";
import { useText } from "@/hooks/useText";
import { roleLabelKeys } from "@/locales/portal";
import { Field, Notice } from "../ui/PortalUI";
import AdminFeed from "./AdminFeed";

const ACCOUNTS_API_URL = "/api/admin/accounts";

export default function AdminPanel() {
  const { w, t } = useText();
  const [emailInput, setEmailInput] = useState("");
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const isLoading = isLookingUp || isSavingRole;
  const hasRoleChange = Boolean(
    selectedAccount &&
      selectedRole &&
      selectedRole !== selectedAccount.role
  );

  // Clear stale feedback when searching for a different email address.
  function handleEmailChange(event) {
    setEmailInput(event.target.value);
    setSelectedAccount(null);
    setSelectedRole("");
    setError("");
    setSuccessMessage("");
  }

  // Look up a Member or Guide editor account first so role saves include its expected current role.
  async function handleAccountLookup(event) {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    const normalizedEmail = validEmail(emailInput);
    if (!normalizedEmail) {
      setSelectedAccount(null);
      setSelectedRole("");
      setSuccessMessage("");
      setError("Invalid email address.");
      return;
    }

    setSelectedAccount(null);
    setSelectedRole("");
    setIsLookingUp(true);
    setError("");
    setSuccessMessage("");

    try {
      const result = await api(ACCOUNTS_API_URL, "POST", {
        email: normalizedEmail,
      });

      if (!result || !result.account || !result.account.id) {
        setError("offline");
        return;
      }

      setSelectedAccount(result.account);
      setSelectedRole(result.account.role);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLookingUp(false);
    }
  }

  // Save the updated role using optimistic concurrency against the last loaded role.
  async function handleRoleUpdate(event) {
    event.preventDefault();
    if (isLoading || !selectedAccount || selectedRole === selectedAccount.role) {
      return;
    }

    setIsSavingRole(true);
    setError("");
    setSuccessMessage("");

    try {
      const result = await api(ACCOUNTS_API_URL, "PATCH", {
        id: selectedAccount.id,
        currentRole: selectedAccount.role,
        role: selectedRole,
      });

      if (!result || !result.role) {
        setError("offline");
        return;
      }

      setSelectedAccount({
        ...selectedAccount,
        role: result.role,
      });
      setSelectedRole(result.role);
      setSuccessMessage("saved");
    } catch (err) {
      // Stale role state or lost permission requires looking up the account again.
      if (err.status === 409 || err.status === 403) {
        setSelectedAccount(null);
        setSelectedRole("");
      }
      setError(err.message);
    } finally {
      setIsSavingRole(false);
    }
  }

  const currentRoleLabel = selectedAccount
    ? w(roleLabelKeys[selectedAccount.role] || "memberRole")
    : "";
  const nextRoleLabel = selectedRole
    ? w(roleLabelKeys[selectedRole] || "memberRole")
    : "";

  let statusText = "";
  if (isLookingUp) {
    statusText = t(
      "Looking up account...",
      "खाता खोजा जा रहा है...",
      "ਖਾਤਾ ਲੱਭਿਆ ਜਾ ਰਿਹਾ ਹੈ...",
      "Account khoja ja raha hai..."
    );
  } else if (isSavingRole) {
    statusText = w("loading");
  } else if (successMessage) {
    statusText = w(successMessage);
  } else if (selectedAccount) {
    statusText = t(
      `Loaded ${selectedAccount.email} (${currentRoleLabel}).`,
      `${selectedAccount.email} (${currentRoleLabel}) लोड हुआ।`,
      `${selectedAccount.email} (${currentRoleLabel}) ਲੋਡ ਹੋਇਆ।`,
      `${selectedAccount.email} (${currentRoleLabel}) load hua.`
    );
  }

  return (
    <main className="editorial">
      <h1>{w("adminDashboard")}</h1>

      <div className="portal-actions">
        <a className="portal-primary" href="#admin-roles-title">{w("manageRoles")}</a>
        <a className="portal-secondary" href="#admin-feed-title">{w("adminPublishPost")}</a>
        <Link className="portal-secondary" href="/profile">{w("profile")}</Link>
      </div>

      <section className="stack" aria-labelledby="admin-roles-title">
        <h2 id="admin-roles-title" tabIndex={-1}>{w("manageRoles")}</h2>
        <p>{w("roleLookupHelp")}</p>

        <form className="card stack" onSubmit={handleAccountLookup}>
          <Field
            label={w("email")}
            name="email"
            type="email"
            value={emailInput}
            onChange={handleEmailChange}
            maxLength={254}
            required
            disabled={isLoading}
          />

          <div className="portal-actions">
            <button
              className="portal-primary"
              type="submit"
              disabled={isLoading}
            >
              {w("findAccount")}
            </button>
          </div>
        </form>

        {selectedAccount && (
          <form className="card stack" onSubmit={handleRoleUpdate}>
            <Field
              label={w("name")}
              value={selectedAccount.name}
              readOnly
            />

            <Field
              label={w("email")}
              value={selectedAccount.email}
              readOnly
            />

            <label className="portal-field">
              {w("access")}
              <select
                value={selectedRole}
                onChange={(event) => {
                  setSelectedRole(event.target.value);
                  setError("");
                  setSuccessMessage("");
                }}
                disabled={isLoading}
              >
                <option value="MEMBER">{w(roleLabelKeys.MEMBER)}</option>
                <option value="EDITOR">{w(roleLabelKeys.EDITOR)}</option>
              </select>
            </label>

            {hasRoleChange && (
              <p className="portal-safety-tip">
                {t(
                  `Confirm update: change ${selectedAccount.email} from ${currentRoleLabel} to ${nextRoleLabel}.`,
                  `पुष्टि करें: ${selectedAccount.email} की भूमिका ${currentRoleLabel} से ${nextRoleLabel} करें।`,
                  `ਪੁਸ਼ਟੀ ਕਰੋ: ${selectedAccount.email} ਦੀ ਭੂਮਿਕਾ ${currentRoleLabel} ਤੋਂ ${nextRoleLabel} ਕਰੋ।`,
                  `Confirm karein: ${selectedAccount.email} ka role ${currentRoleLabel} se ${nextRoleLabel} karein.`
                )}
              </p>
            )}

            <div className="portal-actions">
              <button
                className="portal-primary"
                type="submit"
                disabled={isLoading || !hasRoleChange}
              >
                {w("saveRole")}
              </button>
            </div>
          </form>
        )}

        <Notice error={error} />
        <p role="status">{statusText}</p>
      </section>

      <AdminFeed />
    </main>
  );
}
