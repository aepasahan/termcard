/**
 * The sample card behind `npx termcard demo`: John Doe, with example.com details, so anyone can
 * try Termcard without publishing anything.
 */
export const DEMO_CARD = {
  name: 'John Doe',
  title: { en: 'Product designer', tr: 'Ürün tasarımcısı', de: 'Produktdesigner', es: 'Diseñador de producto', fr: 'Designer produit', ja: 'プロダクトデザイナー' },
  organization: 'Acme Studio',
  tagline: 'Calm software, clear systems',
  status: { en: 'Open to new projects', tr: 'Yeni projelere açık', de: 'Offen für neue Projekte', es: 'Disponible para nuevos proyectos', fr: 'Ouvert à de nouveaux projets', ja: '新しいプロジェクト募集中' },
  email: 'john@example.com',
  website: 'https://example.com',
  location: { en: 'New York · United States', tr: 'New York · ABD', de: 'New York · USA', es: 'Nueva York · Estados Unidos', fr: 'New York · États-Unis', ja: 'ニューヨーク · アメリカ' },
  language: { available: ['en', 'tr', 'de', 'es', 'fr', 'ja'] },
  theme: 'frost',
  icons: 'symbols',
  mcp: false,
};
