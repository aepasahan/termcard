/**
 * Open roles ("jobs" in the config): the words and lines shared by the menu, the MCP tools and
 * the web page. No Node-only imports.
 */

import { displayWidth, localize } from './text.js';

const DAY = 86_400_000;

/** "2 days ago", "last week", "yesterday" in the card's language, for a YYYY-MM-DD date. */
export function relativeDate(date, lang, now = Date.now()) {
  const days = Math.round((Date.parse(`${date}T00:00:00Z`) - Date.UTC(...ymd(now))) / DAY);
  const [value, unit] =
    Math.abs(days) < 7 ? [days, 'day'] : Math.abs(days) < 30 ? [Math.round(days / 7), 'week'] : Math.abs(days) < 365 ? [Math.round(days / 30), 'month'] : [Math.round(days / 365), 'year'];
  try {
    return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(value, unit);
  } catch {
    return date;
  }
}

/** "Dec 6, 2026" in the card's language. */
export function absoluteDate(date, lang) {
  try {
    return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  } catch {
    return date;
  }
}

const ymd = (time) => {
  const d = new Date(time);
  return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()];
};

/** A role with its text in one language: { title, location, remote, type, salary, description, url, email, posted }. */
export function localizeJob(job, lang) {
  return {
    ...job,
    title: localize(job.title, lang),
    ...(job.location && { location: localize(job.location, lang) }),
    ...(job.description && { description: localize(job.description, lang) }),
  };
}

/** Where the role is: "Berlin · Hybrid", "Remote". */
export function jobPlace(job, lang, t) {
  return [localize(job.location, lang), job.remote && t(`job.${job.remote}`)].filter(Boolean).join(' · ');
}

/**
 * "Full-time · Berlin · Hybrid · Posted 2 days ago". A web page, which is built once and read later,
 * passes { absolute: true } for "Posted Dec 6, 2026".
 */
export function jobMeta(job, lang, t, now, { absolute = false } = {}) {
  const when = job.posted && (absolute ? absoluteDate(job.posted, lang) : relativeDate(job.posted, lang, now));
  return [job.type && t(`job.${job.type}`), jobPlace(job, lang, t), when && t('label.posted', { when })]
    .filter(Boolean)
    .join(' · ');
}

/** The open roles as aligned columns (title · place · salary), measured with displayWidth. */
export function jobColumns(jobs, lang, t) {
  const rows = jobs.map((job) => [localize(job.title, lang), jobPlace(job, lang, t), job.salary ?? '']);
  // Only the columns some role fills in.
  const used = [0, 1, 2].filter((i) => rows.some((r) => r[i]));
  const widths = used.map((i) => Math.max(...rows.map((r) => displayWidth(r[i]))));
  return rows.map((r) => {
    const cells = used.map((i) => r[i]);
    const last = cells.findLastIndex(Boolean);
    return cells
      .slice(0, last + 1)
      .map((cell, i) => (i < last ? cell + ' '.repeat(widths[i] - displayWidth(cell)) : cell))
      .join('   ');
  });
}

/** Where to apply: the role's own page, else its email, else the organization's email. */
export const applyEmail = (job, config) => job.email ?? config.email;
