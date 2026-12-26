const HIGHLIGHT_CLASS = 'validation-highlight-target';
const LABEL_CLASS = 'validation-highlight-label';

let activeCleanup: (() => void) | null = null;
let autoClearTimer: number | null = null;

/**
 * Removes any active yellow validation highlight boundary and helper label.
 */
export function clearValidationHighlights() {
  if (autoClearTimer !== null) {
    window.clearTimeout(autoClearTimer);
    autoClearTimer = null;
  }
  if (activeCleanup) {
    try {
      activeCleanup();
    } catch {}
    activeCleanup = null;
  }
  if (typeof document === 'undefined') return;
  document.querySelectorAll(`.${HIGHLIGHT_CLASS}`).forEach((el) => {
    el.classList.remove(HIGHLIGHT_CLASS);
  });
  document.querySelectorAll(`.${LABEL_CLASS}`).forEach((el) => {
    el.remove();
  });
}

function getDefaultHelperText(target: HTMLElement, message?: string): string {
  const lower = (message || '').toLowerCase();
  if (
    lower.includes('tick') ||
    lower.includes('confirm') ||
    lower.includes('check') ||
    lower.includes('declaration') ||
    lower.includes('agree')
  ) {
    return 'Tick this option';
  }
  if (lower.includes('select') || lower.includes('choose')) {
    return 'Select an option';
  }
  if (target instanceof HTMLInputElement && (target.type === 'checkbox' || target.type === 'radio')) {
    return 'Tick this option';
  }
  if (target instanceof HTMLSelectElement) {
    return 'Select an option';
  }
  if (target.getAttribute('role') === 'combobox' || target.querySelector('[role="combobox"]')) {
    return 'Select an option';
  }
  if (lower.includes('valid') && (lower.includes('pan') || lower.includes('mobile') || lower.includes('email') || lower.includes('aadhaar') || lower.includes('date'))) {
    return 'Fill valid detail';
  }
  return 'Fill this column';
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el || !el.isConnected) return false;
  if (el.offsetParent !== null) return true;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function pickHighlightContainer(el: HTMLElement): HTMLElement {
  // For hidden/sr-only checkboxes or radios, highlight the enclosing <label> card
  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
    const label = el.closest('label');
    if (label && isElementVisible(label)) return label;
  }
  // If inside a masked Aadhaar wrapper, highlight the whole wrapper nicely
  const maskedWrapper = el.closest('[data-masked-aadhaar]')?.parentElement;
  if (maskedWrapper && isElementVisible(maskedWrapper)) {
    return maskedWrapper;
  }
  // If element is hidden (e.g., sr-only), walk up to closest visible label or wrapper
  if (!isElementVisible(el)) {
    const visibleParent = el.closest('label, [data-validation-key], div');
    if (visibleParent instanceof HTMLElement && isElementVisible(visibleParent)) {
      return visibleParent;
    }
  }
  return el;
}

/**
 * Smoothly scrolls to an element, applies a bright yellow boundary highlight,
 * focuses it if focusable, and shows a clear inline helper label right below it.
 * Automatically clears when the user interacts with/fills the field.
 */
export function highlightValidationTarget(
  target: HTMLElement | null | undefined,
  helperText?: string,
  originalMessage?: string
): boolean {
  if (!target || typeof document === 'undefined') return false;

  clearValidationHighlights();

  const container = pickHighlightContainer(target);
  if (!isElementVisible(container)) return false;

  container.classList.add(HIGHLIGHT_CLASS);

  const labelText = helperText || getDefaultHelperText(target, originalMessage);
  const badge = document.createElement('div');
  badge.className = LABEL_CLASS;
  badge.setAttribute('role', 'alert');
  badge.textContent = labelText;

  // Insert right below the container (or after the parent flex wrapper if needed)
  const insertAnchor =
    container instanceof HTMLInputElement ||
    container instanceof HTMLSelectElement ||
    container instanceof HTMLTextAreaElement
      ? container
      : container;

  if (insertAnchor.parentNode) {
    insertAnchor.parentNode.insertBefore(badge, insertAnchor.nextSibling);
  }

  // Smooth scroll into the center of the viewport so top-of-page missing fields are unmistakable
  try {
    container.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
  } catch {
    container.scrollIntoView();
  }

  // Focus gently after scroll begins
  const focusable =
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target instanceof HTMLButtonElement
      ? target
      : (container.querySelector('input:not([type="hidden"]), textarea, select, button') as HTMLElement | null);

  if (focusable && isElementVisible(focusable)) {
    window.setTimeout(() => {
      try {
        focusable.focus({ preventScroll: true });
      } catch {}
    }, 280);
  }

  const removeHighlight = () => {
    clearValidationHighlights();
  };

  const events: Array<keyof HTMLElementEventMap> = ['input', 'change'];
  const clickHandler = () => {
    if (
      container.tagName === 'LABEL' ||
      container.tagName === 'BUTTON' ||
      container.getAttribute('role') === 'combobox' ||
      container.hasAttribute('data-validation-key')
    ) {
      window.setTimeout(removeHighlight, 120);
    }
  };

  const listenersTarget = container.contains(target) ? container : document;
  events.forEach((evt) => listenersTarget.addEventListener(evt, removeHighlight, { once: true }));
  container.addEventListener('click', clickHandler, { once: true });

  // Also clear automatically after 12 seconds so it never lingers indefinitely
  autoClearTimer = window.setTimeout(removeHighlight, 12000);

  activeCleanup = () => {
    events.forEach((evt) => listenersTarget.removeEventListener(evt, removeHighlight));
    container.removeEventListener('click', clickHandler);
  };

  return true;
}

/**
 * Convenience wrapper to highlight by `[data-validation-key="..."]`.
 */
export function highlightByValidationKey(key: string, helperText?: string): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.querySelector(`[data-validation-key="${key}"]`) as HTMLElement | null;
  if (!el) return false;
  return highlightValidationTarget(el, helperText);
}

const STOP_WORDS = new Set([
  'please', 'enter', 'fill', 'select', 'valid', 'your', 'the', 'and', 'for', 'with',
  'from', 'this', 'that', 'under', 'before', 'continuing', 'submitting', 'provide',
  'complete', 'option', 'field', 'details', 'detail', 'must', 'are', 'you', 'all',
  'tick', 'check', 'confirm', 'characters', 'character', 'digit', 'digits', 'number',
  'only', 'empty', 'required', 'mandatory', 'missing', 'first', 'least', 'one', 'write',
  'explain', 'choose', 'add', 'both', 'each', 'above', 'into', 'have', 'been', 'will'
]);

function extractKeywords(message: string): string[] {
  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function findBestFieldByMessage(message: string): HTMLElement | null {
  const lower = message.toLowerCase();

  // Direct targeted hits for common high-priority fields
  if (lower.includes('last 4 digits') && lower.includes('aadhaar')) {
    const masked = document.querySelector('[data-masked-aadhaar="true"]') as HTMLElement | null;
    if (masked && isElementVisible(masked)) return masked;
  }

  // Extract explicit data-validation-key match first
  const keyedEls = Array.from(document.querySelectorAll('[data-validation-key]')) as HTMLElement[];
  for (const el of keyedEls) {
    const key = (el.getAttribute('data-validation-key') || '').toLowerCase().replace(/[-_]/g, ' ');
    if (key && lower.includes(key) && isElementVisible(el)) {
      return el;
    }
  }

  // Score labels & checkbox/radio cards inside visible form/wizard area
  const root =
    (document.querySelector('form') as HTMLElement | null) ||
    (document.querySelector('main') as HTMLElement | null) ||
    document.body;

  const keywords = extractKeywords(message);
  if (keywords.length > 0) {
    const candidates = Array.from(
      root.querySelectorAll('label, [data-field-label], h3, h4')
    ) as HTMLElement[];

    let bestEl: HTMLElement | null = null;
    let bestScore = 0;

    for (const label of candidates) {
      if (!isElementVisible(label)) continue;
      const text = (label.textContent || '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (!text || text.length > 220) continue;

      let score = 0;
      for (const kw of keywords) {
        if (text.includes(kw)) {
          score += kw.length >= 5 ? 3 : 2;
        }
      }

      if (score <= 0) continue;

      // Boost exact phrase matches like "date of loss", "lost document name", "how the document was lost", "witness 1"
      if (lower.includes('witness 1') && text.includes('witness 1')) score += 6;
      if (lower.includes('witness 2') && text.includes('witness 2')) score += 6;
      if (lower.includes('father') && text.includes('father')) score += 4;
      if (lower.includes('pan') && text.includes('pan')) score += 4;
      if (lower.includes('mobile') && text.includes('mobile')) score += 4;
      if (lower.includes('email') && text.includes('email')) score += 4;
      if (lower.includes('pincode') && (text.includes('pincode') || text.includes('pin code'))) score += 5;
      if (lower.includes('declaration') && text.includes('declaration')) score += 4;
      if (lower.includes('police') && text.includes('police')) score += 5;
      if (lower.includes('purpose') && text.includes('purpose')) score += 4;
      if (lower.includes('verification') && text.includes('verification')) score += 5;
      if (lower.includes('court jurisdiction') && text.includes('court jurisdiction')) score += 6;
      if (lower.includes('place of execution') && text.includes('place of execution')) score += 6;

      // Find the associated control
      let control: HTMLElement | null = null;
      const inputInside = label.querySelector('input, textarea, select') as HTMLElement | null;
      if (inputInside) {
        control = inputInside;
      } else {
        const parent = label.parentElement;
        if (parent) {
          control = parent.querySelector(
            'input:not([type="hidden"]), textarea, select, button[role="combobox"], [data-masked-aadhaar], [data-pan-input]'
          ) as HTMLElement | null;
        }
        if (!control && label.nextElementSibling instanceof HTMLElement) {
          control = label.nextElementSibling.querySelector(
            'input:not([type="hidden"]), textarea, select, button[role="combobox"]'
          ) as HTMLElement | null;
          if (!control && (label.nextElementSibling.matches('input, textarea, select, button'))) {
            control = label.nextElementSibling;
          }
        }
      }

      if (!control) {
        control = label;
      }

      // Strongly prefer EMPTY inputs or UNCHECKED checkboxes over already filled ones!
      let isEmpty = false;
      if (control instanceof HTMLInputElement) {
        if (control.type === 'checkbox' || control.type === 'radio') {
          isEmpty = !control.checked;
        } else {
          isEmpty = !control.value.trim();
        }
      } else if (control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) {
        isEmpty = !control.value.trim();
      }

      const finalScore = score + (isEmpty ? 5 : 0);
      if (finalScore > bestScore) {
        bestScore = finalScore;
        bestEl = control;
      }
    }

    if (bestEl && bestScore >= 3) {
      return bestEl;
    }
  }

  // Fallback: first empty required input/textarea/select or unchecked required checkbox visible on screen
  const requiredFields = Array.from(
    root.querySelectorAll(
      'input[required]:not([type="hidden"]):not([disabled]), textarea[required]:not([disabled]), select[required]:not([disabled])'
    )
  ) as Array<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

  for (const field of requiredFields) {
    if (!isElementVisible(field)) continue;
    if (field instanceof HTMLInputElement && (field.type === 'checkbox' || field.type === 'radio')) {
      if (!field.checked) return field;
    } else if (!field.value.trim()) {
      return field;
    }
  }

  return null;
}

/**
 * Automatically finds, scrolls to, and highlights the missing/invalid field
 * corresponding to a validation warning message on the currently visible page.
 */
export function autoHighlightFromValidationMessage(message: string): boolean {
  if (typeof document === 'undefined' || !message) return false;
  // Wait one frame so React finishes rendering any error state before locating the element
  const target = findBestFieldByMessage(message);
  if (!target) return false;
  return highlightValidationTarget(target, undefined, message);
}
