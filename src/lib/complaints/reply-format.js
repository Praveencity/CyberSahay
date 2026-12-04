export const replyInlinePattern =
  /\[([^\]\n]+)\]\(([^\s)]+)\)|\*\*([^*\n]+)\*\*|(?:https?:\/\/[^\s<>]+|(?<![\w.@/-])(?:www\.)?cybercrime\.gov\.in\b[^\s<>]*|tel:1930\b)/gi;
export const replyListItemPattern = /^\s*([-*+•▪◦]|([0-9०-९੦-੯]+)[.)])(?:\s+(.*)|$)/u;
const inlineListPattern = /\s+([-*+•▪◦]|([0-9०-९੦-੯]+)[.)])(?=\s|$)/gu;
const nativeDigits = "०१२३४५६७८९੦੧੨੩੪੫੬੭੮੯";

// A provider sometimes escapes the newline again inside an already valid JSON string.
export function normalizeReplyNewlines(value) {
  return typeof value === "string" ? value.replace(/\\+r\\+n|\\+n|\r\n?/gu, "\n") : "";
}

function listNumber(digits) {
  return Number(digits.replace(/[०-९੦-੯]/gu, (digit) => nativeDigits.indexOf(digit) % 10));
}

function splitInlineListItems(line) {
  const formattedSpans = [...line.matchAll(replyInlinePattern)];
  const lines = [];
  let start = 0;
  let currentItem = line.match(replyListItemPattern);

  for (const match of line.matchAll(inlineListPattern)) {
    const [, marker, digits] = match;
    const markerIndex = match.index + match[0].length - marker.length;
    const inFormattedText = formattedSpans.some(
      (span) => markerIndex >= span.index && markerIndex < span.index + span[0].length
    );
    const precedingText = line.slice(start, match.index).trimEnd();
    if (inFormattedText || !precedingText.trim()) {
      continue;
    }

    // Unicode bullets are unambiguous. Require a list or a clear break for plain markers.
    const afterPunctuation = /[.:!?।：！？]$/u.test(precedingText);
    const beginsNumberedList = digits && !currentItem && listNumber(digits) === 1 && afterPunctuation;
    const nextText = line.slice(markerIndex + marker.length).trimStart();
    const continuesNumberedList = digits && currentItem?.[2] && (
      afterPunctuation || (nextText && listNumber(digits) === listNumber(currentItem[2]) + 1)
    );
    const betweenNumbers = /\p{Nd}$/u.test(precedingText) && /^\p{Nd}/u.test(nextText);
    const isBullet = /[•▪◦]/u.test(marker) || (
      !digits && !betweenNumbers && (afterPunctuation || currentItem?.[1] === marker)
    );

    if (isBullet || beginsNumberedList || continuesNumberedList) {
      lines.push(precedingText);
      start = markerIndex;
      currentItem = match;
    }
  }

  lines.push(line.slice(start));
  return lines;
}

export function replyLines(text) {
  return normalizeReplyNewlines(text).split("\n").flatMap(splitInlineListItems).filter((line) => {
    const item = line.match(replyListItemPattern);
    if (!item) {
      return true;
    }

    const content = item[3]?.trim();
    const nestedMarker = content?.match(replyListItemPattern);
    return Boolean(content && !/^[-*+•▪◦\s]+$/u.test(content) &&
      (!nestedMarker || nestedMarker[3]));
  });
}
