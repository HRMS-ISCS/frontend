/**
 * Documents every employee must upload. The backend enforces the same rules in
 * src/core/onboarding_documents.py; keep the two in step.
 */

/** Upload boxes for certificates. `key` is what the upload endpoint expects. */
export const CERTIFICATES = [
  { key: 'ssc', file: 'ssc_certificate', label: 'SSC / 10th' },
  { key: 'inter', file: 'inter_certificate', label: 'Intermediate / 12th' },
  { key: 'grad', file: 'grad_certificate', label: 'Graduation' },
  { key: 'postgrad', file: 'postgrad_certificate', label: 'Post graduation' },
  { key: 'diploma', file: 'diploma_certificate', label: 'Diploma' },
  { key: 'other', file: 'other_certificate', label: 'Other certification' },
];

export const EXPERIENCE_DOCS = [
  { key: 'experience_letter', label: 'Experience letter' },
  { key: 'relieving_letter', label: 'Relieving letter' },
  { key: 'last_payslip', label: 'Last payslip' },
  { key: 'offer_letter', label: 'Offer letter' },
  { key: 'form_16', label: 'Form 16' },
];

// First match wins, so "Higher Secondary" is Intermediate rather than SSC.
const CERTIFICATE_SLOTS = [
  ['inter', /inter|12th|^12$|higher secondary/],
  ['ssc', /ssc|10th|^10$|secondary/],
  ['diploma', /diploma/],
  ['postgrad', /^(post|master|mba|mca|m\.|ph\.?d)/],
  ['grad', /^(grad|bachelor|bba|bca|b\.)/],
];

/** Which certificate box a qualification belongs to. */
export function certificateSlot(qualification) {
  const text = (qualification || '').trim().toLowerCase();
  return CERTIFICATE_SLOTS.find(([, pattern]) => pattern.test(text))?.[0] || 'other';
}

/** An experience OR relieving letter proves the job; either one is enough. */
export function hasServiceLetter(job) {
  return ['experience_letter', 'relieving_letter'].some((doc) => job.files[doc] || job.uploaded[doc]);
}

/** Drop the boxes that were left empty. */
export function chosenFiles(files) {
  return Object.fromEntries(Object.entries(files).filter(([, file]) => file));
}
