"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, ChevronUp, ChevronDown, Search, ShieldCheck, UsersRound } from "lucide-react";
import { useLanguage } from "@/components/layout/LanguageProvider";
import { categories, label } from "@/lib/complaints/workflow";
import { feedTypes } from "@/config/feed";
import { guideGroups } from "@/config/awareness";
import "./feed.css";

// Upvote/downvote buttons for one feed post.
// Workflow: Clicking a vote sends PUT /api/feed/[id]/vote and updates the post counts.
function PostVotes({ post, canVote, onVote, t }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const login = "/login?next=" + encodeURIComponent("/awareness?view=feed");

  async function cast(value) {
    if (busy) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      // Clicking the already-selected vote clears it (sends 0).
      const newVote = post.myVote === value ? 0 : value;
      const response = await fetch("/api/feed/" + post.id + "/vote", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: newVote }),
      });

      if (response.status === 401) {
        router.push(login);
        return;
      }
      if (!response.ok) {
        throw new Error();
      }

      onVote(post.id, await response.json());
    } catch {
      setError(
        t(
          "Could not save your vote. Try again.",
          "वोट सहेजा नहीं गया। फिर कोशिश करें।",
          "ਵੋਟ ਸਾਂਭੀ ਨਹੀਂ ਗਈ। ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const options = [
    [1, ChevronUp, t("Upvote", "समर्थन में वोट", "ਸਮਰਥਨ ਵਿੱਚ ਵੋਟ"), post.upvotes],
    [-1, ChevronDown, t("Downvote", "विरोध में वोट", "ਵਿਰੋਧ ਵਿੱਚ ਵੋਟ"), post.downvotes],
  ];

  return (
    <>
      <div className="feed-votes">
        {options.map(([value, Icon, name, count]) => {
          const contents = (
            <>
              <Icon size={18} aria-hidden="true" />
              {name} <strong>{count}</strong>
            </>
          );

          if (canVote) {
            return (
              <button
                type="button"
                key={value}
                disabled={busy}
                aria-pressed={post.myVote === value}
                onClick={() => cast(value)}
              >
                {contents}
              </button>
            );
          }

          return (
            <Link
              key={value}
              href={login}
              title={t("Sign in to vote", "वोट देने के लिए लॉग इन करें", "ਵੋਟ ਦੇਣ ਲਈ ਲਾਗ ਇਨ ਕਰੋ")}
            >
              {contents}
            </Link>
          );
        })}
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

// Loads and renders filtered feed posts from GET /api/feed with cursor pagination.
function Results({ type, query, lang, t }) {
  const [pages, setPages] = useState([null]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const cursor = pages.at(-1);

  useEffect(() => {
    // Cancel requests from the previous query or page when this effect is replaced.
    const stop = new AbortController();
    const params = new URLSearchParams({ type, q: query });
    if (cursor) {
      params.set("before", cursor);
    }

    async function load() {
      try {
        const response = await fetch("/api/feed?" + params, {
          cache: "no-store",
          signal: stop.signal,
        });
        if (!response.ok) {
          throw new Error();
        }
        const data = await response.json();
        if (stop.signal.aborted) {
          return;
        }
        setResult(data);
        setError(false);
      } catch {
        if (!stop.signal.aborted) {
          setError(true);
        }
      }
    }

    // Small debounce when typing in search; immediate load otherwise.
    const delay = setTimeout(load, query ? 180 : 0);
    window.addEventListener("focus", load);

    return () => {
      clearTimeout(delay);
      stop.abort();
      window.removeEventListener("focus", load);
    };
  }, [cursor, query, type, revision]);

  function onVote(id, votes) {
    setResult((previous) => {
      if (!previous) {
        return previous;
      }
      return {
        ...previous,
        posts: previous.posts.map((post) => (post.id === id ? { ...post, ...votes } : post)),
      };
    });
    // Refresh the current page after applying the returned vote counts.
    setRevision((value) => value + 1);
  }

  function turn(next) {
    setResult(null);
    setPages(next);
  }

  if (error) {
    return (
      <p role="alert">
        The feed could not load.{" "}
        <button onClick={() => setRevision(revision + 1)}>Try again</button>
      </p>
    );
  }

  if (!result) {
    return (
      <p role="status">
        {t("Loading reports…", "रिपोर्ट लोड हो रही हैं…", "ਰਿਪੋਰਟਾਂ ਲੋਡ ਹੋ ਰਹੀਆਂ ਹਨ…")}
      </p>
    );
  }

  return (
    <>
      {result.posts.length === 0 && (
        <div className="feed-empty" role="status">
          <h2>{type || query ? "No matching reports" : "No shared reports yet"}</h2>
          <p>
            {type || query
              ? "Try a different complaint type or search term."
              : "People can share an anonymous summary from their complaint review."}
          </p>
          {!type && !query && <Link href="/complaints">My complaints</Link>}
        </div>
      )}

      {result.posts.map((post) => {
        const slug = feedTypes[post.category][0];
        const topic = guideGroups[slug] || "accounts";
        const isAdminPost = post.source === "admin";
        return (
          <article className="feed-post" data-topic={topic} key={post.id}>
            <header>
              <span className={isAdminPost ? "feed-source feed-source-admin" : "feed-source"}>
                {isAdminPost ? (
                  <ShieldCheck size={16} aria-hidden="true" />
                ) : (
                  <UsersRound size={16} aria-hidden="true" />
                )}
                {isAdminPost
                  ? t("Admin awareness post", "प्रशासक की जागरूकता पोस्ट", "ਪ੍ਰਬੰਧਕ ਦੀ ਜਾਗਰੂਕਤਾ ਪੋਸਟ")
                  : t("Anonymous report", "गुमनाम रिपोर्ट", "ਗੁਮਨਾਮ ਰਿਪੋਰਟ")}
              </span>
              <time dateTime={post.sharedAt.slice(0, 10)}>
                {new Intl.DateTimeFormat(lang, {
                  dateStyle: "medium",
                  timeZone: "Asia/Kolkata",
                }).format(new Date(post.sharedAt))}
              </time>
            </header>

            <h3>{label(post.category, lang)}</h3>
            <p dir="auto">{post.topic}</p>

            <Link href={`/awareness/${slug}?lang=${lang}`}>
              <BookOpen size={16} aria-hidden="true" />{" "}
              {t("Read related guide", "संबंधित मार्गदर्शिका पढ़ें", "ਸਬੰਧਤ ਗਾਈਡ ਪੜ੍ਹੋ")}
            </Link>

            <PostVotes post={post} canVote={result.canVote} onVote={onVote} t={t} />
          </article>
        );
      })}

      <div className="feed-pages">
        {pages.length > 1 && (
          <button onClick={() => turn(pages.slice(0, -1))}>Newer reports</button>
        )}
        {result.next && (
          <button onClick={() => turn([...pages, result.next])}>Older reports</button>
        )}
      </div>
    </>
  );
}

// Public community feed showing shared anonymous complaint summaries and admin posts.
export default function CommunityFeed() {
  const { lang, t } = useLanguage();
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");

  return (
    <section className="community-feed" aria-labelledby="feed-title" lang={lang}>
      <h2 id="feed-title">{t("Community feed", "सामुदायिक फ़ीड", "ਭਾਈਚਾਰਕ ਫੀਡ")}</h2>
      <p>
        {t(
          "Read anonymous community reports and awareness posts from CyberSahay admins.",
          "समुदाय की गुमनाम रिपोर्ट और CyberSahay प्रशासकों की जागरूकता पोस्ट पढ़ें।",
          "ਭਾਈਚਾਰੇ ਦੀਆਂ ਗੁਮਨਾਮ ਰਿਪੋਰਟਾਂ ਅਤੇ CyberSahay ਪ੍ਰਬੰਧਕਾਂ ਦੀਆਂ ਜਾਗਰੂਕਤਾ ਪੋਸਟਾਂ ਪੜ੍ਹੋ।",
        )}
      </p>

      <p className="feed-disclosure">{t(
        "Community reports are unverified accounts shared by members. Official reporting happens through the authorities.",
        "सदस्य अपने अनुभव साझा करते हैं। इनका स्वतंत्र सत्यापन नहीं हुआ है। आधिकारिक रिपोर्ट संबंधित प्राधिकरण के पास दर्ज होती है।",
        "ਭਾਈਚਾਰੇ ਦੇ ਮੈਂਬਰ ਆਪਣੇ ਤਜਰਬੇ ਸਾਂਝੇ ਕਰਦੇ ਹਨ। ਇਨ੍ਹਾਂ ਦੀ ਸੁਤੰਤਰ ਪੁਸ਼ਟੀ ਨਹੀਂ ਹੋਈ ਹੈ। ਅਧਿਕਾਰਤ ਰਿਪੋਰਟ ਸਬੰਧਤ ਅਧਿਕਾਰੀਆਂ ਕੋਲ ਦਰਜ ਹੁੰਦੀ ਹੈ।",
      )}</p>

      <div className="feed-controls" role="search">
        <label>
          {t("Search reports", "रिपोर्ट खोजें", "ਰਿਪੋਰਟਾਂ ਖੋਜੋ")}
          <span>
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              maxLength={100}
              placeholder={t("Try phishing or UPI", "फ़िशिंग या UPI खोजें", "ਫਿਸ਼ਿੰਗ ਜਾਂ UPI ਲੱਭੋ")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </span>
        </label>

        <label>
          {t("Complaint type", "शिकायत का प्रकार", "ਸ਼ਿਕਾਇਤ ਦੀ ਕਿਸਮ")}
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">{t("All types", "सभी प्रकार", "ਸਾਰੀਆਂ ਕਿਸਮਾਂ")}</option>
            {categories.map((id) => (
              <option key={id} value={id}>
                {label(id, lang)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <Results
        key={JSON.stringify([type, query.trim()])}
        type={type}
        query={query.trim()}
        lang={lang}
        t={t}
      />
    </section>
  );
}
