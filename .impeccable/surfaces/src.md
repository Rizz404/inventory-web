---
version: 1
slug: "src"
primary_target: "src"
related_targets: []
---

## Scope

Whole authenticated app shell and every Operate screen of inventory-web (Admin, Staff, Employee), plus the login screen. Mode: Operate.

## Audience and job

Admin at a desk managing master data and assets; Staff on a phone scanning and moving assets; Employee checking own assets and reporting issues. Real visitor: portfolio reviewer switching demo roles.

## Direction contract

THESIS: Every asset is a printed label and every movement is a waybill with an origin and destination. Refuses the default white-sidebar SaaS admin with a blue accent and identical card grid.

OWN-WORLD: Thermal-label white work surfaces (#f7f7f4) with ink-black text (#151515); a kraft-cardboard tinted rail (#8a6a48 family) as the second neutral layer; priority-sticker orange (#ff5a1f) for attention, warranty-expiring, critical and the primary action; ledger green (#1f6f5c) for OK/active; solid black chips for disposed/lost. Working grotesk for UI, OCR-B style monospace only for codes (asset tags, serials, location and category codes), Noto Sans JP fallback. Square-ish corners, hairline rules, perforated edge only on label surfaces. Standard web controls everywhere.

STORY: The visitor logs in, sees at once how many assets exist, which need attention (maintenance, warranty, open issues), finds any asset by tag or name, opens it to see where it is, who holds it, and its history, then acts: move, scan, report, schedule.

FIRST VIEWPORT: Desktop dashboard: kraft rail left with nav grouped (Overview, Assets, Operations, Master data, Admin); top bar with global asset search, language switch, notifications, user. Content: a row of 4 stat tiles (total, maintenance, warranty <30d, open issues) with the attention tile carrying an orange sticker; below, a two-column split: "Needs attention" list (warranty and issues) and "Recent movements" rendered as compact waybill routing strips FROM → TO. Primary action "New asset" top-right of the content header. Mobile: rail becomes bottom tab bar with a central Scan action.

FORM: Waybill & Asset Label, grounded candidate 6 of 7 (assigned by roll), seed:2faae5ec684c9913. Signature move: asset detail header and scan result render as a thermal label (Data Matrix image, OCR-B tag, perforated edge); movements render as waybill routing strips.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Finish review (2026-12-14)

Verdict: **ships, with a pending authenticated visual pass.** Rendered at 1440×900 and 375×812: sign-in and password reset match the direction contract (kraft panel, thermal sample label with perforated edge, single sticker-orange action, ink-on-orange, B612 Mono only on codes, no overflow at 375px, visible focus ring). Authenticated screens were reviewed in code and by an accessibility audit (drawer modal behaviour, 3:1 field borders, reduced-motion spinners, popovers kept on screen, chart colours ≥3:1) but not screenshotted, because signing in was out of scope for automated browsing. DESIGN.md and `.impeccable/design.json` document the system. No raster assets ship besides the inline sample Data Matrix (generated SVG) and fonts already in the repo.

## Unresolved

Exact font files (OCR-B licensing vs a free substitute), dark mode (not in first build).
