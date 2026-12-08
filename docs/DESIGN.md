---
name: VOC
description: Invoice factoring for Ecuadorian SMEs. Calm neobank surfaces (white cards on a warm light grey) where every invoice is one bar cut into today, cost and balance.
colors:
  bg: "#f3f3f1"
  surface: "#ffffff"
  soft: "#f6f6f3"
  track: "#ebebe7"
  ink: "#0b0b0b"
  mute: "#62625e"
  line: "#e8e8e4"
  line2: "#d3d3ce"
  rail: "#0b0b0b"
  rail-ink: "#f0f0ec"
  rail-mute: "#8d8d88"
  rail-line: "#262625"
  cost: "#9a9a95"
  go: "#1f7a4d"
  warn: "#9a6412"
  bad: "#b3261e"
colors-dark:
  bg: "#0d0d0c"
  surface: "#161615"
  soft: "#1c1c1b"
  track: "#222220"
  ink: "#f0f0ec"
  mute: "#a3a39e"
  line: "#262624"
  line2: "#3a3a37"
  go: "#4cb27c"
  warn: "#e0a84a"
  bad: "#f07a70"
typography:
  family: "Geist, Helvetica Neue, Helvetica, Arial, sans-serif"
  numeral-hero: { weight: 300, size: "clamp(44px, 5.6vw, 80px); inside cards clamp(34px, 12.5cqi, 84px)", tracking: "-0.045em" }
  numeral-mid: { weight: 400, size: "clamp(28px, 3vw, 40px)", tracking: "-0.03em" }
  headline: { weight: 500, size: "clamp(28px, 3.4vw, 40px)", tracking: "-0.03em" }
  title: { weight: 500, size: "18px", tracking: "-0.015em" }
  body: { weight: 400, size: "16px", line-height: 1.5, feature: "tnum" }
  label: { weight: 400, size: "13px", color: mute }
rounded:
  card: "18px (16px on phones)"
  control: "12px"
  pill: "999px"
motion:
  ease: "cubic-bezier(.23,1,.32,1)"
  view-enter: "260ms, translateY(6px) + blur(2px) + fade"
  indicator: "250ms slide"
  press: "scale(.97), 120-160ms"
---

# Design System: VOC

## Overview

**North star: "A bank that explains every cent, calmly."**

VOC keeps the sober black, white and grey of a modern bank, set on a warm light-grey ground with white cards that lift slightly off it. The structure that the earlier Swiss-grid version drew as background hairlines now lives in the cards themselves. Numbers carry the hierarchy: the biggest thing on any screen is a light-weight figure.

The signature is still the split bar, *la factura partida*. Every invoice is one proportional bar cut into what the SME receives today (ink), what VOC charges (grey hatch) and what arrives when the payer pays (green). It appears on the auth panel, home, offer, collections and in the operator panel.

## Colors

Every content token is a `light-dark()` pair on `:root`, so the app follows the system theme. The user can also force a theme in **Cuenta → Apariencia**, which sets `data-theme` on `<html>`. The desktop rail, the cupo card, the SMS toast and the auth side panel use fixed rail tokens and stay black in both themes.

**Named rules**
- **Green means arrival.** Green marks money that reaches the SME (the saldo segment, "cobrada", positive amounts, semáforo verde) and nothing else. It is never used for buttons or as decoration.
- **Alarm budget.** Amber and red appear only for the semáforo, warnings, errors and the vencida state.
- **Inverse emphasis.** Primary buttons, the active step and "por cobrar" are ink-filled. In dark mode they invert to light on dark.

## Typography

Geist at 300 for hero figures, 400 for body text and 500 for headings and emphasis; 600 is used only for the wordmark. Tabular figures are on everywhere (`font-variant-numeric: tabular-nums` on `body`). Labels are 13px in mute, in sentence case, never uppercase. Hero figures inside cards size by container width (`cqi`) so a long amount never overflows a narrow card.

## Layout

- **Desktop:** a 256px sticky black rail beside a centered page of max 1240px. Content sits on a 12-column grid with 16px gaps; cards span 3, 4, 6, 8 or 12 columns.
- **Under 980px:** the rail becomes a translucent, blurred top bar plus a fixed five-tab bottom bar. Both respect safe areas, and all spans collapse to full width except the two home stat cards, which share a row.
- **Under 600px:** card padding drops to 20px. Tables marked `.stack` reflow into labelled rows, the split legend stacks with right-aligned values, and the contract dialog becomes a bottom sheet.

## Elevation and shape

- Cards: white surface, 18px radius, and a three-part shadow (1px ring, 1px contact, soft 32px drop). In dark mode the drop disappears and the ring becomes a visible `#262624` border.
- Controls: pills for buttons, chips, marks, segmented tabs and steps; 12px radius for fields and OTP cells; 14px for bank options and the contract document.
- The split bar has 12px outer corners, 4px inner corners and 3px gaps.

## Components

- **Buttons:** ink pill, 48px tall (38px small). Hover lightens slightly, only on devices with a mouse. Pressed state is scale .97. Busy state shows a spinner; disabled drops to 40 %.
- **Ghost buttons:** transparent with a `line2` border; hover fills `soft`.
- **Segmented tabs** (auth, Cobros filters, panel tabs, theme): a `track` pill with a white sliding indicator.
- **Rail and tab bar:** the active item has a sliding indicator (white at 9 % on the rail, `track` on the tab bar).
- **State marks:** pills. En revisión in grey, desembolsada with an ink outline, por cobrar ink-filled, cobrada in green tint with a check, vencida in red tint, rechazada struck through.
- **Semáforo:** a 10px dot, always next to its word.
- **OTP:** one real input (`autocomplete="one-time-code"`) over six cells. It submits itself at 6 digits, and a wrong code shakes the cells and turns them red.
- **Validation progress:** circular status per step (waiting outline, spinner, ink with a drawn check, red cross). Rows update in place so only the newly finished check draws.
- **Cupo card:** black, with a radial glow that follows the cursor on fine pointers only.

## Motion

Motion uses only `transform` and `opacity` (plus a 2px blur on view entry) on `cubic-bezier(.23,1,.32,1)`:
- view entry (260ms, only when the view or flow stage changes);
- count-up on the cupo and on "Recibes hoy";
- a one-time left-to-right reveal of the split bar on the offer (a cover that scales away, so the hatch pattern never distorts);
- sliding tab indicators (250ms) and button press (.97);
- toasts that enter in 320ms and leave in 200ms;
- the dialog scaling .96 → 1, or rising as a sheet on phones;
- check marks that draw on completion;
- the Cobros detail entering only when the selected operation changes.

Nothing appears from scale 0. Hover effects sit behind `@media (hover:hover)`. With `prefers-reduced-motion`, every movement becomes a plain fade, and the count-up and indicator slides are skipped.

## Do's and don'ts

**Do**
- Show any invoice amount as the split bar with its three-part legend when the screen talks about what the SME receives and pays.
- Put new content in a card on the 12-column grid.
- Define new colours as `light-dark()` pairs.
- Gate hover effects behind `(hover:hover)`.

**Don't**
- Use green for anything other than money reaching the SME.
- Bring back the background grid lines.
- Animate layout properties.
- Animate on every re-render: motion belongs to a change of view, state or selection.
- Introduce a second typeface or uppercase tracked labels.
