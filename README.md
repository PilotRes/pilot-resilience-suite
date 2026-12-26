# Pilot Resilience Suite

The start screen for the Pilot Resilience modules. It is a static site in English, Portuguese and Spanish: the hub is `index.html`, the sign-in page is `login.html` and the AI Contingency module lives in `ai/`.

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

`config.js` holds the Clerk **Publishable key**. While it is empty the hub works without sign-in. With a key, visitors sign in by invitation and see only their company's modules. Before the sign-in the page names no module: no cards, no steps, and the status shows only the access and one line for all modules. `ai/gate.js` does the same for the AI Contingency page. This hides the screen only: this repository and the page's files are public, so nothing confidential may be written in them. Never put a Secret key (`sk_...`) in this repository.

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

`login.html` is the one sign-in page of the whole Suite (password, e-mail code, two-step setup, backup codes, choice of company). The hub and the modules have no sign-in form of their own: they send people to `login.html?next=<address>&lang=<en|pt|es>`, and the page brings them back with `?signed-in=1`. It only returns to this hub and to the addresses in `returnTo` (`config.js`); any other `next` goes to the hub. The link of an invitation sent by an approval also opens it (`__clerk_ticket`): the person creates the password there and ends in the hub. `mfa-texts.js` fills the two-step texts missing from Clerk's translations.

`request.html` is the public form "Request a proposal", linked from the closed hub and from `login.html`. It sends the request to the BIA service (`modules.bia` in `config.js`), where only Pilot Resilience reads and approves it at `/requests`; the "Requests" button in the header is for the platform administrator. With a `pk_test_` key it warns that requests may be lost and points to the contact page. The codes of the services must match `public/access-options.js` of the BIA repository.

`reviews.html` is for Pilot Resilience only (link "Reviews" of the hub, with the number waiting): one list of what clients sent for review in BIA, TIA, AIA, DRP, Governance, Third parties and Climate risk, and of the tabletops requested in Training. It only lists and links (`GET /api/platform/reviews` of each service, which checks the session again); the report is read and decided in its own module. Incidents are never listed: Pilot Resilience does not see them.

`companies.html` is for Pilot Resilience only (link "Companies" of the hub): it ends the access of a company and, at the end of the contract, deletes its data in the 11 services and removes it from the sign-in service. Each service checks the session again and accepts this page's address through `HUB_ORIGINS` (`BIA_CORS_ORIGINS` in the API).

A test copy can run as a static site with this build command, so no `pk_test_` key enters the repository: `sh scripts/test-config.sh` (it reads `CLERK_PUBLISHABLE_KEY` and `RETURN_TO`, comma separated).

To try it locally, put the `pk_test_` key in `config.js`, run `python3 -m http.server 8080` (or `npx serve -l 8080`) in this folder and open http://localhost:8080. Do not publish the hub with a `pk_test_` key.

`vendor/` holds Clerk's own Portuguese and Spanish texts.

## Modules

| Card | Code in `modules` | Where it lives |
|---|---|---|
| Resilience Governance | `governance` | `pilot-resilience-governance` |
| Document Reading (the API) | `api` | `pilot-resilience-api` |
| Process Mapping | `mapping` (a page of the BIA portal, contracted on its own) | `pilot-resilience-bia` |
| Risk Assessment | `bia` (a page of the BIA portal) | `pilot-resilience-bia` |
| BIA, TIA, AIA | `bia`, `tia`, `aia` | one repository each |
| Business Continuity Plan | `bcp` | `pilot-resilience-bcp` ("Coming soon" where `modules` of `config.js` does not have its address) |
| Disaster Recovery Plan | `drp` | `pilot-resilience-drp` |
| Awareness and Training | `training` | `pilot-resilience-training` |
| Incident and Crisis Management | `incidents` | `pilot-resilience-incidents` |
| AI Contingency | `aic` | `ai/` in this repository |
| Third-Party Resilience | `tpr` | `pilot-resilience-tpr` |
| Exercises and Tests | `exercises` | `pilot-resilience-exercises` |
| Climate Risk | `climate` | `pilot-resilience-climate` |

Process Mapping is contracted on its own: the BIA does not include it. The BIA, Risk Assessment, TIA, AIA and Climate modules show it as the first item of their start page, with the link when the plan has `mapping` or a button to add it.

## Plans and pricing

The first row, every button to add a module (in the hub and in the modules) and `plans.html#addons` lead to `plans.html`: plans, price per document and additional modules, in the three languages. Prices are in `PLANS`, `TERMS` (contract length: 5% off for six months, 15% for a year) and `DOCS` of that file (and the starting price in `planFrom` of `index.html`). Nothing is charged there: the buttons open `request.html?plan=<code>`, which fills in the plan.

## Service status

Below the cards, everyone sees the status of the access (sign-in) and of each module. The access is checked every minute; the modules when the page opens and with **Check again**, so an open page does not keep them awake. Pilot Resilience accounts also see whether each module's daily security copy is up to date (`backup` in `/health`). When the Incidents module says `contingency: true` in `/health`, the hub shows a link straight to it.

## AI Contingency module (`ai/`)

The user picks the AI they use and the one they want as backup (Claude, ChatGPT, Gemini, Microsoft Copilot, Perplexity, Mistral, Grok or another). The page writes a procedure to extract, encrypt, back up, check and recover the data, followed by validation tests.

- `ai/content.js` holds the platform facts, the commands for each system and the step text in the three languages. `ai/index.html` is the screen.
- Platform menus change. Review `aiPlatforms` regularly and update `AI_CHECKED`, which the page shows to the user. Facts marked `ok: false` were not confirmed on an official page, and the screen says so.
- Progress is kept in the browser only, per company code. The page never receives the user's data, passwords or exports.
- Direct link: `https://pilotres.github.io/pilot-resilience-suite/ai/?src=claude&tgt=perplexity&lang=pt`

## Status

Prototype. Each card's badge shows Online or Offline from the module's `/health` check; progress from `/summary` is still to come.

## Sign-out without use

`idle.js` ends the session of the whole Suite after 15 minutes without mouse, keyboard or touch, with a warning 1 minute before; then `login.html?idle=1` says why and brings the person back. The file is the same in the hub and in every module: change it in all of them together. The time of the last use travels between modules in the person's Clerk profile (`unsafeMetadata.pr_active`), written at most every 2 minutes. Clerk's own limits (15 minutes with the Suite closed, 12 hours in total) are set in Clerk.
