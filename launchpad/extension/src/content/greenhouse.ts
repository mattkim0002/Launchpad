import type { DetectedField, FieldType } from '../lib/fields';

let fieldCounter = 0;

export function scanGreenhouseFields(): DetectedField[] {
  const fields: DetectedField[] = [];

  // Greenhouse uses div.field containers or application_fields wrappers
  const containers = document.querySelectorAll(
    '.field, [data-field], .application_field, .form-field'
  );

  containers.forEach((container) => {
    const labelEl = container.querySelector('label');
    const label = labelEl?.textContent?.trim() || '';
    const input = container.querySelector('input:not([type="hidden"]), textarea, select') as HTMLElement | null;

    if (!input) return;

    const fieldName = input.getAttribute('name') || input.getAttribute('id') || '';
    const fieldType = getFieldType(input);

    // Skip file inputs for now
    if (fieldType === 'file') return;

    const mappedProfileKey = mapLabelToProfile(label, fieldName);
    const isOpenEnded = fieldType === 'textarea' && !mappedProfileKey;

    const field: DetectedField = {
      id: `gh-${++fieldCounter}`,
      element: input,
      fieldType,
      label,
      fieldName,
      mappedProfileKey,
      currentValue: getElementValue(input),
      confidence: mappedProfileKey ? 'high' : isOpenEnded ? 'low' : 'medium',
      isOpenEnded,
    };

    fields.push(field);
  });

  // Also try direct selectors for common Greenhouse fields
  const directSelectors: Array<[string, string]> = [
    ['#first_name', 'firstName'],
    ['#last_name', 'lastName'],
    ['#email', 'email'],
    ['#phone', 'phone'],
    ['input[name="first_name"]', 'firstName'],
    ['input[name="last_name"]', 'lastName'],
    ['input[name="email"]', 'email'],
    ['input[name="phone"]', 'phone'],
  ];

  for (const [selector, profileKey] of directSelectors) {
    const el = document.querySelector(selector) as HTMLElement | null;
    if (el && !fields.some((f) => f.element === el)) {
      const label = findLabel(el) || profileKey;
      fields.push({
        id: `gh-direct-${++fieldCounter}`,
        element: el,
        fieldType: 'text',
        label,
        fieldName: el.getAttribute('name') || el.getAttribute('id') || profileKey,
        mappedProfileKey: profileKey,
        currentValue: getElementValue(el),
        confidence: 'high',
        isOpenEnded: false,
      });
    }
  }

  return deduplicateFields(fields);
}

export function extractGreenhouseJobContext(): {
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
} {
  const jobTitle =
    document.querySelector('.app-title, h1.title, [data-qa="job-title"]')?.textContent?.trim() ||
    document.title.split(' at ')[0]?.trim();

  const companyName =
    document.querySelector('.company-name, [data-qa="company-name"]')?.textContent?.trim() ||
    document.title.split(' at ')[1]?.trim();

  const jobDescription =
    document.querySelector('.job-description, #content, [data-qa="job-description"]')?.textContent?.trim() ||
    '';

  return { jobTitle, companyName, jobDescription };
}

function findLabel(el: HTMLElement): string {
  const id = el.getAttribute('id');
  if (id) {
    const label = document.querySelector(`label[for="${id}"]`);
    if (label) return label.textContent?.trim() || '';
  }
  return '';
}

function getElementValue(el: HTMLElement): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    return el.value;
  }
  if (el instanceof HTMLSelectElement) {
    return el.options[el.selectedIndex]?.text || el.value;
  }
  return '';
}

function getFieldType(el: HTMLElement): FieldType {
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea') return 'textarea';
  if (tag === 'select') return 'select';
  const type = (el.getAttribute('type') || 'text').toLowerCase();
  if (type === 'file') return 'file';
  if (type === 'radio') return 'radio';
  if (type === 'checkbox') return 'checkbox';
  return 'text';
}

function mapLabelToProfile(label: string, name: string): string | undefined {
  const l = label.toLowerCase();
  const n = name.toLowerCase();

  if (l.includes('first name') || n.includes('first_name') || n === 'firstname') return 'firstName';
  if (l.includes('last name') || n.includes('last_name') || n === 'lastname') return 'lastName';
  if (l.includes('email') || n.includes('email')) return 'email';
  if ((l.includes('phone') || n.includes('phone')) && !l.includes('company')) return 'phone';
  if (l.includes('city')) return 'address.city';
  if (l.includes('state') || l.includes('province')) return 'address.state';
  if (l.includes('zip') || l.includes('postal')) return 'address.zip';
  if (l.includes('street') || l.includes('address')) return 'address.street';
  if (l.includes('linkedin')) return 'linkedinUrl';
  if (l.includes('portfolio') || l.includes('github') || (l.includes('website') && !l.includes('company'))) return 'portfolioUrl';
  if (l.includes('authorized') && l.includes('work')) return 'authorizedToWork';
  if (l.includes('sponsorship') || l.includes('visa')) return 'visaSponsorship';
  if (l.includes('relocat')) return 'willingToRelocate';
  if (l.includes('salary') || l.includes('compensation') || l.includes('pay')) return 'expectedSalary';
  if (l.includes('gender')) return 'gender';
  if (l.includes('race') || l.includes('ethnicity')) return 'ethnicity';
  if (l.includes('veteran')) return 'veteranStatus';
  if (l.includes('disability')) return 'disabilityStatus';

  return undefined;
}

function deduplicateFields(fields: DetectedField[]): DetectedField[] {
  const seen = new Set<HTMLElement>();
  return fields.filter((f) => {
    if (!f.element || seen.has(f.element)) return false;
    seen.add(f.element);
    return true;
  });
}
