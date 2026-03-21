import type { DetectedField } from '../lib/fields';

const nativeInputSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
const nativeTextareaSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;

export function injectValue(element: HTMLElement, value: string): boolean {
  try {
    if (element instanceof HTMLTextAreaElement) {
      nativeTextareaSetter?.call(element, value);
      fire(element);
      return true;
    }

    if (element instanceof HTMLInputElement) {
      const type = element.type.toLowerCase();
      if (type === 'checkbox') {
        const checked = value === 'true' || value === '1' || value.toLowerCase() === 'yes';
        element.checked = checked;
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      if (type === 'radio') {
        // Find radio in same group matching value
        const name = element.name;
        const radios = document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${name}"]`);
        for (const radio of radios) {
          if (
            radio.value.toLowerCase().includes(value.toLowerCase()) ||
            radio.labels?.[0]?.textContent?.toLowerCase().includes(value.toLowerCase())
          ) {
            radio.checked = true;
            radio.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
        }
        return false;
      }
      nativeInputSetter?.call(element, value);
      fire(element);
      return true;
    }

    if (element instanceof HTMLSelectElement) {
      const options = Array.from(element.options);
      const match = options.find(
        (opt) =>
          opt.value.toLowerCase().includes(value.toLowerCase()) ||
          opt.textContent?.toLowerCase().includes(value.toLowerCase())
      );
      if (match) {
        element.value = match.value;
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      // Try boolean for yes/no selects
      const boolVal = value === 'true' || value === '1';
      const yesNo = options.find((opt) =>
        boolVal
          ? opt.textContent?.toLowerCase() === 'yes'
          : opt.textContent?.toLowerCase() === 'no'
      );
      if (yesNo) {
        element.value = yesNo.value;
        element.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      return false;
    }

    return false;
  } catch (e) {
    console.error('[LaunchPad] Failed to inject value:', e);
    return false;
  }
}

function fire(el: HTMLElement) {
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

export function injectFields(
  fields: DetectedField[],
  elementMap: Map<string, HTMLElement>
): { injected: number; failed: number } {
  let injected = 0;
  let failed = 0;

  for (const field of fields) {
    const value = field.injectedValue;
    if (!value) continue;

    const el = elementMap.get(field.id);
    if (!el) { failed++; continue; }

    const ok = injectValue(el, value);
    if (ok) injected++;
    else failed++;
  }

  return { injected, failed };
}
