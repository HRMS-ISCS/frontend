/**
 * Documents every employee must upload. The backend enforces the same rules in
 * src/core/onboarding_documents.py; keep the two in step.
 */
import { todayISO } from '@/lib/format';

/** The background check covers this many years of employment. */
export const BACKGROUND_CHECK_YEARS = 8;

export const EXPERIENCE_DOCS = [
  { key: 'experience_letter', label: 'Experience letter', compulsory: true },
  { key: 'relieving_letter', label: 'Relieving letter', compulsory: true },
  { key: 'last_payslip', label: 'Last payslip' },
  { key: 'offer_letter', label: 'Offer letter' },
  { key: 'form_16', label: 'Form 16' },
];

const dayNumber = (iso) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;

function yearsBefore(iso, years) {
  const [year, month, day] = iso.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year - years, month, 0)).getUTCDate();
  return new Date(Date.UTC(year - years, month - 1, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

/** Days employed so far, counting overlapping jobs once. */
function daysWorked(jobs, today) {
  const periods = jobs
    .filter((j) => j.period_from)
    .map((j) => [j.period_from, j.period_to && j.period_to < today ? j.period_to : today])
    .sort(([a], [b]) => a.localeCompare(b));
  let days = 0;
  let countedUntil = '0001-01-01';
  periods.forEach(([from, to]) => {
    const start = from > countedUntil ? from : countedUntil;
    if (to > start) {
      days += dayNumber(to) - dayNumber(start);
      countedUntil = to;
    }
  });
  return days;
}

/**
 * Which jobs need their letters: those in the last 8 years, or all of them when
 * total experience is under 8 years. Dates are 'YYYY-MM-DD'; no end date means
 * still working there.
 *   needsLetters[i]  for jobs[i]
 *   days             total experience
 *   coversWindow     true once total experience reaches 8 years
 */
export function backgroundCheck(jobs, today = todayISO()) {
  const windowStart = yearsBefore(today, BACKGROUND_CHECK_YEARS);
  const days = daysWorked(jobs, today);
  const coversWindow = days >= dayNumber(today) - dayNumber(windowStart);
  return {
    days,
    coversWindow,
    needsLetters: jobs.map((j) => !coversWindow || !j.period_from || (j.period_to || today) >= windowStart),
  };
}

/** Compulsory letters this job is still missing. */
export function missingLetters(job) {
  return EXPERIENCE_DOCS.filter((d) => d.compulsory && !job.files[d.key] && !job.uploaded[d.key]);
}

/** A saved certificate counts only while the qualification it was uploaded for is unchanged. */
export function hasCertificate(qualification) {
  const { certificate, certifiedFor } = qualification;
  return Boolean(certificate) || isCertified(certifiedFor, qualification.qualification);
}

export function isCertified(certifiedFor, name) {
  return Boolean(certifiedFor) && certifiedFor.trim().toLowerCase() === name.trim().toLowerCase();
}

/** Drop the boxes that were left empty. */
export function chosenFiles(files) {
  return Object.fromEntries(Object.entries(files).filter(([, file]) => file));
}

/** Run uploads together and wait for all of them, so a retry never overlaps one still running. */
export async function settleAll(tasks) {
  const results = await Promise.allSettled(tasks);
  const failed = results.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
}
