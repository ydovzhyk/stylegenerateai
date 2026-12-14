/**
 * User prompt length caps (characters).
 * Keep aligned with backend `src/constants/prompt-limits.js`.
 *
 * Extra = short deltas on top of a mode (CYL, most Photo Lab).
 * Full = main creative brief (Free Prompt, Smart Edit, Imagine, Animate).
 */
export const USER_PROMPT_EXTRA_MAX = 2000
export const USER_PROMPT_FULL_MAX = 4000

export function resolveUserPromptMaxLength({
  isFreePrompt = false,
  isSmartEdit = false,
  isFullPromptMode = false,
} = {}) {
  if (isFreePrompt || isSmartEdit || isFullPromptMode) {
    return USER_PROMPT_FULL_MAX
  }
  return USER_PROMPT_EXTRA_MAX
}
