import type { DetectedField, FieldType } from '../lib/fields';

let fieldCounter = 0;

export function scanLeverFields(): DetectedField[] {
  const fields: DetectedField[] = [];

  const containers = document.querySelectorAll(
    '.application-field, .custom-question, [data-qa="additional-cards"] .application-field'
  );

  containers.forEach((container) => {
    const labelEl = container.querySelector('label, .application-label');
    const label = labelEl?.textContent?.trim() || '';
    const input = container.querySelector('input:not([type="hidden"]), textarea, select') as HTMLElement | null;

    if (!input) return;

    const fieldName = input.getAttribute('name') || input.getAttribute('id') || '';
    const fieldType = getFieldType(input);

    if (fieldType === 'file') return;

    const mappedProfileKey = mapLabelToProfile(label, fieldName);

    // Lever uses "name" as a single full-name field
    const isFullName = fieldName === 'name' || label.toLowerCase() === 'full name';
    const isOpenEnded = fieldType === 'textarea' && !mappedProfileKey;

    fields.push({
      id: `lv-${++fieldCounter}`,
      element: input,
      fieldType,
      label: label || fieldName,
      fieldName,
      mappedProfileKey: isFullName ? 'fullName' : mappedProfileKey,
      currentValue: getElementValue(input),
      confidence: mappedProfileKey || isFullName ? 'high' : isOpenEnded ? 'low' : 'medium',
      isOpenEnded,
    });
  });

  return fields;
}

export function extractLeverJobContext(): {
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
} {
  const jobTitle =
    document.querySelector('.posting-headline h2, [data-qa="posting-name"]')?.textContent?.trim() ||
    document.title.split(' - ')[0]?.trim();

  const companyName =
    document.querySelector('[data-qa="company-name"], .main-header-logo img')?.getAttribute('alt')?.trim() ||
    window.location.hostname.split('.')[0];

  const jobDescription =
    document.querySelector('.posting-description, [data-qa="job-description"]')?.textContent?.trim() || '';

  return { jobTitle, companyName, jobDescription };
}

function getElementValue(el: HTMLElement): string {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el.value;
  if (el instanceof HTMLSelectElement) return el.options[el.selectedIndex]?.text || el.value;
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

  if (n === 'name' || l === 'full name') return 'fullName';
  if (l.includes('first name')) return 'firstName';
  if (l.includes('last name')) return 'lastName';
  if (l.includes('email') || n.includes('email')) return 'email';
  if (l.includes('phone') || n.includes('phone')) return 'phone';
  if (n === 'org' || l.includes('current company') || l.includes('organization')) return 'currentCompany';
  if (n.includes('linkedin') || l.includes('linkedin')) return 'linkedinUrl';
  if (n.includes('portfolio') || n.includes('github') || l.includes('portfolio')) return 'portfolioUrl';
  if (l.includes('authorized') && l.includes('work')) return 'authorizedToWork';
  if (l.includes('sponsorship') || l.includes('visa')) return 'visaSponsorship';
  if (l.includes('relocat')) return 'willingToRelocate';
  if (l.includes('salary') || l.includes('compensation')) return 'expectedSalary';
  if (l.includes('gender')) return 'gender';
  if (l.includes('race') || l.includes('ethnicity')) return 'ethnicity';
  if (l.includes('veteran')) return 'veteranStatus';
  if (l.includes('disability')) return 'disabilityStatus';

  return undefined;
}
