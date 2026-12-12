// termcard-template-neon: an example Termcard Kit template. A card uses it with
//   "template": "termcard-template-neon"   (and the package in the card's dependencies)
// Try it without publishing: npx termcard preview card.config.json --template ./termcard-template-neon
//
// render(config, ctx) returns the card's lines; ctx.kit holds the building blocks of the same termcard
// version that draws the card. Only use what the config and the kit give you: a template draws, it
// doesn't fetch, write or run anything else.

export default {
  name: 'neon',
  api: 1,
  render(config, { kit, lang, iconSet }) {
    const ctx = kit.context(config, lang, { iconSet });
    const card = { ...config.card, border: 'double', padding: 3, spacing: 'relaxed', labels: false, width: 'auto' };

    // The name, centered over a rule as wide as the widest line of the header.
    const head = [...kit.blocks.name(config, { ...card, nameStyle: 'spaced', splitName: false }, lang), ...kit.blocks.role(config, ctx), ...kit.blocks.status(config, ctx)];
    const width = Math.max(...head.map(kit.widthOf));
    const center = (line) => [kit.seg(' '.repeat(Math.floor((width - kit.widthOf(line)) / 2))), ...line];
    const top = [...head.map(center), [kit.seg('━'.repeat(width), 'accent')]];

    // Contacts on the left, a QR code for the website (or email) on the right, if there is room.
    const contacts = kit.blocks.contacts(config, card, ctx);
    const target = config.website ?? (config.email && `mailto:${config.email}`);
    const qr = target ? kit.blocks.qr(target, { quiet: 1 }) : [];
    const body = (qr.length && kit.beside(contacts, qr, 4, 90)) || contacts;

    return kit.frameCard(kit.stack([top, kit.blocks.description(config, ctx, Math.max(width, 40)), body]), card);
  },
};
