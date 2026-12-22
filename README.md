# Pilot Resilience Suite

The start screen for the Pilot Resilience modules: the document-analysis API, Business Impact Analysis (BIA), Technology Impact Analysis (TIA) and Application Impact Analysis (AIA). It is a single static page (`index.html`) in English, Portuguese and Spanish.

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

## Incident and crisis module (`incidents/`)

A page of this site, opened from the hub with the same `org`, `org_name` and `lang`. It covers declaring an incident, RTO clocks per affected service, timeline, roles and actions, crisis assessment and committee, decision log, situation reports, message approval, authority deadlines and the post-incident review.

- `model.js`: rules, with no DOM or storage. `store.js`: the only file that saves data. `app.js`: interface. `i18n.js`: EN/PT/ES.
- Services and RTOs can be imported from the TIA data file (`pilot-resilience-tia`). A file of another company is refused.
- **Data stays in the visitor's browser** (`localStorage`, one record per company). There is no login, alerting or sharing between people yet. That needs a server like the other portals: replace `store.js` and reuse `model.js`.
- Regulatory deadlines are starting points; legal confirms whether each applies.

Run `npm test` for the rules and translations. To open it locally: `python3 -m http.server`, then `/incidents/`.

## Status

Prototype. TIA and AIA are marked "Coming soon". Each card's badge shows Online or Offline from the module's `/health` check; progress from `/summary` waits for single sign-on.
