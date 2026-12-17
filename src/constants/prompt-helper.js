/** Shown on Help with prompt while required work photos are missing. */
export const PROMPT_HELPER_PHOTOS_FIRST_HINT =
  "First add the photos you'll work with."

/**
 * Empty-state Helper copy for every mode except Free Prompt / Free Style.
 * Mode already owns the baseline; Helper only writes non-overlapping extras.
 */
export const PROMPT_HELPER_BASICS_INTRO =
  'This mode already knows the baseline fixes for your photo - you can press Generate with no extra instructions. Chat with the helper only if something still bothers you after that; it will recommend a short prompt that does not repeat the mode defaults.'

/** Free Prompt / Free Style: open creative brief, not a delta on a locked mode. */
export const PROMPT_HELPER_FREE_STYLE_INTRO =
  'Write freely, like chatting with AI. Describe the result you want - the helper will shape a full prompt. Photos are optional.'

/**
 * Per-mode Helper empty-state example + User prompt InfoHint.
 * Examples are true extras / asks only - never restate mode contracts.
 */
const PROMPT_HELPER_MODE_COPY = {
  'photo_lab:professional_portrait': {
    example: 'Example: Light beige blazer and a soft professional smile.',
    userPromptHint:
      'Optional. Press Generate with no prompt for the baseline LinkedIn look. Add a prompt only if something still bothers you (outfit, smile, hair, background mood, or a half-turned pose).',
  },
  'photo_lab:restore_colorize': {
    example:
      'Example: Soft 1950s period colors, or keep the shop sign lettering exactly as in the source.',
    userPromptHint:
      'Optional. Press Generate with no prompt for the baseline repair (and colorize if that toggle is on). Add a prompt only if something still bothers you (era, color look, protect a sign).',
  },
  'photo_lab:smart_edit': {
    example:
      'Example: Dress the woman in the orange hooded puffer jacket from Image 2. Fit it naturally to her body.',
    userPromptHint:
      'Required. Describe the change clearly. Name the item from the Other photos, how it should fit, and keep the result photorealistic.',
  },
  'photo_lab:free_prompt': {
    freeStyle: true,
    example:
      'Example: A cinematic portrait of a woman in a red coat under neon rain, shallow depth of field, photorealistic.',
    userPromptHint:
      'Write freely, like chatting with AI. Photos are optional: none, Main photo, or Main + Other photos.',
  },
  'photo_lab:identity_transfer': {
    example:
      'Example: Keep my hairstyle from FACE PHOTO. Or: Keep my hairstyle and add red lipstick.',
    userPromptHint:
      'Default: hairstyle from the Reference photo. To use your face-photo hairstyle, write “Keep my hairstyle”. You can add other edits too.',
  },
  'photo_lab:remove_objects': {
    example: "Example: Remove only the seagulls near the man's feet.",
    userPromptHint:
      'Optional if you painted a mask. Otherwise name what to remove. Add only the target - the mode already keeps the rest of the photo.',
  },
  'photo_lab:enhance_quality': {
    example: 'Example: More contrasty background.',
    userPromptHint:
      'Optional. Press Generate with no prompt for the baseline sharpen. Add a prompt only if something still bothers you (e.g. more contrasty background).',
  },
  'photo_lab:creative_retouch': {
    example:
      'Example: Softer polish than usual, or clean crown and hairline flyaways more completely.',
    userPromptHint:
      'Optional. Press Generate with no prompt for the baseline retouch. Add a prompt only after that, if something still bothers you (softer polish, remove a beauty mark, stronger flyaway tidy).',
  },
  'photo_lab:photo_styles': {
    example:
      'Example: Thicker outlines, or keep a hint of the outdoor background.',
    userPromptHint:
      'Optional. Pick a style, then press Generate with no prompt. Add a prompt only if something still bothers you after that.',
    byPictureStyle: {
      coloring_page: {
        example:
          'Example: Thicker outlines, or a faint simplified Mayan pyramid backdrop behind the subject.',
        userPromptHint:
          'Optional. Press Generate with no prompt for the coloring-page look. Add a prompt only if something still bothers you (outline weight, simplified backdrop theme, protect lettering).',
      },
      cartoon: {
        example:
          'Example: Keep a hint of the outdoor background, or a simplified themed setting behind the subject.',
        userPromptHint:
          'Optional. Press Generate with no prompt for the cartoon look. Add a prompt only if something still bothers you (background mood, simplified setting, softer stylization).',
      },
      sticker: {
        example:
          'Example: Thicker white contour, or cut closer to the silhouette.',
        userPromptHint:
          'Optional. Press Generate with no prompt for the sticker look. Add a prompt only if something still bothers you (contour thickness, cut closer).',
      },
      clipart: {
        example: 'Example: Fewer colors, or thicker outline weight.',
        userPromptHint:
          'Optional. Press Generate with no prompt for the clipart look. Add a prompt only if something still bothers you (fewer colors, simpler shapes, outline weight).',
      },
      professional_snapshot: {
        example:
          'Example: Warmer seamless backdrop, or softer key light.',
        userPromptHint:
          'Optional. Press Generate with no prompt for the studio look. Add a prompt only if something still bothers you (backdrop tone, softer light, less contrast).',
      },
    },
  },
  'animate:instagram_photo': {
    exampleForDuration: (seconds) =>
      `Example: Invent a refined ${seconds}-second motion for this photo - soft hair movement, subtle smile, gentle camera push-in.`,
    example:
      'Example: Invent a refined motion for this photo - soft hair movement, subtle smile, gentle camera push-in.',
    userPromptHint:
      'Optional. Describe the motion, or ask the helper to invent a short scene from the photo. Identity and outfit stay locked by the mode.',
  },
  'animate:prompt_refs': {
    example:
      'Example: Image 1 stands on the terrace from Image 2, takes a sip, and looks at the view from Image 3. One continuous shot.',
    userPromptHint:
      'Required. Describe the scene using Image 1 / Image 2 / Image 3 in upload order. The helper turns that into a full motion brief.',
  },
  'imagine:wallpaper': {
    example:
      'Example: Replace the BMW with the latest Audi A5 and keep the dark color.',
    userPromptHint:
      'Optional with a reference photo (write only the change). Without a photo, describe the full wallpaper scene - or leave empty for a surprise.',
  },
  'imagine:tattoo': {
    example: 'Example: A small wolf under a thin crescent moon, fine-line style.',
    userPromptHint:
      'Describe the tattoo idea: subject, style, and composition. The mode keeps it as a clean sketch on a plain background.',
  },
  'imagine:home': {
    example: 'Example: Warm Scandinavian living room with oak floors and a linen sofa.',
    userPromptHint:
      'Optional. Upload your place photo first. Add a prompt only for the design direction - the mode keeps the same room layout.',
  },
  'imagine:painting': {
    example:
      'Example: Oil painting, impressionist brushwork, warm evening light.',
    userPromptHint:
      'Describe subject, technique, and mood. Pick the look above; the prompt refines what the style buttons do not cover.',
  },
  'ready_template:default': {
    example:
      'Example: Keep my exact hair color and hairstyle from the source photo.',
    userPromptHint:
      'Optional. Press Generate with no prompt for the template look. Add a prompt only if something still bothers you (keep your hair, change pose, small appearance tweak).',
  },
  'ready_template:scene_from_ref': {
    freeStyle: true,
    example:
      'Example: Upload the scene photo and press Send - no text needed. Or add a short note (e.g. no captions).',
    userPromptHint:
      'Upload the scene photo in the helper and Send; Use prompt fills Generation prompt.',
  },
}

function resolvePromptHelperCopyKey(productKey = '', modeId = '') {
  let product = String(productKey || '').trim()
  const mode = String(modeId || '').trim()
  if (product === 'create_your_look') product = 'ready_template'

  const exact = `${product}:${mode}`
  if (PROMPT_HELPER_MODE_COPY[exact]) return exact

  if (product === 'ready_template' || product === 'create_your_look') {
    return 'ready_template:default'
  }

  return exact
}

function resolvePictureStyleCopy(entry, pictureStyle = '') {
  const style = String(pictureStyle || '').trim()
  if (!entry?.byPictureStyle || !style) return null
  return entry.byPictureStyle[style] || null
}

/**
 * Empty-state copy inside Help with prompt (intro + mode Example).
 */
export function getPromptHelperEmptyState({
  productKey = '',
  modeId = '',
  durationSeconds = null,
  pictureStyle = '',
} = {}) {
  const key = resolvePromptHelperCopyKey(productKey, modeId)
  const entry = PROMPT_HELPER_MODE_COPY[key] || null
  const styleCopy = resolvePictureStyleCopy(entry, pictureStyle)
  const freeStyle = Boolean(entry?.freeStyle)
  const seconds = Number(durationSeconds)
  const example =
    styleCopy?.example ||
    (entry &&
    typeof entry.exampleForDuration === 'function' &&
    Number.isFinite(seconds) &&
    seconds > 0
      ? entry.exampleForDuration(Math.round(seconds))
      : entry?.example ||
        'Example: Describe what you want to change - keep it short and specific.')

  return {
    freeStyle,
    intro: freeStyle
      ? PROMPT_HELPER_FREE_STYLE_INTRO
      : PROMPT_HELPER_BASICS_INTRO,
    example,
  }
}

/**
 * InfoHint next to User prompt (Photo Lab / Create Your Look).
 */
export function getPromptHelperUserPromptHint({
  productKey = '',
  modeId = '',
  pictureStyle = '',
} = {}) {
  const key = resolvePromptHelperCopyKey(productKey, modeId)
  const entry = PROMPT_HELPER_MODE_COPY[key] || null
  const styleCopy = resolvePictureStyleCopy(entry, pictureStyle)
  return styleCopy?.userPromptHint || entry?.userPromptHint || ''
}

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
