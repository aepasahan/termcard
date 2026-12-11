/**
 * Interactive card: the card itself plus a keyboard-driven menu below it.
 *
 * Below the card sits a stack of views. The main menu is always at the bottom; choosing an
 * entry may open another view on top (the language picker, a section's list, a QR code), and
 * esc / ← / backspace goes back one view. Every view is the same shape:
 *   { title?, lines?, entries: [{ icon?, label, hint, run? }], index }
 * (a list's `text`, such as an address, is wrapped into `lines`). A `fullscreen` view (the QR code)
 * is shown on the terminal's alternate screen, so it never scrolls the card and menu away.
 * so a new kind of screen needs a view builder here, not a new code path through the keys.
 */

import readline from 'node:readline';
import { createTranslator, languageName } from '../i18n/index.js';
import { layoutCard, layoutHeader } from '../render/card.js';
import { toAnsi, createPainter } from '../render/format.js';
import { CREDIT_TEXT } from '../render/credit.js';
import { qrLines } from '../render/qr.js';
import { displayWidth, stripAnsi, wrap } from '../text.js';
import { buildMenu } from './actions.js';
import { fetchHostedCardData, verifiedNote, HOSTED_SITE } from '../hosted.js';
import * as system from '../system.js';
import { Screen, rowsFor } from './screen.js';

/** The theme for the menu and hints, which are drawn on the terminal, not on the card. */
export function offCardTheme(theme) {
  return theme.background && theme.background !== 'default' ? { ...theme, text: 'default' } : theme;
}

export function runInteractive(config, { lang: initialLang, depth, stdin, stdout, packageName, contactUrl, note = '', fetch: fetchImpl = globalThis.fetch }) {
  // Everything painted here sits outside the card, on the terminal's own background. A text color
  // picked to stay readable on the card's background (dark on a light card) would not be readable here.
  let paint = createPainter(offCardTheme(config.theme), depth);
  // Cards opened from this one (a company card's people): esc goes back to the one before.
  const history = [];
  const screen = new Screen(stdout);
  const state = { lang: initialLang, stack: [], status: null };
  let card = [];
  let cardRows = 0;
  let t;

  const view = () => state.stack.at(-1);

  const load = () => {
    t = createTranslator(state.lang, config.strings);
    const top = config.card.enabled ? layoutCard(config, state.lang, { columns: stdout.columns }) : layoutHeader(config, state.lang);
    card = ['', ...toAnsi(top, config.theme, depth).split('\n')];
  };

  const mainView = (index = 0) => ({ kind: 'main', entries: buildMenu(config, state.lang, t, system, { packageName, contactUrl, openCard: loadCard }), index });

  /** Loads a colleague's card from termcard.dev for the menu: opened in place, or a status saying why not. */
  async function loadCard(handle) {
    try {
      const data = await fetchHostedCardData(handle, fetchImpl);
      return { card: { config: data.config, packageName: undefined, contactUrl: `${HOSTED_SITE}/${data.handle ?? handle}?qr=1`, note: verifiedNote(data.verified) } };
    } catch (error) {
      return { ok: false, status: String(error?.message ?? error).split('\n')[0] };
    }
  }
  const backEntry = () => ({ label: t('action.back'), hint: t('hint.back'), back: true });
  // In a view whose entries have icons, Back gets one too (as on the web).
  const withBack = (items) => [...items, { ...backEntry(), ...(items.some((e) => e.icon) && { icon: '←' }) }];

  /** Builds a view from what a menu entry asked to open. */
  const openView = (spec) => {
    if (spec.kind === 'language') {
      return {
        kind: 'language',
        entries: [
          ...config.language.available.map((code) => ({
            label: `${languageName(code, config.strings)}${code === state.lang ? `  ${paint('accent', '✓')}` : ''}`,
            hint: '',
            code,
          })),
          backEntry(),
        ],
        index: Math.max(0, config.language.available.indexOf(state.lang)),
      };
    }
    if (spec.kind === 'list') {
      // A list may open with a paragraph or a few (an address, opening hours), wrapped to the terminal.
      const width = Math.min(60, (stdout.columns || 80) - 6);
      // Styled lines (a job's details) are colored by role and wrapped to the card's width.
      const lines = spec.segments
        ? spec.segments.flatMap((line) =>
            line.length === 1
              ? wrap(line[0].text, Math.min(Math.max(40, ruleWidth() - 2), (stdout.columns || 80) - 6)).map((l) => paint(line[0].role, l))
              : [line.map((s) => paint(s.role, s.text)).join('')],
          )
        : spec.text ? [spec.text].flat().flatMap((p) => wrap(p, width)).map((line) => paint('strong', line)) : [];
      return { kind: 'list', title: spec.title, lines, entries: withBack(spec.items), index: 0 };
    }
    if (spec.kind === 'qr') return { kind: 'qr', fullscreen: true, title: spec.title, lines: qrLines({ modules: spec.modules }, { depth }), entries: [backEntry()], index: 0, hint: spec.hint };
    throw new Error(`Unknown view: ${spec.kind}`);
  };

  const ruleWidth = () => Math.max(40, ...card.map((l) => displayWidth(stripAnsi(l)) - 2));

  /** Keeps a line of plain text within the terminal width so it never wraps. */
  const fit = (text) => {
    const max = (stdout.columns || 80) - 4;
    if (displayWidth(text) <= max) return text;
    let out = '';
    for (const ch of text) {
      if (displayWidth(out + ch) > max - 1) break;
      out += ch;
    }
    return `${out}…`;
  };

  /** The view's lines, or, when a full-window view does not fit, a note asking for a bigger window. */
  const menuLines = () => {
    const out = viewLines(view().lines ?? []);
    const { columns, rows } = stdout;
    if (!view().fullscreen || !rows || !columns) return out;
    const width = Math.max(0, ...(view().lines ?? []).map((l) => displayWidth(stripAnsi(l)) + 2));
    if (width <= columns && rowsFor(out, columns) <= rows) return out;
    // A QR code that wraps or is cut off cannot be scanned: say what size it needs instead.
    const size = `${width}×${rowsFor(out, Infinity)}`;
    return viewLines([paint('muted', fit(t('hint.qrTooSmall', { size })))]);
  };

  const viewLines = (lines) => {
    const { entries, index, title, hint } = view();
    const current = entries[index];
    const iconWidth = Math.max(0, ...entries.map((e) => displayWidth(e.icon ?? '')));
    const keys = [['↑↓', t('keys.navigate')], ['enter', t('keys.select')], ...(state.stack.length > 1 || history.length ? [['esc', t('keys.back')]] : []), ['q', t('keys.quit')]]
      .map(([key, word]) => `${paint('muted', key)} ${paint('faint', word)}`)
      .join(paint('faint', '   ·   '));
    const status = state.status
      ? `${paint(state.status.ok ? 'accent' : 'muted', state.status.ok ? '✓' : '•')} ${paint('muted', fit(state.status.text))}`
      : paint('faint', fit((current?.back && hint) || current?.hint || ''));
    return [
      '',
      ...(title ? [`  ${paint('accent', fit(title))}`, ''] : []),
      ...lines.map((line) => `  ${line}`),
      ...(lines.length ? [''] : []),
      ...entries.map((e, i) => {
        const glyph = iconWidth ? paint('accent', (e.icon ?? '') + ' '.repeat(iconWidth - displayWidth(e.icon ?? '') + 1)) : '';
        return i === index ? `  ${paint('accent', '›')} ${glyph}${paint('strong', e.label)}` : `    ${glyph}${paint(e.highlight ? 'accent' : 'muted', e.label)}`;
      }),
      '',
      `  ${paint('faint', '─'.repeat(ruleWidth()))}`,
      `  ${status}`,
      `  ${keys}`,
      ...(note ? [`  ${paint('accent', `✓ ${note}`)}`] : []),
      ...(config.credit ? [`  ${paint('faint', CREDIT_TEXT)}`] : []),
    ];
  };

  const render = () => screen.paint(menuLines());

  const back = () => {
    if (state.stack.length > 1 && state.stack.pop().fullscreen) screen.leaveAlternate();
    state.status = null;
  };

  /** Shows another card in place (a colleague's, from a company card), or goes back to the one before. */
  const showCard = (next) => {
    // A full-window view (a QR code) is closed first; the rest of the menu is kept to come back to.
    while (view()?.fullscreen) back();
    screen.clear(cardRows);
    let restore = null;
    if (next) {
      history.push({ config, packageName, contactUrl, note, lang: state.lang, stack: state.stack });
      ({ config, packageName, contactUrl, note } = next);
      if (!config.language.available.includes(state.lang)) state.lang = config.language.available[0];
    } else {
      const previous = history.pop();
      ({ config, packageName, contactUrl, note } = previous);
      state.lang = previous.lang;
      restore = previous.stack;
    }
    paint = createPainter(offCardTheme(config.theme), depth);
    load();
    // Back from a colleague's card: the People list again, on the person you opened.
    state.stack = restore ?? [mainView()];
    state.status = null;
    cardRows = screen.print(card);
    render();
  };

  /** Switches language and redraws the card in place (or from the top if it no longer fits). */
  const switchLanguage = (code) => {
    screen.clear(cardRows);
    state.lang = code;
    load();
    const main = mainView();
    main.index = Math.max(0, main.entries.findIndex((e) => e.id === 'language'));
    state.stack = [main];
    state.status = { ok: true, text: t('status.language') };
    cardRows = screen.print(card);
    render();
  };

  return new Promise((resolve) => {
    let busy = false;
    let closed = false;

    // A full-window view is redrawn to the new size (a QR code may fit now, or no longer).
    const onResize = () => { if (!closed && view()?.fullscreen) render(); };
    const cleanup = () => {
      stdout.off?.('resize', onResize);
      stdin.off('keypress', onKey);
      if (stdin.isTTY) stdin.setRawMode(false);
      stdin.pause();
      screen.showCursor();
    };
    const quit = () => {
      if (closed) return;
      closed = true;
      screen.clear();
      stdout.write('\n');
      cleanup();
      resolve();
    };

    const select = async () => {
      const current = view();
      const entry = current.entries[current.index];
      if (entry.back) return back(), render();
      if (entry.code) {
        if (entry.code !== state.lang) return switchLanguage(entry.code);
        return back(), render();
      }
      if (!entry.run) return;
      busy = true;
      const outcome = await entry.run();
      busy = false;
      if (closed) return;
      if (outcome.quit) return quit();
      if (outcome.card) return showCard(outcome.card);
      if (outcome.view) {
        const next = openView(outcome.view);
        if (next.fullscreen) screen.enterAlternate();
        state.stack.push(next);
        state.status = null;
        return render();
      }
      state.status = { ok: outcome.ok, text: outcome.status };
      render();
    };

    async function onKey(str, key = {}) {
      if ((key.ctrl && key.name === 'c') || key.name === 'q') return quit();
      if (busy) return;
      const current = view();
      const count = current.entries.length;
      if (key.name === 'escape' || key.name === 'backspace' || key.name === 'left') {
        if (state.stack.length === 1 && history.length) return showCard(null);
        if (state.stack.length === 1) return key.name === 'escape' ? quit() : undefined;
        back();
        return render();
      }
      if (key.name === 'up' || key.name === 'k') current.index = (current.index - 1 + count) % count;
      else if (key.name === 'down' || key.name === 'j' || key.name === 'tab') current.index = (current.index + 1) % count;
      else if (/^[1-9]$/.test(str ?? '') && Number(str) <= count) current.index = Number(str) - 1;
      else if (key.name === 'return' || key.name === 'space' || key.name === 'right') return select();
      else return;
      state.status = null;
      render();
    }

    load();
    state.stack = [mainView()];
    readline.emitKeypressEvents(stdin);
    stdin.setRawMode(true);
    stdin.resume();
    screen.hideCursor();
    process.once('exit', () => { screen.leaveAlternate(); screen.showCursor(); });
    cardRows = screen.print(card);
    render();
    stdin.on('keypress', onKey);
    stdout.on?.('resize', onResize);
  });
}
