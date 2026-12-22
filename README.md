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

## Third-Party Resilience (`third-parties/`)

A page of this site, opened from the hub after the BIA. It has no server.

1. The visitor imports the file from the BIA button "Download BIA data (JSON)", picks which third parties to bring in and allows them to be stored.
2. For each third party they answer whether a contingency exists (tested, not tested, partly, no, don't know), by typing or by voice.
3. The page compares the time the contingency takes to start with the RTO and MTPD of every process that depends on the third party.

Data is kept in the visitor's browser only, one record per company code, with CSV export and a backup file. Voice uses the browser's own speech recognition, after a notice; some browsers send the audio to their maker. There is no internet search for alternative suppliers yet.

Tests: `node --test third-parties/rules.test.mjs`

## Status

Prototype. TIA and AIA are marked "Coming soon". Each card's badge shows Online or Offline from the module's `/health` check; progress from `/summary` waits for single sign-on.
