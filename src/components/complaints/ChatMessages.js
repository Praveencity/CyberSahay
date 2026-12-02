"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, BookOpen, CircleHelp, Paperclip, PhoneCall, ShieldCheck } from "lucide-react";
import { financialFraudHelpline, nationalCybercrimePortal, trackCybercrimeReport } from "@/config/reporting";
import { starters } from "@/config/starters";
import { label, NOT_APPLICABLE, SKIPPED, UNKNOWN } from "@/lib/complaints/workflow";
import { Notice } from "../ui/PortalUI";

const special = [UNKNOWN, SKIPPED, NOT_APPLICABLE];
const approvedLinks = new Map([
  [nationalCybercrimePortal, nationalCybercrimePortal],
  ["https://www.cybercrime.gov.in", nationalCybercrimePortal],
  ["cybercrime.gov.in", nationalCybercrimePortal],
  ["www.cybercrime.gov.in", nationalCybercrimePortal],
  [trackCybercrimeReport, trackCybercrimeReport],
  ["tel:" + financialFraudHelpline, "tel:" + financialFraudHelpline],
]);

// React renders the model's text as text nodes. Only exact, configured destinations become links.
function inlineText(text) {
  const tokens = /\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|(?:https?:\/\/[^\s<>]+|\b(?:www\.)?cybercrime\.gov\.in\b|tel:1930\b)/gi;
  const parts = [];
  let previous = 0;
  for (const match of text.matchAll(tokens)) {
    parts.push(text.slice(previous, match.index));
    const [raw, caption, target, bold] = match;
    const candidate = (target || raw).replace(/[.,;!?]+$/, "");
    const href = approvedLinks.get(candidate);
    if (href) {
      parts.push(<a href={href} key={match.index}>{caption || candidate}</a>);
      if (!target) parts.push(raw.slice(candidate.length));
    } else if (bold) {
      parts.push(<strong key={match.index}>{bold}</strong>);
    } else {
      parts.push(raw);
    }
    previous = match.index + raw.length;
  }
  parts.push(text.slice(previous));
  return parts;
}

function ReplyText({ text }) {
  const blocks = [];
  for (const line of text.split(/\r?\n/)) {
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    const item = line.match(/^\s*([-*•]|\d+[.)])\s+(.+)$/);
    if (heading) {
      blocks.push({ kind: "heading", lines: [heading[1]] });
    } else if (line.trim()) {
      const kind = item ? (/^\d/.test(item[1]) ? "ol" : "ul") : "p";
      const previous = blocks.at(-1);
      if (previous?.kind === kind && !previous.closed) previous.lines.push(item ? item[2] : line);
      else blocks.push({ kind, lines: [item ? item[2] : line] });
    } else if (blocks.length) {
      blocks.at(-1).closed = true;
    }
  }

  return blocks.map(({ kind, lines }, index) => {
    if (kind === "heading") return <h3 key={index}>{inlineText(lines[0])}</h3>;
    if (kind === "p") return <p key={index}>{inlineText(lines.join("\n"))}</p>;
    const List = kind;
    return <List key={index}>{lines.map((line, i) => <li key={i}>{inlineText(line)}</li>)}</List>;
  });
}

export default function ChatMessages({
  loadingDraft, loadError, onRetryLoad, starting, messages = [], pending, language, text,
  canChooseStarter, locked, onSelectStarter, onReporting, suggestedStarter, suggestions, canSkip, onSend, w,
}) {
  const feed = useRef(null);
  const atLatest = useRef(true);
  const wasPending = useRef(false);
  const [baselineCount, setBaselineCount] = useState(loadingDraft ? null : messages.length);
  const [readingHistory, setReadingHistory] = useState(false);

  if (loadingDraft && baselineCount !== null) {
    setBaselineCount(null);
  } else if (!loadingDraft && baselineCount === null) {
    setBaselineCount(messages.length);
  }

  useLayoutEffect(() => {
    if (pending && !wasPending.current) atLatest.current = true;
    wasPending.current = Boolean(pending);
    if (atLatest.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [messages.length, pending, suggestions?.length, canSkip]);

  function jumpToLatest() {
    const log = feed.current;
    if (!log) return;
    log.focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
    atLatest.current = true;
    setReadingHistory(false);
  }

  function submitSuggestion(value) {
    atLatest.current = true;
    onSend(value);
  }

  function renderMessage(entry, index) {
    const mine = entry.role?.toLowerCase() === "user";
    const body = special.includes(entry.text) ? label(entry.text, language) : entry.text;
    const isNew = Boolean(entry.pending) || (baselineCount !== null && index >= baselineCount);
    return (
      <article key={entry.id || index} className={"chat-message" + (mine ? " mine" : "")}
        data-pending={entry.pending || undefined} data-enter={isNew ? "true" : undefined}>
        <span className="sr-only">{w(mine ? "you" : "assistant")}</span>
        {!mine && <span className="chat-avatar" aria-hidden="true"><ShieldCheck size={17} /></span>}
        <div className="chat-message-content">
          {mine ? (body && <p>{body}</p>) : <ReplyText text={body || ""} />}
          {entry.attachment && <p className="chat-message-file"><Paperclip size={14} aria-hidden="true" />{entry.attachment.name}</p>}
        </div>
      </article>
    );
  }

  return (
    <div className="conversation-message-area">
      <div ref={feed} className="conversation-feed" role="region" aria-label={w("transcript")} tabIndex={0}
        onScroll={({ currentTarget: log }) => {
          const nearBottom = log.scrollHeight - log.clientHeight - log.scrollTop <= 32;
          atLatest.current = nearBottom;
          setReadingHistory(!nearBottom);
        }}>
        <div className={"chat-content" + (starting ? " chat-content-welcome" : "")}>
          <Notice error={loadError} onRetry={onRetryLoad} />
          {loadingDraft && !loadError && <p role="status">{w("loading")}</p>}
          {starting && (
            <div className="chat-introduction">
              <div className="chat-welcome-head">
                <span className="chat-welcome-icon"><ShieldCheck size={22} aria-hidden="true" /></span>
                <h2>{w("incidentWelcome")}</h2>
              </div>
              <p>{w("workspaceWelcome")}</p>
              {suggestedStarter && <p id="guide-starter-suggestion" className="chat-starter-note">{w("guideStarterSuggestion")}</p>}
              <div className="chat-starters">
                {starters.map(({ id, Icon, title, description, prompt }) => (
                  <button
                    key={id}
                    type="button"
                    aria-labelledby={`starter-title-${id}`}
                    aria-describedby={`starter-desc-${id}`}
                    aria-pressed={text === w(prompt)}
                    data-suggested={id === suggestedStarter || undefined}
                    disabled={locked || !canChooseStarter}
                    onClick={() => onSelectStarter(prompt)}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span className="chat-starter-copy">
                      <strong id={`starter-title-${id}`}>{w(title)}</strong>
                      <small id={`starter-desc-${id}`}>{w(description)}</small>
                    </span>
                    <ArrowUpRight size={15} className="chat-starter-arrow" aria-hidden="true" />
                  </button>
                ))}
              </div>
              <div className="chat-welcome-guidance">
                <a href={"tel:" + financialFraudHelpline}>
                  <PhoneCall size={14} aria-hidden="true" />{w("callFinancialHelpline")}
                </a>
                <a href={nationalCybercrimePortal} target="_blank" rel="noopener noreferrer">{w("homeOfficial")}</a>
                {onReporting && (
                  <button type="button" onClick={onReporting}>
                    <BookOpen size={14} aria-hidden="true" />{w("reportingGuide")}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="portal-log" role="log" aria-live="polite">
            {messages.map(renderMessage)}
            {pending && renderMessage({ role: "user", ...pending, pending: true }, messages.length)}
          </div>
          {pending && <div className="reply-pending" role="status">
            <span className="chat-avatar" aria-hidden="true"><ShieldCheck size={17} /></span>
            {w(pending.attachment ? "sendingEvidence" : "preparingReply")}
          </div>}
          {!locked && !text.trim() && !pending && (suggestions?.length > 0 || canSkip) &&
            <div className="chat-suggested" role="group" aria-label={w("replyOptions")}>
              {suggestions?.map((value) => (
                <button type="button" key={value} onClick={() => submitSuggestion(value)}>{value}</button>
              ))}
              {canSkip && <>
                <button type="button" onClick={() => submitSuggestion(SKIPPED)}>{w("skip")}</button>
                <button type="button" onClick={() => submitSuggestion(UNKNOWN)}><CircleHelp size={14} aria-hidden="true" />{w("unknown")}</button>
              </>}
            </div>}
        </div>
      </div>
      {readingHistory && <button type="button" className="conversation-latest" onClick={jumpToLatest}>
        <ArrowDown size={16} aria-hidden="true" />{w("latestMessages")}
      </button>}
    </div>
  );
}
