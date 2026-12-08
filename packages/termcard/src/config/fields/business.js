/**
 * Business card fields, mostly for organizations:
 *
 *   "cta":      { "label": "Book a call", "url": "https://cal.com/acme", "hint": "…" }   the menu's first entry
 *   "contacts": [{ "label": "Sales", "email": "sales@acme.dev" }]                       contacts by department
 *   "clients":  ["Globex", "Initech"]                                                      a "Trusted by" line
 *   "jobs":     [{ "title": "Backend Engineer", "location": "Berlin", "remote": "hybrid",  open roles
 *                  "type": "full-time", "salary": "€85–105k", "description": "…",
 *                  "url": "https://…", "email": "jobs@acme.dev", "posted": "2026-12-01" }]
 *
 * Text is localizable and sanitized like any other; URLs must be http(s) without credentials and
 * emails and phone numbers are format-checked. Counts are capped so a card can never flood a terminal.
 */

import { isObject, isEmail, PHONE } from '../checker.js';

export const BUSINESS_LIMITS = {
  ctaLabel: 30, ctaHint: 120, contacts: 4, contactLabel: 20, clients: 8, client: 30,
  jobs: 12, jobTitle: 60, jobLocation: 40, salary: 30, jobDescription: 400,
};
export const JOB_REMOTE = ['remote', 'hybrid', 'onsite'];
export const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const email = (c, path, value) => {
  const clean = c.text(path, value, { max: 254 });
  if (clean && !isEmail(clean)) return c.fail(path, 'is not a valid email address'), undefined;
  return clean;
};
const phone = (c, path, value) => {
  const clean = c.text(path, value, { max: 30 });
  if (clean && !PHONE.test(clean)) return c.fail(path, 'may only contain digits, spaces, + ( ) - .'), undefined;
  return clean;
};

export function normalizeCta(c, raw) {
  if (raw === undefined) return undefined;
  if (!isObject(raw)) return c.fail('cta', 'must be { label, url, hint? }'), undefined;
  c.unknownKeys('cta', raw, ['label', 'url', 'hint']);
  const label = c.localized('cta.label', raw.label, { max: BUSINESS_LIMITS.ctaLabel, required: true });
  const url = c.url('cta.url', raw.url, { required: true });
  const hint = c.localized('cta.hint', raw.hint, { max: BUSINESS_LIMITS.ctaHint });
  return label && url ? { label, url, ...(hint && { hint }) } : undefined;
}

export function normalizeContacts(c, raw) {
  const list = c.list('contacts', raw, { max: BUSINESS_LIMITS.contacts });
  if (!list) return [];
  return list.flatMap((item, i) => {
    const path = `contacts[${i}]`;
    if (!isObject(item)) return c.fail(path, 'must be { label, email?, phone?, url? }'), [];
    c.unknownKeys(path, item, ['label', 'email', 'phone', 'url']);
    const label = c.localized(`${path}.label`, item.label, { max: BUSINESS_LIMITS.contactLabel, required: true });
    const contact = { label, email: email(c, `${path}.email`, item.email), phone: phone(c, `${path}.phone`, item.phone), url: c.url(`${path}.url`, item.url) };
    if (!contact.email && !contact.phone && !contact.url) return c.fail(path, 'needs an email, a phone or a url'), [];
    return label ? [Object.fromEntries(Object.entries(contact).filter(([, v]) => v))] : [];
  });
}

export function normalizeClients(c, raw) {
  const list = c.list('clients', raw, { max: BUSINESS_LIMITS.clients });
  if (!list) return [];
  return list.flatMap((name, i) => {
    const clean = c.text(`clients[${i}]`, name, { max: BUSINESS_LIMITS.client });
    return clean ? [clean] : [];
  });
}

export function normalizeJobs(c, raw) {
  const list = c.list('jobs', raw, { max: BUSINESS_LIMITS.jobs });
  if (!list) return [];
  return list.flatMap((item, i) => {
    const path = `jobs[${i}]`;
    if (typeof item === 'string') item = { title: item };
    if (!isObject(item)) return c.fail(path, 'must be { title, location?, remote?, type?, salary?, description?, url?, email?, posted? }'), [];
    c.unknownKeys(path, item, ['title', 'location', 'remote', 'type', 'salary', 'description', 'url', 'email', 'posted']);
    const title = c.localized(`${path}.title`, item.title, { max: BUSINESS_LIMITS.jobTitle, required: true });
    const job = {
      title,
      location: c.localized(`${path}.location`, item.location, { max: BUSINESS_LIMITS.jobLocation }),
      remote: c.oneOf(`${path}.remote`, item.remote, JOB_REMOTE, undefined),
      type: c.oneOf(`${path}.type`, item.type, JOB_TYPES, undefined),
      salary: c.text(`${path}.salary`, item.salary, { max: BUSINESS_LIMITS.salary }),
      description: c.localized(`${path}.description`, item.description, { max: BUSINESS_LIMITS.jobDescription }),
      url: c.url(`${path}.url`, item.url),
      email: email(c, `${path}.email`, item.email),
      posted: undefined,
    };
    if (item.posted !== undefined) {
      if (typeof item.posted === 'string' && DATE.test(item.posted) && !Number.isNaN(Date.parse(`${item.posted}T00:00:00Z`))) job.posted = item.posted;
      else c.fail(`${path}.posted`, 'must be a date like 2026-12-01');
    }
    return title ? [Object.fromEntries(Object.entries(job).filter(([, v]) => v !== undefined))] : [];
  });
}
