---
name: "Relay"
description: "Incident queue and shift handoff log for an on-call team."
colors:
  accent: "#4549da"
  accent-ink: "#373bb6"
  tint: "#eef0ff"
  focus: "#7883ff"
  ink: "#1e2336"
  copy: "#525b70"
  muted: "#61697d"
  border: "#d5dae6"
  line: "#e3e6ef"
  canvas: "#f6f7fb"
  light: "#f7f8fc"
  surface: "#fff"
  p1: "#b41f3b"
  p1-tint: "#ffe6e9"
  p2: "#975009"
  p2-tint: "#fff0dc"
  p3: "#255aa5"
  p3-tint: "#e5efff"
  p4: "#525a71"
  p4-tint: "#eceef5"
  investigating: "#935109"
  identified: "#6d3fc2"
  monitoring: "#17619f"
  resolved: "#147353"
  error: "#a32640"
typography:
  headline:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "30px"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.033em"
  title:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "26px"
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: "-0.033em"
  section:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.5
    letterSpacing: "-0.02em"
  incident:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
  stage:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "\"Segoe UI\", -apple-system, BlinkMacSystemFont, \"Helvetica Neue\", Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "19px"
rounded:
  severity: "5px"
  count: "6px"
  control: "8px"
  panel: "15px"
  dialog: "16px"
  round: "50%"
spacing:
  tight: "6px"
  icon: "8px"
  row: "10px"
  field: "16px"
  section: "24px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.surface}"
    height: "39px"
    rounded: "{rounded.control}"
    padding: "0 15px"
    typography: "{typography.button}"
  button-primary-hover:
    backgroundColor: "#373bc2"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "#3f475c"
    height: "39px"
    rounded: "{rounded.control}"
    padding: "0 15px"
    typography: "{typography.button}"
  button-icon:
    textColor: "{colors.muted}"
    size: "39px"
    rounded: "{rounded.control}"
  button-link:
    textColor: "{colors.accent-ink}"
    typography: "{typography.button}"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "9px 11px"
  queue-tabs:
    height: "56px"
    padding: "0 21px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
  incident-selected:
    backgroundColor: "{colors.tint}"
    padding: "15px 22px 16px"
  severity:
    typography: "{typography.label}"
    rounded: "{rounded.severity}"
    padding: "1px 6px"
  composer:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "13px"
  stage-monitoring:
    typography: "{typography.stage}"
    textColor: "{colors.monitoring}"
---

# Design System: Relay

## Overview

**Creative North Star: "The Shift Handoff Log"**

Relay keeps an incident’s current state and its history in one place. The queue makes severity, service and last change easy to compare. The open record gives more space to the description and the next update.

A quiet background and thin dividers keep adjacent reports distinct. The same identifier and severity appear in both panes so an engineer can check which incident they are about to update.

**Key Characteristics**

- One shared panel with a compact queue and a wider record.
- Written labels for priority and stage.
- A timeline with the latest event first.

## Colors

**Primary.** Indigo marks actions, active navigation and progress. Use the pale wash behind the open incident and the darker ink for active labels.

**Secondary.** Severity runs from red (P1) through amber (P2) and blue (P3) to slate (P4). The stage label follows its own sequence from amber for Investigating to violet for Identified, blue for Monitoring and green for Resolved.

**Neutral.** Use white for working surfaces, cool grey for the canvas, dark ink for titles and slate for supporting text. Field borders are a shade darker than row dividers.

**The Selection Rule.** Highlight the open record with indigo. Keep the severity color inside its badge.

## Typography

The page and incident headings use a tight line height (1.25). Queue titles sit one step above body text. Use tabular figures for identifiers and timestamps. Descriptions and notes have more line spacing (1.6) and a limited measure (72ch).

## Layout

The centered workspace occupies 92% of the viewport up to 1220px. The queue takes 36% of the panel. The results and record scroll independently. At 1100px and below, the queue keeps a minimum width of 340px while both panes are visible.

At 800px and below, show one pane at a time. Opening a record moves focus to its title. “Back to incidents” restores the filtered queue. At 560px and below, arrange the four stages in two columns. At 380px and below, stack the update controls.

## Elevation & Depth

Rows share a flat surface. Hover adds a faint grey fill. Only modal dialogs cast a shadow over a dimmed workspace.

## Shapes

Use subtle rounding for severity labels, slightly softer corners for controls and the largest radii on panels and dialogs. Keep adjacent queue rows square. Circles mark owners, progress and events.

## Components

- **Navigation and filters.** Underline the current page and pressed queue tab. Show the incident count beside each tab and keep active filters tinted when collapsed.
- **Queue row.** Place priority, identifier and age above the title. Follow it with a stage icon, written stage and service. The bars beside the priority code indicate severity.
- **Progress.** Check completed steps, ring the current step and leave upcoming circles open. The Resolved step carries both the ring and a check when current.
- **Actions and fields.** Fill the primary action. Outline secondary actions. Use a visible keyboard outline (3px) and highlight the whole search field or update form when a child has focus.
- **Updates.** Pair the note with its stage and action. A resolved incident replaces the selector with “Restart investigation”. Keep the timeline visible below the form. Honor reduced motion for controls and confirmations.

## Do's and Don'ts

- Do preserve line breaks in incident notes and wrap long titles.
- Do keep keyboard focus visible on the selected row.
- Don't use color alone to communicate a stage change.
- Don't hide a failed save in a temporary notification. Keep the error beside the form.
