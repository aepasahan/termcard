/**
 * Templates are presets for the `card` section. Every option can still be
 * overridden individually in the config.
 */

export const templates = {
  // Business-card look: letter-spaced name, generous whitespace.
  classic: {
    border: 'rounded',
    nameStyle: 'spaced',
    splitName: true,
    spacing: 'relaxed',
    accentRule: true,
    labels: true,
    locationAlign: 'right',
    padding: 4,
    width: 56,
  },
  // Denser layout for longer names or smaller terminals.
  compact: {
    border: 'rounded',
    nameStyle: 'plain',
    splitName: false,
    spacing: 'compact',
    accentRule: false,
    labels: true,
    locationAlign: 'left',
    padding: 2,
    width: 'auto',
  },
  // No frame, no labels — just the essentials.
  minimal: {
    border: 'none',
    nameStyle: 'plain',
    splitName: false,
    spacing: 'compact',
    accentRule: false,
    labels: false,
    locationAlign: 'left',
    padding: 0,
    width: 'auto',
  },
};

export const DEFAULT_TEMPLATE = 'classic';

export const CARD_OPTIONS = {
  border: ['rounded', 'square', 'double', 'heavy', 'none'],
  nameStyle: ['spaced', 'uppercase', 'plain'],
  spacing: ['relaxed', 'compact'],
  locationAlign: ['left', 'right'],
};

/** Default menu: every action that has the data it needs is shown, in this order. */
/**
 * A person's menu does what the card cannot: the card already shows the website and email as links,
 * so the menu offers to write, save the contact, scan it as a QR code and open the profiles.
 */
export const DEFAULT_MENU = ['contact', 'save', 'qr', 'links', 'sections', 'language', 'exit'];
/**
 * Organizations lead with how to reach them and what they offer. The menu does what the card
 * cannot: the card already shows the website, email and phone (as links), so they are not repeated.
 */
export const ORGANIZATION_MENU = ['contact', 'save', 'qr', 'sections', 'address', 'links', 'language', 'exit'];
export const MENU_ACTIONS = ['contact', 'save', 'qr', 'website', 'links', 'sections', 'address', 'copy-email', 'copy-phone', 'language', 'exit'];
/** How profile links appear in the menu: one entry each, or one entry that opens the list. */
// auto (people's default): one entry each for one or two profiles, one list entry from three.
export const LINK_DISPLAY = ['auto', 'inline', 'list'];
