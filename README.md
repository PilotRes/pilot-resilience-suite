# Pilot Resilience Suite

The start screen for the Pilot Resilience modules: Resilience Governance, the document-analysis API, Business Impact Analysis (BIA), Technology Impact Analysis (TIA) and Application Impact Analysis (AIA). It is a single static page (`index.html`) in English, Portuguese and Spanish.

Live page: https://pilotres.github.io/pilot-resilience-suite/

## How it connects to the modules

1. Open **Connections** and paste each module's web address.
2. The hub opens each module with `?org=<company ID>&org_name=<company name>&lang=<en|pt|es>`.
3. Addresses the visitor changes and the company ID are kept in their browser only. The hub calls each module's `/health` address for the status badge and sends no company data to it.

Force a language with a link such as `https://pilotres.github.io/pilot-resilience-suite/?lang=pt`.

Give each client a fixed company code in their hub link, so every module reopens the same assessment from any browser:
`https://pilotres.github.io/pilot-resilience-suite/?org=acme-pagamentos&org_name=Acme%20Pagamentos&lang=pt`
The code uses 1–64 letters, digits, `-`, `_` or `.`. Without one, the hub generates an ID per browser.

Built-in module addresses:
- API: https://pilot-resilience-api.onrender.com
- BIA: https://pilot-resilience-bia.onrender.com

The fields, codes and endpoints the modules share are set out in the Pilot Resilience shared data spec (schema version 0.1).

## Sign-in (Clerk)

`config.js` holds the Clerk **Publishable key**. While it is empty the hub works without sign-in. With a key, visitors sign in by invitation and see only their company's modules. Never put a Secret key (`sk_...`) in this repository.

The hub reads five claims from the Clerk session token:

```json
{
  "org_code": "{{org.public_metadata.org_code}}",
  "suite_role": "{{org.role}}",
  "modules": "{{org.public_metadata.modules}}",
  "plan_until": "{{org.public_metadata.plan_until}}",
  "platform_admin": "{{user.public_metadata.platform_admin}}"
}
```

Each organization's public metadata: `{ "org_code": "acme-pagamentos", "modules": ["bia"], "plan_until": "2027-12-31" }`. The plan is valid through the end of `plan_until` (UTC); a missing code, module or date locks the card. Locked cards are display only: each module must check the same claims on its own server.

`?org=` only picks which of the user's own companies to open. It never grants access.

`login.html` is the one sign-in page of the whole Suite (password, e-mail code, two-step setup, backup codes, choice of company). The hub and the modules have no sign-in form of their own: they send people to `login.html?next=<address>&lang=<en|pt|es>`, and the page brings them back with `?signed-in=1`. It only returns to this hub and to the addresses in `returnTo` (`config.js`); any other `next` goes to the hub. `mfa-texts.js` fills the two-step texts missing from Clerk's translations.

A test copy can run as a static site with this build command, so no `pk_test_` key enters the repository: `sh scripts/test-config.sh` (it reads `CLERK_PUBLISHABLE_KEY` and `RETURN_TO`, comma separated).

To try it locally, put the `pk_test_` key in `config.js`, run `python3 -m http.server 8080` (or `npx serve -l 8080`) in this folder and open http://localhost:8080. Do not publish the hub with a `pk_test_` key.

`vendor/` holds Clerk's own Portuguese and Spanish texts.

## Status

Prototype. The API, BIA, TIA and AIA open from the hub. Governance shows "Coming soon" until its portal is published: then add its address to `DEFAULTS` and set `ready:true` in `MODS` (`index.html`), add it to `returnTo` (`config.js`) and `governance` to the `modules` of the companies that have it. Each card's badge shows Online or Offline from the module's `/health` check; progress from `/summary` waits for single sign-on.
