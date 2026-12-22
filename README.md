# Pilot Resilience Suite

The start screen for the Pilot Resilience modules: the document-analysis API, Business Impact Analysis (BIA), Technology Impact Analysis (TIA) and Application Impact Analysis (AIA), plus the AI Contingency module. It is a static site in English, Portuguese and Spanish: the hub is `index.html` and the AI Contingency module lives in `ai/`.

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

## AI Contingency module (`ai/`)

The user picks the AI they use and the one they want as backup (Claude, ChatGPT, Gemini, Microsoft Copilot, Perplexity, Mistral, Grok or another). The page writes a procedure to extract, encrypt, back up, check and recover the data, followed by validation tests.

- `ai/content.js` holds the platform facts, the commands for each system and the step text in the three languages. `ai/index.html` is the screen.
- Platform menus change. Review `aiPlatforms` regularly and update `AI_CHECKED`, which the page shows to the user. Facts marked `ok: false` were not confirmed on an official page, and the screen says so.
- Progress is kept in the browser only, per company code. The page never receives the user's data, passwords or exports.
- Direct link: `https://pilotres.github.io/pilot-resilience-suite/ai/?src=claude&tgt=perplexity&lang=pt`

## Status

Prototype. TIA and AIA are marked "Coming soon". Each card's badge shows Online or Offline from the module's `/health` check; progress from `/summary` waits for single sign-on.
