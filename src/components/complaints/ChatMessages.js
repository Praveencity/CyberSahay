"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  CircleHelp,
  Paperclip,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import { Notice } from "@/components/ui/PortalUI";
import {
  financialFraudHelpline,
  nationalCybercrimePortal,
  trackCybercrimeReport,
} from "@/config/reporting";
import { starters } from "@/config/starters";
import { replyInlinePattern, replyLines, replyListItemPattern } from "@/lib/complaints/reply-format";
import { label, NOT_APPLICABLE, SKIPPED, UNKNOWN } from "@/lib/complaints/workflow";

const specialMarkers = [UNKNOWN, SKIPPED, NOT_APPLICABLE];

const approvedLinks = new Map([
  [nationalCybercrimePortal, nationalCybercrimePortal],
  ["https://www.cybercrime.gov.in", nationalCybercrimePortal],
  ["cybercrime.gov.in", nationalCybercrimePortal],
  ["www.cybercrime.gov.in", nationalCybercrimePortal],
  [trackCybercrimeReport, trackCybercrimeReport],
  [`tel:${financialFraudHelpline}`, `tel:${financialFraudHelpline}`],
]);

function splitWordChunks(value) {
  return value.match(/\S+\s*|\s+/gu) || [];
}

function tokenizeInline(text) {
  const tokens = [];
  let previousIndex = 0;

  for (const match of text.matchAll(replyInlinePattern)) {
    if (match.index > previousIndex) {
      const plain = text.slice(previousIndex, match.index);
      const chunks = splitWordChunks(plain);
      tokens.push({ type: "text", chunks, units: chunks.length });
    }

    const [raw, caption, target, bold] = match;
    const candidate = target
      ? target.replace(/[.,;!?]+$/u, "")
      : raw.replace(/[.,;!?।？)\]]+$/u, "");
    const href = approvedLinks.get(candidate);

    if (href) {
      tokens.push({
        type: "link",
        caption: caption || candidate,
        href,
        trailing: !target ? raw.slice(candidate.length) : "",
        units: 1,
      });
    } else if (bold) {
      const chunks = splitWordChunks(bold);
      tokens.push({ type: "strong", chunks, units: chunks.length });
    } else {
      const chunks = splitWordChunks(raw);
      tokens.push({ type: "text", chunks, units: chunks.length });
    }

    previousIndex = match.index + raw.length;
  }

  if (previousIndex < text.length) {
    const rest = text.slice(previousIndex);
    const chunks = splitWordChunks(rest);
    tokens.push({ type: "text", chunks, units: chunks.length });
  }

  return tokens;
}

function parseReplyBlocks(text) {
  const blocks = [];
  for (const line of replyLines(text)) {
    const heading = line.match(/^\s*#{1,6}\s+(.+)$/u);
    const listItem = line.match(replyListItemPattern);

    if (heading) {
      blocks.push({ kind: "heading", lines: [tokenizeInline(heading[1])] });
    } else if (line.trim()) {
      let kind = "p";
      if (listItem) {
        kind = listItem[2] ? "ol" : "ul";
      }
      const tokens = tokenizeInline(listItem ? listItem[3] : line);
      const previous = blocks.at(-1);

      if (previous?.kind === kind && (kind !== "p" || !previous.closed)) {
        previous.lines.push(tokens);
      } else {
        blocks.push({ kind, lines: [tokens] });
      }
    } else if (blocks.length > 0) {
      blocks.at(-1).closed = true;
    }
  }

  return blocks;
}

function countBlockUnits(blocks) {
  let total = 0;
  for (const block of blocks) {
    for (const line of block.lines) {
      for (const token of line) {
        total += token.units;
      }
    }
  }
  return total;
}

function renderInlineTokens(tokens, budget, showCursor) {
  const nodes = [];

  for (let index = 0; index < tokens.length; index += 1) {
    if (budget.remaining <= 0) {
      break;
    }

    const token = tokens[index];
    if (token.type === "link") {
      nodes.push(
        <a href={token.href} key={index}>
          {token.caption}
        </a>
      );
      if (token.trailing) {
        nodes.push(token.trailing);
      }
      budget.remaining -= 1;
    } else if (token.type === "strong") {
      const slice = token.chunks.slice(0, budget.remaining);
      if (slice.length > 0) {
        nodes.push(<strong key={index}>{slice.join("")}</strong>);
        budget.remaining -= slice.length;
      }
    } else {
      const slice = token.chunks.slice(0, budget.remaining);
      if (slice.length > 0) {
        nodes.push(slice.join(""));
        budget.remaining -= slice.length;
      }
    }
  }

  if (showCursor && budget.remaining <= 0 && !budget.cursorPlaced) {
    budget.cursorPlaced = true;
    nodes.push(<span key="cursor" className="reply-cursor" aria-hidden="true" />);
  }

  return nodes;
}

function ReplyText({ text, visibleUnits = Infinity }) {
  const blocks = useMemo(() => parseReplyBlocks(text), [text]);
  const isProgressive = Number.isFinite(visibleUnits);
  const budget = { remaining: visibleUnits, cursorPlaced: false };
  const elements = [];

  for (let blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
    if (budget.remaining <= 0) {
      break;
    }

    const { kind, lines } = blocks[blockIndex];
    if (kind === "heading") {
      const content = renderInlineTokens(lines[0], budget, isProgressive);
      if (content.length > 0) {
        elements.push(<h3 key={blockIndex}>{content}</h3>);
      }
    } else if (kind === "p") {
      const paragraphNodes = [];
      for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
        if (budget.remaining <= 0) {
          break;
        }
        if (lineIndex > 0) {
          paragraphNodes.push("\n");
        }
        paragraphNodes.push(...renderInlineTokens(lines[lineIndex], budget, isProgressive));
      }
      if (paragraphNodes.length > 0) {
        elements.push(<p key={blockIndex}>{paragraphNodes}</p>);
      }
    } else {
      const ListTag = kind;
      const items = [];
      for (let itemIndex = 0; itemIndex < lines.length; itemIndex += 1) {
        if (budget.remaining <= 0) {
          break;
        }
        const itemContent = renderInlineTokens(lines[itemIndex], budget, isProgressive);
        if (itemContent.length > 0) {
          items.push(<li key={itemIndex}>{itemContent}</li>);
        }
      }
      if (items.length > 0) {
        elements.push(<ListTag key={blockIndex}>{items}</ListTag>);
      }
    }
  }

  return elements;
}

export default function ChatMessages({
  conversationKey = "new",
  loadingDraft,
  loadError,
  onRetryLoad,
  starting,
  messages = [],
  pending,
  language,
  text,
  canChooseStarter,
  locked,
  onSelectStarter,
  onReporting,
  suggestedStarter,
  suggestions,
  canSkip,
  notApplicableLabel,
  onSend,
  w,
}) {
  const feedRef = useRef(null);
  const atLatestRef = useRef(true);
  const wasPendingRef = useRef(false);
  const completedKeysRef = useRef(new Set());
  const prevStateRef = useRef({
    key: conversationKey,
    count: loadingDraft ? null : messages.length,
  });

  // Use the loaded message count as the baseline for distinguishing newly added messages.
  const [baselineCount, setBaselineCount] = useState(loadingDraft ? null : messages.length);
  const [isReadingHistory, setIsReadingHistory] = useState(false);
  const [writing, setWriting] = useState(null);
  const writingKey = writing?.key || "";

  if (loadingDraft && baselineCount !== null) {
    setBaselineCount(null);
  } else if (!loadingDraft && baselineCount === null) {
    setBaselineCount(messages.length);
  }

  // Start before paint so a new reply does not flash in full before it starts writing.
  useLayoutEffect(() => {
    if (prevStateRef.current.key !== conversationKey) {
      prevStateRef.current = {
        key: conversationKey,
        count: loadingDraft ? null : messages.length,
      };
      completedKeysRef.current.clear();
      setWriting(null);
      return;
    }

    if (loadingDraft) {
      prevStateRef.current = { key: conversationKey, count: null };
      setWriting(null);
      return;
    }

    const previousCount = prevStateRef.current.count;
    prevStateRef.current = { key: conversationKey, count: messages.length };
    if (previousCount === null || messages.length <= previousCount) {
      return;
    }

    const lastIndex = messages.length - 1;
    const lastMessage = messages[lastIndex];
    const messageKey = `${conversationKey}:${lastIndex}`;
    if (lastMessage?.role !== "assistant" || completedKeysRef.current.has(messageKey)) {
      return;
    }

    const fullText = specialMarkers.includes(lastMessage.text)
      ? label(lastMessage.text, language)
      : lastMessage.text || "";
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const totalUnits = countBlockUnits(parseReplyBlocks(fullText));

    if (reducedMotion || totalUnits <= 2) {
      completedKeysRef.current.add(messageKey);
      return;
    }

    const step = Math.max(1, Math.ceil(totalUnits / 34));
    setWriting({
      key: messageKey,
      fullText,
      visibleUnits: Math.min(totalUnits, step),
      totalUnits,
      step,
    });
  }, [conversationKey, loadingDraft, messages, language]);

  // Complete active progressive rendering if the user sends another message or leaves.
  useEffect(() => {
    if (pending && writingKey) {
      completedKeysRef.current.add(writingKey);
      setWriting(null);
    }
  }, [pending, writingKey]);

  // Advance progressive text chunks at a steady pace with clean timer teardown.
  useEffect(() => {
    if (!writingKey) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setWriting((current) => {
        if (!current) {
          return null;
        }
        const nextUnits = current.visibleUnits + current.step;
        if (nextUnits >= current.totalUnits) {
          completedKeysRef.current.add(current.key);
          return null;
        }
        return { ...current, visibleUnits: nextUnits };
      });
    }, 28);

    return () => window.clearInterval(timer);
  }, [writingKey]);

  // Follow new messages at the bottom and preserve the scroll position while reading history.
  useLayoutEffect(() => {
    if (pending && !wasPendingRef.current) {
      atLatestRef.current = true;
    }
    wasPendingRef.current = Boolean(pending);

    if (!atLatestRef.current || !feedRef.current) {
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      if (atLatestRef.current && feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [messages.length, pending, writing?.visibleUnits, suggestions?.length, canSkip]);

  function finishWriting() {
    if (!writing) {
      return;
    }
    completedKeysRef.current.add(writing.key);
    setWriting(null);
  }

  function handleJumpToLatest() {
    const log = feedRef.current;
    if (!log) {
      return;
    }
    log.focus({ preventScroll: true });
    log.scrollTop = log.scrollHeight;
    atLatestRef.current = true;
    setIsReadingHistory(false);
  }

  function handleFeedScroll(event) {
    const log = event.currentTarget;
    const isNearBottom = log.scrollHeight - log.clientHeight - log.scrollTop <= 40;
    atLatestRef.current = isNearBottom;
    setIsReadingHistory(!isNearBottom);
  }

  function submitSuggestion(value) {
    atLatestRef.current = true;
    onSend(value);
  }

  const isWriting = Boolean(writing);
  const showQuickSuggestions =
    !locked &&
    !isWriting &&
    !text.trim() &&
    !pending &&
    (suggestions?.length > 0 || canSkip);

  function renderMessage(entry, index) {
    const isMine = entry.role?.toLowerCase() === "user";
    const body = specialMarkers.includes(entry.text) ? label(entry.text, language) : entry.text;
    const isNew = Boolean(entry.pending) || (baselineCount !== null && index >= baselineCount);
    const messageKey = `${conversationKey}:${index}`;
    const isAnimating = Boolean(writing && writing.key === messageKey);

    return (
      <article
        key={entry.id || index}
        className={`chat-message${isMine ? " mine" : ""}`}
        data-pending={entry.pending || undefined}
        data-enter={isNew ? "true" : undefined}
      >
        <span className="sr-only">{w(isMine ? "you" : "assistant")}</span>

        {!isMine && (
          <span className="chat-avatar" aria-hidden="true">
            <ShieldCheck size={17} />
          </span>
        )}

        <div className="chat-message-content">
          {isMine ? (
            body && <p>{body}</p>
          ) : (
            <div className="assistant-reply" aria-hidden={isAnimating || undefined}>
              <ReplyText
                text={body || ""}
                visibleUnits={isAnimating ? writing.visibleUnits : Infinity}
              />
            </div>
          )}

          {isAnimating && (
            <div className="reply-writing-controls">
              <button type="button" className="reply-reveal-btn" onClick={finishWriting}>
                {w("showFullResponse")}
              </button>
            </div>
          )}

          {entry.attachment && (
            <p className="chat-message-file">
              <Paperclip size={14} aria-hidden="true" />
              {entry.attachment.name}
            </p>
          )}
        </div>
      </article>
    );
  }

  return (
    <div className="conversation-message-area">
      <div
        ref={feedRef}
        className="conversation-feed"
        role="region"
        aria-label={w("transcript")}
        tabIndex={0}
        onScroll={handleFeedScroll}
      >
        <div className={`chat-content${starting ? " chat-content-welcome" : ""}`}>
          <Notice error={loadError} onRetry={onRetryLoad} />

          {loadingDraft && !loadError && <p role="status">{w("loading")}</p>}

          {starting && (
            <div className="chat-introduction">
              <div className="chat-welcome-head">
                <span className="chat-welcome-icon">
                  <ShieldCheck size={22} aria-hidden="true" />
                </span>
                <h2>{w("incidentWelcome")}</h2>
              </div>

              <p>{w("workspaceWelcome")}</p>

              {suggestedStarter && (
                <p id="guide-starter-suggestion" className="chat-starter-note">
                  {w("guideStarterSuggestion")}
                </p>
              )}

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
                <a href={`tel:${financialFraudHelpline}`}>
                  <PhoneCall size={14} aria-hidden="true" />
                  {w("callFinancialHelpline")}
                </a>
                <a href={nationalCybercrimePortal} target="_blank" rel="noopener noreferrer">
                  {w("homeOfficial")}
                </a>
                {onReporting && (
                  <button type="button" onClick={onReporting}>
                    <BookOpen size={14} aria-hidden="true" />
                    {w("reportingGuide")}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="portal-log" role="log" aria-live={isWriting ? "off" : "polite"}>
            {messages.map(renderMessage)}
            {pending && renderMessage({ role: "user", ...pending, pending: true }, messages.length)}
          </div>

          {pending && (
            <div className="reply-pending" role="status">
              <span className="chat-avatar" aria-hidden="true">
                <ShieldCheck size={17} />
              </span>
              <span>{w(pending.attachment ? "sendingEvidence" : "preparingReply")}</span>
              <span className="reply-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </div>
          )}

          {showQuickSuggestions && (
            <div className="chat-suggested" role="group" aria-label={w("replyOptions")}>
              {suggestions?.map((value) => (
                <button type="button" key={value} onClick={() => submitSuggestion(value)}>
                  {value}
                </button>
              ))}

              {canSkip && (
                <>
                  <button
                    type="button"
                    className="chat-suggested-general"
                    onClick={() => submitSuggestion(SKIPPED)}
                  >
                    {w("skip")}
                  </button>
                  <button
                    type="button"
                    className="chat-suggested-general"
                    onClick={() => submitSuggestion(UNKNOWN)}
                  >
                    <CircleHelp size={14} aria-hidden="true" />
                    {w("unknown")}
                  </button>
                  {notApplicableLabel && (
                    <button
                      type="button"
                      className="chat-suggested-general"
                      onClick={() => submitSuggestion(NOT_APPLICABLE)}
                    >
                      {notApplicableLabel}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {isReadingHistory && (
        <button type="button" className="conversation-latest" onClick={handleJumpToLatest}>
          <ArrowDown size={16} aria-hidden="true" />
          {w("latestMessages")}
        </button>
      )}
    </div>
  );
}
