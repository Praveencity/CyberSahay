"use client";

import { useState } from "react";
import Link from "next/link";
import { categories, label } from "@/lib/complaints/workflow";
import { api } from "@/lib/api";
import { useText } from "@/hooks/useText";
import { Notice } from "../ui/PortalUI";

// Admin form to publish a general cyber awareness post to the public community feed.
// Workflow: Reads category + topic from the form -> sends POST /api/admin/feed -> resets form.
export default function AdminFeed() {
  const { lang, t } = useText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [published, setPublished] = useState(false);

  async function publish(event) {
    event.preventDefault();
    if (busy) {
      return;
    }

    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setPublished(false);

    try {
      const post = Object.fromEntries(new FormData(form));
      await api("/api/admin/feed", "POST", post);
      form.reset();
      setPublished(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="admin-feed-title">
      <h2 id="admin-feed-title">
        {t("Publish an awareness post", "जागरूकता पोस्ट प्रकाशित करें", "ਜਾਗਰੂਕਤਾ ਪੋਸਟ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ")}
      </h2>
      <p>
        {t(
          "Anyone can read this post. Share general guidance and leave out personal details.",
          "यह पोस्ट सभी पढ़ सकते हैं। सामान्य सलाह दें और निजी विवरण हटा दें।",
          "ਇਹ ਪੋਸਟ ਹਰ ਕੋਈ ਪੜ੍ਹ ਸਕਦਾ ਹੈ। ਆਮ ਸਲਾਹ ਦਿਓ ਅਤੇ ਨਿੱਜੀ ਵੇਰਵੇ ਛੱਡ ਦਿਓ।",
        )}
      </p>

      <form className="card stack" onSubmit={publish}>
        <label className="portal-field">
          {t("Complaint type", "शिकायत का प्रकार", "ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ")}
          <select name="category" required defaultValue="" disabled={busy}>
            <option value="" disabled>
              {t("Choose a type", "प्रकार चुनें", "ਕਿਸਮ ਚੁਣੋ")}
            </option>
            {categories.map((id) => (
              <option key={id} value={id}>
                {label(id, lang)}
              </option>
            ))}
          </select>
        </label>

        <label className="portal-field">
          {t("Post text", "पोस्ट का पाठ", "ਪੋਸਟ ਦਾ ਪਾਠ")}
          <textarea name="topic" rows={4} required maxLength={1200} disabled={busy} />
        </label>

        <div className="portal-actions">
          <button className="portal-primary" disabled={busy}>
            {t("Publish to feed", "फ़ीड में प्रकाशित करें", "ਫੀਡ ਵਿੱਚ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ")}
          </button>
          <Link href="/awareness?view=feed">
            {t("View community feed", "सामुदायिक फ़ीड देखें", "ਭਾਈਚਾਰਕ ਫੀਡ ਵੇਖੋ")}
          </Link>
        </div>
      </form>

      <Notice error={error} />
      {published && (
        <p role="status">
          {t(
            "Published to the community feed.",
            "सामुदायिक फ़ीड में प्रकाशित हुआ।",
            "ਭਾਈਚਾਰਕ ਫੀਡ ਵਿੱਚ ਪ੍ਰਕਾਸ਼ਿਤ ਹੋਇਆ।",
          )}
        </p>
      )}
    </section>
  );
}
