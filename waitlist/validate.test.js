import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateSignup, sameSecret, toCsv } from './validate.js';

const ok = { email: ' Ada@Example.com ', tiers: ['pro', 'team', 'pro', 'nope'], organization: 'Acme\u001b[31m Labs', lang: 'tr', consent: true };

test('a sign-up is cleaned: lower-case email, known plans once, no control characters', () => {
  assert.deepEqual(validateSignup(ok).signup, { email: 'ada@example.com', tiers: ['pro', 'team'], organization: 'Acme[31m Labs', lang: 'tr' });
  assert.deepEqual(validateSignup({ ...ok, tiers: undefined, tier: 'service', lang: 'Turkish' }).signup.tiers, ['service']);
  assert.equal(validateSignup({ ...ok, lang: 'Turkish' }).signup.lang, '');
});

test('consent, a valid email and a plan are required; bots are turned away', () => {
  assert.equal(validateSignup({ ...ok, consent: 'yes' }).error, 'consent is required');
  for (const email of ['', 'ada', 'ada@example', 'a b@example.com', `${'a'.repeat(250)}@example.com`, 'ada@exa"mple.com']) {
    assert.equal(validateSignup({ ...ok, email }).error, 'email is not valid', email);
  }
  assert.match(validateSignup({ ...ok, tiers: ['enterprise'] }).error, /pick one/);
  assert.equal(validateSignup({ ...ok, website: 'http://spam' }).error, 'invalid request');
  assert.equal(validateSignup([]).error, 'invalid request');
});

test('admin token comparison and CSV export', () => {
  assert.ok(sameSecret('abc', 'abc'));
  assert.ok(!sameSecret('abc', 'abd') && !sameSecret('', '') && !sameSecret('abc', undefined) && !sameSecret('ab', 'abc'));
  const csv = toCsv([{ email: 'a@b.co', tiers: 'pro,team', organization: '=HYPERLINK("x")', lang: 'en', created_at: 't', updated_at: 't' }]);
  assert.equal(csv, 'email,tiers,organization,lang,created_at,updated_at\na@b.co,"pro,team","\'=HYPERLINK(""x"")",en,t,t\n');
});
