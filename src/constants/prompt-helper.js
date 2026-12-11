/** Shown on Help with prompt while required work photos are missing. */
export const PROMPT_HELPER_PHOTOS_FIRST_HINT =
  "First add the photos you'll work with."

/** After this many steered off-topic replies, further asks are blocked locally. */
export const PROMPT_HELPER_MAX_OFFTOPIC_REPLIES = 3

/**
 * One-shot chat attachments from disk (result to discuss, outfit example, etc.).
 * Not primary Source / Image N work photos. Cleared after the Helper replies.
 */
export const PROMPT_HELPER_EXTRA_PHOTO_LABEL = 'Extra photo'
export const PROMPT_HELPER_MAX_EXTRA_PHOTOS = 3

/**
 * Fixed English source for the local spam block (translated by the site UI).
 * No API call - saves tokens.
 */
export const PROMPT_HELPER_SPAM_BLOCK_MESSAGE =
  'Sorry, please try again later.'

/**
 * If the model wraps a paste-ready block in CHAT: / a short intro, recover the
 * prompt so Use prompt still appears.
 */
function extractPasteReadyPrompt(text = '') {
  const trimmed = String(text || '').trim()
  if (!trimmed) return null
  if (/^(CUSTOM OUTFIT:|USER REQUEST:)/i.test(trimmed)) return trimmed

  const markerMatch = trimmed.match(
    /(?:^|\n)((?:CUSTOM OUTFIT:|USER REQUEST:)[\s\S]*)$/i,
  )
  if (!markerMatch) return null

  const prompt = markerMatch[1].trim()
  const before = trimmed.slice(0, markerMatch.index).replace(/^CHAT:\s*/i, '').trim()
  if (!before) return prompt
  // Short prose intro before the marker → treat as paste-ready prompt.
  if (before.length <= 220) return prompt
  return null
}

/**
 * Helper replies:
 * - paste-ready prompt
 * - CHAT: helpful guidance (how to use / defaults)
 * - CHAT:OFFTOPIC: steered small-talk (counted toward spam limit)
 * CHAT replies must not be inserted into User prompt.
 */
export function parsePromptHelperReply(raw = '') {
  const text = String(raw || '').trim()
  if (!text) {
    return { kind: 'chat', offtopic: false, text: '' }
  }
  if (/^CHAT:OFFTOPIC:\s*/i.test(text)) {
    return {
      kind: 'chat',
      offtopic: true,
      text: text.replace(/^CHAT:OFFTOPIC:\s*/i, '').trim(),
    }
  }
  if (/^CHAT:\s*/i.test(text)) {
    const withoutChat = text.replace(/^CHAT:\s*/i, '').trim()
    const unwrapped = extractPasteReadyPrompt(withoutChat)
    if (unwrapped) {
      return { kind: 'prompt', offtopic: false, text: unwrapped }
    }
    return {
      kind: 'chat',
      offtopic: false,
      text: withoutChat,
    }
  }
  const unwrapped = extractPasteReadyPrompt(text)
  if (unwrapped && unwrapped !== text) {
    return { kind: 'prompt', offtopic: false, text: unwrapped }
  }
  return { kind: 'prompt', offtopic: false, text }
}

export function countPromptHelperOfftopicReplies(messages = []) {
  return (Array.isArray(messages) ? messages : []).filter(
    (item) =>
      item?.role === 'assistant' &&
      (item.offtopic || item.kind === 'offtopic'),
  ).length
}

export function toPromptHelperHistoryText(message) {
  if (!message || message.role !== 'assistant') {
    return String(message?.text || '').trim()
  }
  const text = String(message.text || '').trim()
  if (!text) return ''
  if (message.offtopic || message.kind === 'offtopic') {
    return `CHAT:OFFTOPIC: ${text}`
  }
  if (message.kind === 'chat') {
    return `CHAT: ${text}`
  }
  return text
}
