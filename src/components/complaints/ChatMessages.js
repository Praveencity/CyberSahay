"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ClipboardList, ShieldCheck } from "lucide-react";
import { starters } from "@/config/starters";
import { label, NOT_APPLICABLE, SKIPPED, UNKNOWN } from "@/lib/complaints/workflow";
import { Notice } from "../ui/PortalUI";

const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

// Visual word-by-word reveal for the newest assistant reply.
function IncomingReply({ text }) {
  const words = text.split(/(?<=\s)(?=\S)/u);
  const interval = Math.min(34, 640 / words.length);
  return words.map((word, index) => (
    <span
      className="reply-word"
      key={index}
      style={{ "--word-delay": index * interval + "ms" }}
    >
      {word}
    </span>
  ));
}

// Displays safety notices, scrollable chat transcript, pending reply status, and starter prompts.
export default function ChatMessages({
  category,
  loadingDraft,
  loadError,
  onRetryLoad,
  starting,
  messages,
  newReplyIndex,
  awaitingReply,
  questionInChat,
  lastReply,
  language,
  text,
  canChooseStarter,
  locked,
  onSelectStarter,
  w,
}) {
  const transcriptRef = useRef(null);
  const atLatestRef = useRef(true);
  const [readingHistory, setReadingHistory] = useState(false);

  const messageCount = messages?.length ?? 0;
  const hasMessages = messageCount > 0;

  useEffect(() => {
    const log = transcriptRef.current;
    if (messageCount && atLatestRef.current && log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [messageCount, awaitingReply]);

  useEffect(() => {
    const log = transcriptRef.current;
    const inner = log?.firstElementChild;
    if (!hasMessages || !log || !inner || typeof ResizeObserver === "undefined") {
      return;
    }

    // Keep the transcript pinned to the bottom while a new reply animates in.
    const observer = new ResizeObserver(() => {
      if (atLatestRef.current) {
        log.scrollTop = log.scrollHeight;
        setReadingHistory(false);
      }
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, [hasMessages]);

  function trackTranscriptScroll({ currentTarget: log }) {
    const nearBottom = log.scrollHeight - log.clientHeight - log.scrollTop <= 32;
    atLatestRef.current = nearBottom;
    setReadingHistory(!nearBottom);
  }

  function jumpToLatest() {
    const log = transcriptRef.current;
    if (!log) return;
    log.focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
    atLatestRef.current = true;
    setReadingHistory(false);
  }

  return (
    <>
      <div className="conversation-notices">
        <Notice error={loadError} onRetry={onRetryLoad} />
        {["payment", "investment", "shopping", "job"].includes(category) && (
          <p className="portal-guidance">
            {w("urgent")} <a href="tel:1930">1930</a> ·{" "}
            <a href="https://cybercrime.gov.in">cybercrime.gov.in</a>
          </p>
        )}
        {["blackmail", "harassment"].includes(category) && (
          <p className="portal-guidance">{w("danger")}</p>
        )}
      </div>

      <div className="conversation-message-area">
        <div
          ref={transcriptRef}
          className="conversation-feed"
          role="region"
          aria-label={w("transcript")}
          tabIndex={0}
          onScroll={trackTranscriptScroll}
        >
          <div className="portal-log" role="log" aria-live="polite">
            {loadingDraft ? (
              !loadError && <p role="status">{w("loading")}</p>
            ) : starting ? (
              <div className="chat-introduction">
                <h2>{w("incidentWelcome")}</h2>
                <p>{w("welcomeBody")}</p>
              </div>
            ) : (
              <article className="portal-bubble">
                <span className="sr-only">{w("assistant")}: </span>
                <p>{w("intro")}</p>
              </article>
            )}

            {messages?.map((entry, index) => {
              const mine = entry.role?.toLowerCase() === "user";
              const incoming = !mine && index === newReplyIndex;
              const body = special.includes(entry.text)
                ? label(entry.text, language)
                : entry.text;

              return (
                <article
                  key={entry.id || index}
                  className={"portal-bubble" + (mine ? " mine" : "")}
                >
                  <span className="sr-only">{w(mine ? "you" : "assistant")}: </span>
                  <p id={questionInChat && entry === lastReply ? "current-chat-question" : undefined}>
                    {incoming ? <IncomingReply text={body} /> : body}
                  </p>
                  {!mine && entry.source && <small>{w(entry.source)}</small>}
                </article>
              );
            })}

            {awaitingReply && (
              <div className="portal-bubble reply-pending">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>{w("preparingReply")}</span>
                <span className="typing-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            )}
          </div>
        </div>

        {starting && (
          <aside className="chat-quick-start" aria-labelledby="starter-title">
            <h2 id="starter-title">{w("startWithPrompt")}</h2>
            <div className="chat-starters">
              {starters.map(({ id, topic, Icon, title, prompt }) => (
                <button
                  type="button"
                  key={id}
                  data-topic={topic}
                  aria-pressed={text === w(prompt)}
                  disabled={locked || !canChooseStarter}
                  onClick={() => onSelectStarter(prompt)}
                >
                  <span className="chat-starter-icon">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span>{w(title)}</span>
                </button>
              ))}
            </div>
            <div className="chat-preparation">
              <h3>
                <ClipboardList size={18} aria-hidden="true" />
                {w("keepReady")}
              </h3>
              <p>{w("keepReadyBody")}</p>
            </div>
          </aside>
        )}

        {readingHistory && (
          <button type="button" className="conversation-latest" onClick={jumpToLatest}>
            <ChevronDown size={16} aria-hidden="true" />
            {w("latestMessages")}
          </button>
        )}
      </div>
    </>
  );
}
