/**
 * JSON Schema for card.config.json, built from the same lists the validator uses (themes,
 * templates, card options, menu items, limits), so editors can offer autocompletion and
 * inline errors. Published at https://termcard.dev/schema.json and in the npm package as
 * termcard/schema/card.schema.json. `npm run schema` rewrites the file; a test keeps it in sync.
 */

import { LANG_CODE, PHONE, NAME_LIMIT, TEXT_LIMIT, DESCRIPTION_LIMIT, ICON_SETS, CARD_TYPES, ADDRESS_LIMIT, HOURS_LIMIT, STATUS_LIMIT, LOGO_LINES, LOGO_WIDTH, SECTION_LIMITS, BUSINESS_LIMITS, JOB_REMOTE, JOB_TYPES } from './schema.js';
import { themes, THEME_ROLES } from './themes.js';
import { templates, CARD_OPTIONS, MENU_ACTIONS, LINK_DISPLAY } from './templates.js';
import { LAYOUT_BLOCKS, LAYOUT_LIMITS } from '../kit/layout.js';
import { TEMPLATE_PACKAGE } from '../kit/registry.js';
import { BUILT_IN_LANGUAGES } from '../i18n/index.js';

export const SCHEMA_URL = 'https://termcard.dev/schema.json';

const pattern = (regex) => regex.source;
const langCode = { type: 'string', pattern: pattern(LANG_CODE), examples: BUILT_IN_LANGUAGES };
const text = (max, description) => ({ type: 'string', minLength: 1, maxLength: max, description });
const localized = (max, description) => ({
  description: `${description} Plain text, or one text per language: { "en": "…", "tr": "…" }.`,
  anyOf: [
    { type: 'string', minLength: 1, maxLength: max },
    { type: 'object', propertyNames: { pattern: pattern(LANG_CODE) }, additionalProperties: { type: 'string', minLength: 1, maxLength: max } },
  ],
});
const webUrl = (description) => ({ type: 'string', format: 'uri', pattern: '^https?://', maxLength: 2048, description });
const EMAIL_PATTERN = "^[A-Za-z0-9.!$'*+=^_`{|}~-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$";
const emailField = (description) => ({ type: 'string', format: 'email', maxLength: 254, pattern: EMAIL_PATTERN, description });
const color = { anyOf: [{ type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }, { const: 'default' }] };

export function buildJsonSchema() {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: SCHEMA_URL,
    title: 'Termcard card configuration',
    description: 'card.config.json for a Termcard business card (npx <name>). Guide: https://github.com/aepasahan/termcard/blob/main/docs/configuration.md',
    type: 'object',
    required: ['name'],
    additionalProperties: false,
    properties: {
      $schema: { type: 'string', description: 'URL of this schema, for editor support.' },
      type: { enum: CARD_TYPES, default: 'person', description: '"organization" for a company, studio, team or project: the name reads as one unit and the vCard is a company.' },
      name: text(NAME_LIMIT, 'Full name, or the organization\'s name. Required.'),
      title: localized(TEXT_LIMIT, 'Role, shown under the name.'),
      tagline: localized(TEXT_LIMIT, 'Company, @handle or slogan, shown in the accent color.'),
      description: localized(DESCRIPTION_LIMIT, 'A few sentences about you, wrapped to the card width.'),
      status: {
        description: 'What you are open to right now, shown under your name with a dot in the accent color, e.g. "Open to new projects" or "Hiring designers". An organization with open roles shows "We\'re hiring" unless this is false.',
        anyOf: [localized(STATUS_LIMIT, 'The status.'), { const: false }],
      },
      organization: text(TEXT_LIMIT, 'Company you work for: shown after your title ("Designer · Acme") and saved in the vCard.'),
      email: { type: 'string', format: 'email', maxLength: 254, pattern: "^[A-Za-z0-9.!$'*+=^_`{|}~-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$", description: 'Enables "Get in touch" and "Copy email".' },
      phone: { type: 'string', pattern: pattern(PHONE), description: 'Digits, spaces and + ( ) - . only.' },
      website: webUrl('Your website.'),
      address: localized(ADDRESS_LIMIT, 'Street address, saved in the vCard. People show it on the card; organizations in the menu.'),
      hours: localized(HOURS_LIMIT, 'Opening or office hours, e.g. "Mon–Fri 09:00–18:00".'),
      location: localized(TEXT_LIMIT, 'Shown at the bottom of the card, e.g. "Berlin · Germany".'),
      logo: {
        description: `Small text art shown at the top of the card in the accent color: up to ${LOGO_LINES} lines, ${LOGO_WIDTH} columns wide. Text with line breaks, or an array of lines.`,
        anyOf: [{ type: 'string' }, { type: 'array', maxItems: LOGO_LINES, items: { type: 'string' } }],
      },
      cta: {
        type: 'object',
        additionalProperties: false,
        required: ['label', 'url'],
        description: 'The one thing visitors should do, e.g. "Book a demo": first in the menu, highlighted.',
        properties: {
          label: localized(BUSINESS_LIMITS.ctaLabel, 'Menu label.'),
          url: webUrl('Opened when chosen.'),
          hint: localized(BUSINESS_LIMITS.ctaHint, 'Shown under the menu.'),
        },
      },
      contacts: {
        type: 'array',
        maxItems: BUSINESS_LIMITS.contacts,
        description: 'Contacts by department (Sales, Support, Press): shown on the card and saved in the vCard.',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['label'],
          anyOf: [{ required: ['email'] }, { required: ['phone'] }, { required: ['url'] }],
          properties: {
            label: localized(BUSINESS_LIMITS.contactLabel, 'e.g. "Sales".'),
            email: emailField('Department email.'),
            phone: { type: 'string', pattern: pattern(PHONE), description: 'Digits, spaces and + ( ) - . only.' },
            url: webUrl('Department page.'),
          },
        },
      },
      clients: {
        type: 'array',
        maxItems: BUSINESS_LIMITS.clients,
        description: 'Client or partner names for a "Trusted by" line.',
        items: text(BUSINESS_LIMITS.client),
      },
      jobs: {
        type: 'array',
        maxItems: BUSINESS_LIMITS.jobs,
        description: 'Open roles: "Open roles (n)" in the menu, job listings on the web page, and list_open_roles for AI assistants.',
        items: {
          anyOf: [
            text(BUSINESS_LIMITS.jobTitle, 'Just the title.'),
            {
              type: 'object',
              additionalProperties: false,
              required: ['title'],
              properties: {
                title: localized(BUSINESS_LIMITS.jobTitle, 'e.g. "Senior Backend Engineer".'),
                location: localized(BUSINESS_LIMITS.jobLocation, 'e.g. "Berlin".'),
                remote: { enum: JOB_REMOTE },
                type: { enum: JOB_TYPES },
                salary: text(BUSINESS_LIMITS.salary, 'e.g. "€85–105k".'),
                description: localized(BUSINESS_LIMITS.jobDescription, 'What the role is about.'),
                url: webUrl('The application page.'),
                email: emailField('Where to ask about the role; defaults to the card\'s email.'),
                posted: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', format: 'date', description: 'Date posted, YYYY-MM-DD.' },
              },
            },
          ],
        },
      },
      sections: {
        type: 'array',
        maxItems: SECTION_LIMITS.sections,
        description: 'Lists the menu opens, such as Products, Projects, Talks or Open roles.',
        items: {
          type: 'object',
          required: ['title', 'items'],
          additionalProperties: false,
          properties: {
            title: localized(SECTION_LIMITS.title, 'Menu entry and list title.'),
            icon: { type: 'string', maxLength: 8, description: 'A single symbol for the menu entry.' },
            items: {
              type: 'array',
              minItems: 1,
              maxItems: SECTION_LIMITS.items,
              items: {
                anyOf: [
                  { type: 'string', minLength: 1, maxLength: SECTION_LIMITS.label },
                  {
                    type: 'object',
                    required: ['label'],
                    additionalProperties: false,
                    properties: {
                      label: localized(SECTION_LIMITS.label, 'Entry name.'),
                      description: localized(SECTION_LIMITS.description, 'Shown under the list when the entry is selected.'),
                      url: webUrl('Opened when the entry is chosen.'),
                    },
                  },
                ],
              },
            },
          },
        },
      },
      links: {
        type: 'array',
        description: 'Profile links. Well-known services (LinkedIn, GitHub, X, …) get their label and id automatically.',
        items: {
          anyOf: [
            webUrl('Profile URL.'),
            {
              type: 'object',
              required: ['url'],
              additionalProperties: false,
              properties: {
                url: webUrl('Profile URL.'),
                label: text(40, 'Label shown on the card.'),
                id: { type: 'string', pattern: '^[A-Za-z0-9-]+$', maxLength: 40, description: 'Used in card.fields and menu items (link:<id>).' },
                icon: { type: 'string', maxLength: 8, description: 'A single symbol, at most 2 columns wide.' },
              },
            },
          ],
        },
      },
      language: {
        description: 'Languages the card supports. A code alone means a single-language card.',
        anyOf: [
          langCode,
          {
            type: 'object',
            additionalProperties: false,
            properties: {
              default: { anyOf: [{ const: 'auto' }, langCode], default: 'auto', description: '"auto" uses the visitor\'s system language.' },
              available: { type: 'array', minItems: 1, items: langCode, default: ['en'] },
            },
          },
        ],
      },
      strings: {
        type: 'object',
        description: 'Your own interface texts per language, e.g. { "en": { "action.contact": "Start a project" } }.',
        propertyNames: { pattern: pattern(LANG_CODE) },
        additionalProperties: { type: 'object', additionalProperties: { type: 'string', maxLength: 200 } },
      },
      template: {
        description: 'A built-in template, or a template package (termcard-template-<name>) listed in the card\'s dependencies. Where a package template can\'t run (the web, AI assistants), the card uses the default template.',
        anyOf: [{ enum: Object.keys(templates) }, { type: 'string', pattern: TEMPLATE_PACKAGE.source }],
        default: 'classic',
      },
      layout: {
        description: 'A declarative layout with Termcard Kit blocks: a list of sections, each a block, a list of blocks or { columns, gap }.',
        type: 'array',
        minItems: 1,
        maxItems: LAYOUT_LIMITS.sections,
        items: {
          anyOf: [
            { enum: LAYOUT_BLOCKS },
            { type: 'array', minItems: 1, maxItems: LAYOUT_LIMITS.blocks, items: { enum: LAYOUT_BLOCKS } },
            {
              type: 'object',
              additionalProperties: false,
              required: ['columns'],
              properties: {
                columns: { type: 'array', minItems: 2, maxItems: LAYOUT_LIMITS.columns, items: { anyOf: [{ enum: LAYOUT_BLOCKS }, { type: 'array', minItems: 1, maxItems: LAYOUT_LIMITS.blocks, items: { enum: LAYOUT_BLOCKS } }] } },
                gap: { type: 'integer', minimum: LAYOUT_LIMITS.gapMin, maximum: LAYOUT_LIMITS.gapMax, default: 4 },
              },
            },
          ],
        },
      },
      theme: {
        description: 'A seasonal theme, or one with your own colors.',
        anyOf: [
          { enum: Object.keys(themes) },
          {
            type: 'object',
            additionalProperties: false,
            properties: { preset: { enum: Object.keys(themes) }, ...Object.fromEntries(THEME_ROLES.map((r) => [r, color])), background: { anyOf: [color, { type: 'array', items: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' }, minItems: 2, maxItems: 2, description: 'Two colors for a left-to-right gradient.' }] } },
          },
        ],
      },
      icons: { enum: ICON_SETS, default: 'none' },
      card: {
        description: 'false shows only the menu; an object fine-tunes the template.',
        anyOf: [
          { type: 'boolean' },
          {
            type: 'object',
            additionalProperties: false,
            properties: {
              ...Object.fromEntries(Object.entries(CARD_OPTIONS).map(([k, values]) => [k, { enum: values }])),
              splitName: { type: 'boolean' },
              accentRule: { type: 'boolean' },
              band: { type: 'boolean', description: 'A band in the accent color across the top of the card.' },
              labels: { type: 'boolean' },
              padding: { type: 'integer', minimum: 0, maximum: 8 },
              letterSpacing: { type: 'integer', minimum: 0, maximum: 3, description: 'Spaces between the letters of your name (spaced: 1, others: 0).' },
              width: { anyOf: [{ const: 'auto' }, { type: 'integer', minimum: 20, maximum: 120 }] },
              fields: { type: 'array', items: { type: 'string' }, description: 'website, email, phone, link ids and location, in display order.' },
            },
          },
        ],
      },
      menu: {
        description: 'false hides the menu; items sets which entries appear and in what order.',
        anyOf: [
          { type: 'boolean' },
          {
            type: 'object',
            additionalProperties: false,
            properties: {
              icons: {
                type: 'object',
                description: 'A symbol for each built-in entry, e.g. { "contact": "✉", "save": "★" }.',
                additionalProperties: false,
                properties: Object.fromEntries(MENU_ACTIONS.map((a) => [a, { type: 'string', maxLength: 8 }])),
              },
              links: {
                enum: LINK_DISPLAY,
                description: 'auto (the default for people): one entry per profile for one or two, one entry that opens them all from three. inline: always one entry per profile. list: always one entry (the default for organizations).',
              },
              items: {
                type: 'array',
                minItems: 1,
                items: {
                  anyOf: [
                    { enum: MENU_ACTIONS },
                    { type: 'string', pattern: '^link:[A-Za-z0-9-]+$' },
                    {
                      type: 'object',
                      required: ['label', 'url'],
                      additionalProperties: false,
                      properties: { label: localized(TEXT_LIMIT, 'Menu label.'), url: webUrl('Opened when chosen.'), hint: localized(TEXT_LIMIT, 'Shown under the menu.'), icon: { type: 'string', maxLength: 8, description: 'A single symbol shown before the entry.' } },
                    },
                  ],
                },
              },
            },
          },
        ],
      },
      mcp: { type: 'boolean', default: true, description: 'Let AI assistants read the card through MCP.' },
      credit: { type: 'boolean', default: false, description: 'Show a small "Made with Termcard" line under the card.' },
    },
  };
}

export const jsonSchemaText = () => `${JSON.stringify(buildJsonSchema(), null, 2)}\n`;
