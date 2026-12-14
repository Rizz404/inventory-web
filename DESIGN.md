---
name: Inventory
description: Asset inventory web client where every asset is a printed label and every movement is a waybill.
colors:
  paper: "#f7f7f4"
  label: "#ffffff"
  ink: "#151515"
  ink-2: "#4a4843"
  ink-3: "#6b6860"
  rule: "#dcdad3"
  rule-strong: "#b9b6ac"
  kraft: "#8a6a48"
  kraft-100: "#efe6d6"
  kraft-200: "#e2d3b8"
  kraft-300: "#cdb690"
  kraft-ink: "#3d2e1e"
  sticker: "#ff5a1f"
  sticker-hover: "#f04a0f"
  sticker-ink: "#b0380b"
  sticker-tint: "#ffe7dc"
  ledger: "#1f6f5c"
  ledger-tint: "#dcefe8"
  danger: "#b42318"
  danger-tint: "#fde8e6"
typography:
  headline:
    fontFamily: "Archivo, Noto Sans JP, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, Noto Sans JP, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.02em"
  stat:
    fontFamily: "Archivo, Noto Sans JP, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Archivo, Noto Sans JP, Hiragino Sans, Yu Gothic UI, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, Noto Sans JP, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
  code:
    fontFamily: "B612 Mono, ui-monospace, Noto Sans JP, monospace"
    fontSize: "0.92em"
    fontWeight: 700
    letterSpacing: "0.02em"
rounded:
  sm: "3px"
  md: "5px"
  lg: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.sticker-hover}"
  button-default:
    backgroundColor: "{colors.label}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "36px"
  button-default-hover:
    backgroundColor: "{colors.kraft-100}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.label}"
    rounded: "{rounded.md}"
    height: "36px"
  field:
    backgroundColor: "{colors.label}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  panel:
    backgroundColor: "{colors.label}"
    rounded: "{rounded.lg}"
  chip-ok:
    backgroundColor: "{colors.ledger-tint}"
    textColor: "{colors.ledger}"
    rounded: "{rounded.sm}"
    height: "24px"
  chip-attention:
    backgroundColor: "{colors.sticker-tint}"
    textColor: "{colors.sticker-ink}"
    rounded: "{rounded.sm}"
    height: "24px"
  chip-sticker:
    backgroundColor: "{colors.sticker}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "24px"
  chip-gone:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    height: "24px"
  rail:
    backgroundColor: "{colors.kraft-200}"
    textColor: "{colors.kraft-ink}"
    width: "240px"
---

# Design System: Inventory

## Overview

**Creative North Star: "Waybill & Asset Label"**

Every asset is a printed thermal label and every movement is a waybill with an origin and a destination. The interface is a warehouse desk: white label stock on pale paper, a kraft-cardboard rail for navigation, ink-black text, and one loud colour, the orange priority sticker, saved for what needs action. Brand lives in the details operators touch all day (codes set in an OCR-style mono, routing strips, the perforated edge on a label), not in decoration.

Density is operational. Tables and lists carry the work; statistics sit in hairline-divided tile rows; forms are plain web controls in dialogs. Phones get the same content as cards, a bottom tab bar with a central Scan action, and a scanner page designed for one-handed use. The system refuses the default white-sidebar SaaS admin with a blue accent and identical card grids.

**Key Characteristics:**
- Thermal-label white surfaces on paper, kraft rail as the second neutral layer.
- One attention colour (sticker orange) for primary actions, critical and expiring states.
- Ledger green for OK/active, solid black for gone (disposed, lost, stopped).
- OCR-style mono only for codes: asset tags, serials, location and category codes.
- Hairline rules and square-ish corners; the perforated edge appears only on label surfaces.
- Standard web controls everywhere; no custom-drawn inputs.

## Colors

A paper-and-ink neutral system with a kraft secondary layer and a single high-energy accent.

### Primary
- **Priority Sticker Orange** (sticker): primary buttons, the "Act now" sticker on tiles, critical priority, the scanner guide frame, the unread badge. Ink text sits on it, never white.
- **Sticker Ink** (sticker-ink): the same orange as text on paper (expiring warranty dates, overdue counts, negative net movement).
- **Sticker Tint** (sticker-tint): attention chip and row backgrounds (open issues, high priority, unread notifications).

### Secondary
- **Ledger Green** (ledger, ledger-tint): OK and active states, success results, "found" scan results, positive net movement.

### Tertiary
- **Kraft Cardboard** (kraft, kraft-100/200/300, kraft-ink): the navigation rail, hover fills on buttons and rows, neutral chips (medium priority, paused, staff role).

### Neutral
- **Paper** (paper): the page background behind everything.
- **Label White** (label): panels, tables, dialogs, inputs, the thermal label.
- **Ink** (ink): body text, primary icons, the "gone" chip background.
- **Ink 2 / Ink 3** (ink-2, ink-3): secondary text (8.6:1 on paper) and tertiary text or placeholders (5.3:1 on paper).
- **Rule / Rule Strong** (rule, rule-strong): hairline dividers and input or button borders.
- **Danger** (danger, danger-tint): destructive buttons, errors, damaged condition, failed results.

**The One Sticker Rule.** Sticker orange marks the single most important action or the states that need someone now. If more than one thing on a screen is orange, one of them is wrong.

**The Ink-On-Orange Rule.** Text on sticker orange is always ink (#151515); white on orange fails contrast.

## Typography

**Body Font:** Archivo (variable, latin and latin-ext) with Noto Sans JP, Hiragino Sans and Yu Gothic UI for Japanese.
**Code Font:** B612 Mono, an OCR-style face, with ui-monospace and Noto Sans JP fallbacks.

**Character:** A sturdy working grotesk for everything a person reads, and a machine-readable mono only for what a scanner or a label would print.

### Hierarchy
- **Headline** (600, 1.5rem): page titles in the content header.
- **Stat** (600, 1.875rem, tabular figures): numbers in statistics tiles.
- **Title** (600, 1rem): section headings above panels and dialog titles.
- **Body** (400, 0.9375rem, 1.5): default text, table cells use 0.875rem.
- **Label** (600, 0.75rem): chips and small metadata.
- **Code** (B612 Mono, 700 for tags): asset tags, serials and codes, always with the `code` treatment.

**The Codes-Only Mono Rule.** B612 Mono is used for identifiers a person might type or scan (tags, serials, codes, the reset code input) and nothing else.

Japanese uses strict line breaking and breaks long runs anywhere, since it has no spaces between words.

## Layout

Desktop: a 240px kraft rail on the left (grouped nav: Overview, Assets, Operations, Master data, Admin), a sticky top bar (global asset search, language, notifications, sign out) and a content column with 32px side padding. Statistics are rows of 2–4 tiles in one panel with hairline dividers; detail pages split into a 26rem label column and a flexible history column at `xl`.

Phone (below `lg`): the rail becomes a drawer, a fixed 64px bottom tab bar holds four destinations around a raised central Scan button, and content gets 112px bottom padding so nothing hides under it. Tables become stacked cards below `sm`; toolbars wrap. Breakpoints are Tailwind's defaults (sm 640, md 768, lg 1024, xl 1280).

Spacing follows a 4px base; panels use 16px (phone) to 20px (desk) internal padding, sections are 24–32px apart.

## Elevation & Depth

Flat by default, with tonal layering (paper → label white → kraft) doing most of the work. One shadow exists: the label shadow (`0 1px 2px rgb(21 21 21 / 0.06), 0 6px 16px -6px rgb(21 21 21 / 0.14)`), used for the thermal label, the active rail item, dialogs, menus and the sticky bulk-action bar.

**The Lift-Means-Label Rule.** Only things that behave like a physical label or float above the page (dialogs, menus) get the shadow. Panels and tables stay flat with a hairline border.

## Shapes

Square-ish corners: 3px for chips, 5px for buttons and inputs, 8px for panels and dialogs. Borders are 1px hairlines. The perforated tear edge (a row of paper-coloured dots along the bottom) appears only on thermal label surfaces. Avatars and the central Scan button are the only circles.

## Components

### Buttons
- **Shape:** 5px radius, 36px tall (32px compact in rows and bars), 14px horizontal padding, 1px rule-strong border.
- **Primary:** sticker orange with ink text; hover deepens to sticker-hover.
- **Default:** label white with ink text; hover fills kraft-100.
- **Ghost:** transparent border and background, kraft-100 hover; icon-only row actions use it with an accessible label.
- **Danger:** danger red with white text, for confirmed destructive actions only.
- **Focus:** a 2px ink outline offset 2px on every interactive element.

### Chips
- **Style:** 24px tall, 3px radius, 0.75rem semibold, no border except the outline chip (closed, completed, low notification priority).
- **Tones:** OK (ledger on ledger-tint), neutral (kraft-ink on kraft-100), attention (sticker-ink on sticker-tint), sticker (ink on sticker) for critical and urgent, gone (paper on ink) for disposed, lost and stopped, bad (danger on danger-tint).

### Cards / Containers
- **Panel:** label white, 8px radius, 1px rule border, no shadow. Lists inside panels use hairline row dividers.
- **Stat row:** one panel split into 2–4 tiles; a tile can link to the filtered list it summarises and carry the orange sticker.

### Inputs / Fields
- **Style:** label white, 1px rule-strong border, 5px radius, 36px tall, ink-3 placeholder, orange caret.
- **Focus:** ink outline at 0 offset. **Error:** danger border, message below linked with `aria-describedby`.
- **Translation editor:** a fieldset with en-US / id-ID / ja-JP tabs; only the current UI language is required.
- **Entity picker:** a search combobox with code + name options and a clear button.

### Navigation
- **Rail:** kraft-200 background, kraft-ink text, 36px items with icon and label; the active item becomes a label-white tab with the label shadow.
- **Bottom tabs (phone):** label white bar with four items and a 56px sticker-orange Scan button raised above it.

### Thermal Label (signature)
Asset detail headers and scan results render as a printed label: a 96px Data Matrix square, the tag in B612 Mono bold, the asset name, a meta line, a status sticker, the label shadow and a perforated bottom edge.

### Waybill Strip (signature)
A movement is a routing strip: optional tag and name, then FROM and TO stops as bordered boxes with location and person icons, an orange arrow between them, and the date and mover on the right.

### Data Visualisation
Charts use ink first, then ledger, sticker and kraft; axes in ink-3, grid in rule. Every chart sits in a panel figure with a caption and a visually hidden table of the same numbers.

## Do's and Don'ts

### Do:
- **Do** render asset identity as the thermal label and movements as waybill strips wherever they appear.
- **Do** use B612 Mono for every tag, serial and code, and only for those.
- **Do** keep sticker orange for the primary action and states that need action now, with ink text on it.
- **Do** pair every chart and map with a text alternative (table or list).
- **Do** keep standard web controls; style them, don't replace them.

### Don't:
- **Don't** use white text on sticker orange.
- **Don't** add shadows to ordinary panels or tables.
- **Don't** put the perforated edge on anything that is not a label.
- **Don't** introduce a blue accent or a white sidebar.
- **Don't** set prose or labels in the mono face.
