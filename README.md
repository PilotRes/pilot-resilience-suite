# Pilot Resilience Suite

The start screen for the Pilot Resilience modules: the document-analysis API, Business Impact Analysis (BIA), Technology Impact Analysis (TIA) and Application Impact Analysis (AIA). It is a single static page (`index.html`) in English, Portuguese and Spanish.

Live page: https://pilotres.github.io/pilot-resilience-suite/

## How it connects to the modules

1. Open **Connections** and paste each module's web address.
2. The hub opens each module with `?org=<company ID>&org_name=<company name>&lang=<en|pt|es>`.
3. Addresses and the company ID are kept in the visitor's browser only. Nothing is sent to a server by the hub itself.

Force a language with a link such as `https://pilotres.github.io/pilot-resilience-suite/?lang=pt`.

The fields, codes and endpoints the modules share are set out in the Pilot Resilience shared data spec (schema version 0.1).

## Status

Prototype. TIA and AIA are marked "Coming soon". Module status shows whether an address is set, not whether the system is online.
