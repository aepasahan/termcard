# Waitlist

Sign-ups for Termcard's paid plans from [termcard.dev/pricing](https://termcard.dev/pricing),
served at `https://api.termcard.dev` by a Cloudflare Worker. Sign-ups are stored in one Durable
Object with SQLite storage: the email address, the plans picked, an optional organization name, the
page language and two timestamps. No IP address or browser details are kept; the per-IP rate
limit (5 sign-ups a minute) is counted by Cloudflare and not stored.

| Route | |
| --- | --- |
| `POST /waitlist` | `{ email, tiers: ["pro" \| "team" \| "service"], organization?, lang?, consent: true }`. Only from termcard.dev. Same answer for new and known addresses. |
| `GET /waitlist/stats` | Totals per plan, no addresses. Cached for 5 minutes. |
| `GET /waitlist/export` | CSV of every sign-up. Needs `Authorization: Bearer <ADMIN_TOKEN>`. |
| `POST /waitlist/delete` | `{ "email": "…" }` removes an address (for deletion requests). Needs the token. |

## Deploy

**Actions → Deploy waitlist** runs on every push to `main` that changes `waitlist/`, or by hand.
It uses the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets of the remote MCP server and
creates the `api.termcard.dev` DNS record.

To read or delete sign-ups, add a long random repository secret `WAITLIST_ADMIN_TOKEN`
(e.g. `openssl rand -hex 32`) and run the workflow once. Then:

```bash
curl -H "Authorization: Bearer $TOKEN" https://api.termcard.dev/waitlist/export -o waitlist.csv
```

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" -d '{"email":"someone@example.com"}' https://api.termcard.dev/waitlist/delete
```

Tests: `node --test waitlist/validate.test.js`.
