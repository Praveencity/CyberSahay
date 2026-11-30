"use client";

import { useState } from "react";
import Link from "next/link";
import { api, Notice, useResource } from "./portal/shared";
import { label } from "../lib/workflow";
import { summaryOptions } from "../config/feed";

export default function FeedSharing({ complaint, lang, t }) {
  const url = "/api/complaints/" + encodeURIComponent(complaint.id) + "/share";
  const resource = useResource(url);
  const post = resource.data?.post;
  const [topic, setTopic] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const options = summaryOptions(complaint.category);
  async function share() {
    setBusy(true);
    setError("");
    try {
      // An existing post can be withdrawn. A new one uses the selected preset summary.
      const result = post
        ? await api(url, "DELETE")
        : await api(url, "POST", { topic, version: complaint.version });
      resource.setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="portal-card feed-sharing">
    <h2>{t("Community feed", "सामुदायिक फ़ीड", "ਭਾਈਚਾਰਕ ਫੀਡ")}</h2>
    <p>{t("Anyone can see the complaint type, selected summary and sharing date.", "कोई भी शिकायत का प्रकार, चुना गया सारांश और साझा करने की तारीख देख सकता है।", "ਕੋਈ ਵੀ ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ, ਚੁਣਿਆ ਸਾਰ ਅਤੇ ਸਾਂਝਾ ਕਰਨ ਦੀ ਤਾਰੀਖ ਵੇਖ ਸਕਦਾ ਹੈ।")}</p>
    <Notice error={resource.error || error} onRetry={resource.error ? resource.reload : undefined}/>
    {resource.data && <>
      <strong>{label(post?.category || complaint.category, lang)}</strong>
      {post ? <p role="status">{post.topic}</p> : <label className="portal-field">Public summary
        <select value={topic} onChange={e => setTopic(e.target.value)}>
          <option value="">Choose a summary that fits your report</option>
          {options.map(value => <option key={value}>{value}</option>)}
        </select>
      </label>}
      <div className="portal-actions"><button className="portal-secondary" disabled={busy || (!post && (!options.includes(topic) || !complaint.answers.description))} onClick={share}>
        {post ? "Remove from feed" : "Share anonymously"}
      </button><Link href="/awareness?view=feed">View community feed</Link></div>
    </>}
  </section>;
}
