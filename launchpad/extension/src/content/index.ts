import { detectATS } from './detector';
import { scanGreenhouseFields, extractGreenhouseJobContext } from './greenhouse';
import { scanLeverFields, extractLeverJobContext } from './lever';
import { injectValue } from './injector';
import type { DetectedField, SerializedField } from '../lib/fields';

const ats = detectATS();

// Notify background of detected ATS
if (ats) {
  chrome.runtime.sendMessage({
    type: 'ATS_DETECTED',
    payload: { ats, url: window.location.href },
  });
}

// Map field ids to DOM elements for injection
const elementMap = new Map<string, HTMLElement>();

function scanFields(): SerializedField[] {
  elementMap.clear();
  const fields: DetectedField[] =
    ats === 'greenhouse'
      ? scanGreenhouseFields()
      : ats === 'lever'
      ? scanLeverFields()
      : [];

  return fields.map((f) => {
    if (f.element) elementMap.set(f.id, f.element);
    const { element: _el, ...serialized } = f;
    return serialized as SerializedField;
  });
}

function extractJobContext() {
  if (ats === 'greenhouse') return { ats, url: window.location.href, ...extractGreenhouseJobContext() };
  if (ats === 'lever') return { ats, url: window.location.href, ...extractLeverJobContext() };
  return null;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'SCAN_FIELDS') {
    sendResponse(scanFields());
    return;
  }

  if (message.type === 'INJECT_VALUES') {
    const fields = message.payload as SerializedField[];
    let injected = 0;
    let failed = 0;

    for (const field of fields) {
      const value = field.injectedValue;
      if (!value) continue;

      const el = elementMap.get(field.id);
      if (!el) { failed++; continue; }

      if (injectValue(el, value)) injected++;
      else failed++;
    }

    sendResponse({ success: true, injected, failed });
    return;
  }

  if (message.type === 'EXTRACT_JOB_CONTEXT') {
    sendResponse(extractJobContext());
    return;
  }
});
