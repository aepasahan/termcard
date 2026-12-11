/**
 * Menu entries. Each entry is { id, icon, label, hint, run }, where `run` resolves to
 * an outcome: { status, ok } | { view } | { quit: true }.
 * Entries whose data is missing (e.g. "contact" without an email) are skipped.
 *
 * This module has no Node-only imports (the web builder uses it for previews);
 * operating-system access is passed in as `sys` (see ../system.js).
 */

import { localize, slugify, stripProtocol } from '../text.js';
import { createVCard } from '../vcard.js';
import { iconFor } from '../render/icons.js';
import { encodeQr } from '../render/qr.js';
import { applyEmail, jobColumns, jobMeta, localizeJob } from '../jobs.js';

// Small codes fit a terminal window and scan easily; past this size the contact is shortened.
const COMFORTABLE_QR_VERSION = 6;

/** The page on termcard.dev that shows a published card's contact with an "Add to contacts" button. */
export const CONTACT_PAGE = 'https://termcard.dev/c/';
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;

/** The short contact link of a published card, or undefined when the card has no npm name. */
export const contactPageUrl = (packageName) =>
  typeof packageName === 'string' && packageName.length <= 214 && PACKAGE_NAME.test(packageName) ? CONTACT_PAGE + packageName : undefined;

/**
 * The QR codes a card can show: the contact and the website. A published card's contact code is a
 * short link to its contact page (`contactUrl` for a card hosted on termcard.dev); otherwise it is a
 * short link to its contact page (a small code that any phone camera opens); a card without an npm
 * name (a local preview) carries the vCard itself: without notes and profiles, or, when that makes
 * a large code, just name, organization, phone, email and website.
 * Codes that do not fit in a QR code at all are left out.
 */
export function cardQrCodes(config, lang, { packageName, contactUrl } = {}) {
  const page = contactUrl ?? contactPageUrl(packageName);
  const contact = page
    ? encodeQr(page)
    : encodeQr(createVCard(config, lang, { compact: true }), { maxVersion: COMFORTABLE_QR_VERSION }) ??
      encodeQr(createVCard(config, lang, { minimal: true }));
  const website = config.website && encodeQr(config.website);
  return [contact && { kind: 'contact', code: contact }, website && { kind: 'website', code: website }].filter(Boolean);
}

/** A search link for an address on a map; opened only when the visitor picks it. */
export const mapsUrl = (address) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

const unavailable = async () => false;
const offline = { openExternal: unavailable, copyToClipboard: unavailable, writeTempFile: () => { throw new Error('unavailable'); } };

const host = (url) => new URL(url).host.replace(/^www\./, '');

/**
 * The menu's entries. Options: { packageName, contactUrl } for the contact QR code; { now } is the
 * time that "Posted 2 days ago" is measured from (tests pass a fixed one).
 */
// A colleague's card in a Termcard Team (a company card's People list links to them): opened in place.
const TEAM_CARD_URL = /^https:\/\/termcard\.dev\/([a-z0-9][a-z0-9-]{1,30}[a-z0-9]\/[a-z0-9][a-z0-9-]{0,30}[a-z0-9])\/?$/;

export function buildMenu(config, lang, t, sys = offline, { packageName, contactUrl, now, openCard } = {}) {
  const icon = (key, link) => iconFor(config.icons, key, link);
  const done = (ok, key, value) => ({ ok, status: t(key, { value }) });
  const browse = (url) => async () =>
    (await sys.openExternal(url)) ? done(true, 'status.browser') : done(false, 'status.browserFailed', url);
  const copy = (value) => async () =>
    (await sys.copyToClipboard(value)) ? done(true, 'status.copied') : done(false, 'status.copyFailed', value);

  const mail = (address, subject) => async () =>
    (await sys.openExternal(`mailto:${address}?subject=${encodeURIComponent(subject)}`))
      ? done(true, 'status.contact')
      : done(false, 'status.contactFailed', address);

  // One open role: what it is, then how to apply. `text` is plain (one string per paragraph);
  // `segments` is the same content as styled lines ({ text, role }, as in layoutCard) for renderers
  // that can color it: the terminal wraps single-segment lines, toHtml() renders them as they are.
  const jobDetail = (job) => {
    const role = localizeJob(job, lang);
    const email = applyEmail(job, config);
    const meta = jobMeta(job, lang, t, now);
    const link = job.url && stripProtocol(job.url);
    const segments = [
      ...(meta ? [[{ text: meta, role: 'muted' }]] : []),
      ...(role.salary ? [[{ text: role.salary, role: 'accent' }]] : []),
      ...(role.description ? [[{ text: role.description, role: 'text' }]] : []),
      ...(link ? [[{ text: `${t('label.apply')}: `, role: 'muted' }, { text: link, role: 'text', href: job.url }]] : []),
      ...(email ? [[{ text: `${t('label.ask')}: `, role: 'muted' }, { text: email, role: 'text', href: `mailto:${email}` }]] : []),
    ];
    return {
      kind: 'list',
      title: role.title,
      text: segments.map((line) => line.map((s) => s.text).join('')),
      segments,
      items: [
        ...(job.url ? [{ icon: icon('link'), label: t('action.apply'), hint: t('hint.apply'), run: browse(job.url) }] : []),
        ...(email ? [{ icon: icon('email'), label: t('action.emailHiring'), hint: t('hint.emailHiring'), run: mail(email, role.title) }] : []),
        ...(job.url ? [{ icon: icon('link'), label: t('action.copyLink'), hint: t('hint.copyLink'), run: copy(job.url) }] : []),
      ],
    };
  };

  const factories = {
    // The card's call to action ("Book a demo"): first in the menu and highlighted.
    cta: () =>
      config.cta && {
        icon: icon('cta'),
        label: localize(config.cta.label, lang),
        hint: localize(config.cta.hint, lang) || t('hint.link', { host: host(config.cta.url) }),
        highlight: true,
        run: browse(config.cta.url),
      },
    jobs: () => {
      if (!config.jobs?.length) return null;
      const columns = jobColumns(config.jobs, lang, t);
      return {
        icon: icon('jobs'),
        label: `${t('action.jobs')} (${config.jobs.length})`,
        hint: t('hint.jobs'),
        run: async () => ({
          view: {
            kind: 'list',
            title: `${t('action.jobs')} (${config.jobs.length})`,
            items: config.jobs.map((job, i) => ({
              label: columns[i],
              hint: jobMeta(job, lang, t, now) || t('hint.jobs'),
              run: async () => ({ view: jobDetail(job) }),
            })),
          },
        }),
      };
    },
    contact: () =>
      config.email && {
        icon: icon('email'),
        label: t('action.contact'),
        hint: t('hint.contact'),
        run: async () =>
          (await sys.openExternal(`mailto:${config.email}?subject=${encodeURIComponent(t('mail.subject'))}`))
            ? done(true, 'status.contact')
            : done(false, 'status.contactFailed', config.email),
      },
    save: () => ({
      icon: icon('save'),
      label: t('action.save'),
      hint: t('hint.save'),
      run: async () => {
        let file;
        try {
          file = sys.writeTempFile(`${slugify(config.name) || 'contact'}.vcf`, createVCard(config, lang));
        } catch {
          return done(false, 'status.saveError');
        }
        return (await sys.openExternal(file)) ? done(true, 'status.save') : done(false, 'status.saveFailed', file);
      },
    }),
    website: () =>
      config.website && {
        icon: icon('website'),
        label: t('action.website'),
        hint: t('hint.website', { host: host(config.website) }),
        run: browse(config.website),
      },
    qr: () => {
      const codes = cardQrCodes(config, lang, { packageName, contactUrl });
      if (!codes.length) return null;
      const label = (qr) => t(qr.kind === 'contact' ? 'action.qrContact' : 'action.qrWebsite');
      const hint = (qr) => (qr.kind === 'contact' ? t('hint.qr') : t('hint.qrWebsite', { host: host(config.website) }));
      const show = (qr) => async () => ({ view: { kind: 'qr', title: `${t('action.qr')} · ${label(qr)}`, modules: qr.code.modules, hint: hint(qr) } });
      // One code opens straight away; with both, the visitor picks which one to scan.
      if (codes.length === 1) return { icon: icon('qr'), label: t('action.qr'), hint: hint(codes[0]), run: show(codes[0]) };
      return {
        icon: icon('qr'),
        label: t('action.qr'),
        hint: t('hint.qrChoice'),
        run: async () => ({ view: { kind: 'list', title: t('action.qr'), items: codes.map((qr) => ({ label: label(qr), hint: hint(qr), run: show(qr) })) } }),
      };
    },
    // Where to find the card's owner: the address (or just the location) and the opening hours.
    address: () => {
      const address = localize(config.address, lang);
      const location = localize(config.location, lang);
      const hours = localize(config.hours, lang);
      const place = address || location;
      if (!place && !hours) return null;
      const title = hours ? (place ? t('action.addressHours') : t('label.hours')) : t('label.address');
      return {
        icon: icon('address'),
        label: hours ? t('action.addressHours') : t('action.address'),
        // The short location reads better here than a long street address.
        hint: [location || address, hours].filter(Boolean).join(' · '),
        run: async () => ({
          view: {
            kind: 'list',
            title,
            text: [place, hours && `${t('label.hours')}: ${hours}`].filter(Boolean),
            items: [
              ...(place ? [{ label: t('action.maps'), hint: t('hint.maps'), run: browse(mapsUrl(place)) }] : []),
              ...(address ? [{ label: t('action.copyAddress'), hint: t('hint.copyAddress'), run: copy(address) }] : []),
            ],
          },
        }),
      };
    },
    'copy-email': () => config.email && { icon: icon('email'), label: t('action.copyEmail'), hint: t('hint.copyEmail'), run: copy(config.email) },
    'copy-phone': () => config.phone && { icon: icon('phone'), label: t('action.copyPhone'), hint: t('hint.copyPhone'), run: copy(config.phone) },
    language: () =>
      config.language.available.length > 1 && {
        icon: icon('language'),
        label: t('action.language'),
        hint: t('hint.language'),
        run: async () => ({ view: { kind: 'language' } }),
      },
    exit: () => ({ icon: icon('exit'), label: t('action.exit'), hint: t('hint.exit'), run: async () => ({ quit: true }) }),
  };

  const linkEntry = (link) => ({
    id: `link:${link.id}`,
    icon: icon('link', link),
    label: t('action.link', { label: link.label }),
    hint: t('hint.link', { label: link.label, host: host(link.url) }),
    run: browse(link.url),
  });

  // Each section opens a list view; its entries open their URL, if they have one.
  const sectionEntry = (section, i) => {
    const title = localize(section.title, lang);
    return {
      id: `section:${i}`,
      icon: section.icon ?? config.menu.icons?.sections ?? icon('section'),
      label: title,
      hint: t('hint.section'),
      run: async () => ({
        view: {
          kind: 'list',
          title,
          items: section.items.map((item) => ({
            label: localize(item.label, lang),
            hint: localize(item.description, lang) || (item.url ? t('hint.link', { host: host(item.url) }) : ''),
            ...(item.url && { run: openCard && TEAM_CARD_URL.test(item.url) ? () => openCard(item.url.match(TEAM_CARD_URL)[1]) : browse(item.url) }),
          })),
        },
      }),
    };
  };

  // A call to action always comes first, and open roles are always listed, even with a custom menu.
  let items = config.menu.items;
  if (config.cta && !items.includes('cta')) items = ['cta', ...items];
  if (config.jobs?.length && !items.includes('jobs')) {
    const at = items.findIndex((item) => item === 'language' || item === 'exit');
    items = at < 0 ? [...items, 'jobs'] : [...items.slice(0, at), 'jobs', ...items.slice(at)];
  }
  return items.flatMap((item) => {
    if (typeof item === 'object') {
      return [{ id: `custom:${item.url}`, icon: item.icon ?? icon('link'), label: localize(item.label, lang), hint: localize(item.hint, lang) || t('hint.link', { host: host(item.url) }), run: browse(item.url) }];
    }
    if (item === 'links') {
      // Several profiles can sit behind one entry, so the menu stays short.
      const inline = config.menu.links === 'inline' || config.links.length < (config.menu.links === 'auto' ? 3 : 2);
      if (inline) return config.links.map(linkEntry);
      return [{
        id: 'links',
        icon: config.menu.icons?.links ?? icon('link'),
        label: t('action.links'),
        hint: config.links.map((l) => l.label).join(' · '),
        run: async () => ({
          view: { kind: 'list', title: t('action.links'), items: config.links.map((l) => ({ icon: icon('link', l), label: l.label, hint: t('hint.link', { host: host(l.url) }), run: browse(l.url) })) },
        }),
      }];
    }
    if (item === 'sections') return config.sections.map(sectionEntry);
    if (item.startsWith('link:')) return config.links.filter((l) => l.id === item.slice(5)).map(linkEntry);
    const entry = factories[item]?.();
    // The owner can pick the symbol for any built-in entry ("menu": { "icons": { … } }).
    const own = config.menu.icons?.[item];
    return entry ? [{ id: item, ...entry, ...(own && { icon: own }) }] : [];
  });
}
