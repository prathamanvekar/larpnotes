---
name: larpnotes
description: Minimal technical notes with a typographic entry surface.
colors:
  paper: "#ffffff"
  ink: "#171717"
  muted: "#666666"
  accent: "#397348"
  line: "#dddddd"
  wash: "#f7f7f7"
  soft-accent: "#e8f5e9"
  code: "#f5f5f5"
  dark-paper: "#202020"
  dark-ink: "#ededed"
  dark-muted: "#b5b5b5"
  dark-accent: "#b9dfbe"
  dark-line: "#4b4b4b"
  dark-wash: "#282828"
  dark-soft-accent: "#2d4031"
  dark-code: "#2b2b2b"
  syntax-light-foreground: "#343b48"
  syntax-light-comment: "#63717b"
  syntax-light-keyword: "#705b98"
  syntax-light-function: "#3d6592"
  syntax-light-type: "#356e69"
  syntax-light-string: "#4d7054"
  syntax-light-literal: "#75618f"
  syntax-light-operator: "#516986"
  syntax-light-punctuation: "#586575"
  syntax-dark-foreground: "#d4dae4"
  syntax-dark-comment: "#9ba6b1"
  syntax-dark-keyword: "#bea9dc"
  syntax-dark-function: "#a6c3e5"
  syntax-dark-type: "#a6d1c9"
  syntax-dark-string: "#b2cda9"
  syntax-dark-literal: "#c6b5e2"
  syntax-dark-operator: "#9fbad8"
  syntax-dark-punctuation: "#bbc4d0"
typography:
  home-destination:
    fontFamily: "Google Sans, Arial, sans-serif"
    fontSize: "clamp(2.5rem, 4.5vw, 4.25rem)"
    fontWeight: 500
    lineHeight: 1.03
    letterSpacing: "-0.035em"
  wordmark:
    fontFamily: "Google Sans, Arial, sans-serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Google Sans, Arial, sans-serif"
    fontSize: "clamp(1.75rem, 2.6vw, 2.25rem)"
    fontWeight: 500
    lineHeight: 1.13
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Google Sans, Arial, sans-serif"
    fontSize: "clamp(1.125rem, 1.8vw, 1.25rem)"
    fontWeight: 650
    lineHeight: 1.45
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Google Sans, Arial, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.85
  control:
    fontFamily: "Google Sans, Arial, sans-serif"
    fontSize: "0.8125rem"
    lineHeight: 1.5
rounded:
  inline: "3px"
  control: "4px"
  panel: "5px"
  dialog: "8px"
spacing:
  control-gap: "8px"
  panel-inset: "22px 24px"
  gutter: "40px"
  reading-gap: "70px"
components:
  home-destination:
    textColor: "{colors.ink}"
    typography: "{typography.home-destination}"
    rounded: "{rounded.inline}"
    width: "max-content"
  button:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "8px 13px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "8px 10px"
  educational-panel:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.ink}"
    rounded: "{rounded.panel}"
    padding: "{spacing.panel-inset}"
  search-dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.dialog}"
    padding: "25px"
    width: "min(650px, calc(100% - 32px))"
---

# Design System: larpnotes

## Overview

A minimal, monochrome technical notes system. The root home presents equal typographic subject destinations; the notes route starts with the first chapter, with no introductory title block, tagline, reading guide or start-reading action. Spacing and typography establish hierarchy; horizontal and vertical separator rules are absent.

## Colors

Light mode uses white (#ffffff), near-black text (#171717), neutral gray secondary text (#666666) and neutral teaching/code surfaces. Dark mode uses neutral dark grey (#202020), near-white text (#ededed) and neutral gray secondary text (#b5b5b5). No surface has a warm or green cast.

Soft green highlights are limited to selection and active educational states: #e8f5e9 in light mode and #2d4031 in dark mode. Accent text uses #397348 on light surfaces and #b9dfbe in dark mode to retain readable contrast. Ordinary article links use the main text color. Browser theme color follows the selected theme, including persisted preferences.

The line token is retained only for functional control outlines, scrollbars and meaningful diagram geometry. Do not use it to divide layout, sections, captions, lists or tables.

## Typography

Self-hosted Google Sans is used for headings, article text and interface controls. A shared type scale defines roles instead of per-section sizes: body 17px, chapter titles 29.75-38.25px, section headings 19.125-21.25px, and nested headings 18.0625px. The two heading roles scale smoothly with viewport width; body text remains 17px on desktop and mobile. Captions and references are 12.75px, UI controls 13.8125px, tables 14.875px and code blocks 13.8125px.

All paragraphs inside collapsible sections inherit the article body size. Source citations use an explicit source-links class; ordinary paragraphs never become small merely because they are last in a section. Table-of-contents subheadings contain concise section titles, never definition paragraphs. Mathematical glyphs retain KaTeX fonts and code retains monospace.

The home destination is a distinct display role, not a change to article typography. Its desktop size is `clamp(2.5rem, 4.5vw, 4.25rem)`, with medium weight (500), line-height (1.03) and tracking (-0.035em). At widths up to (760px), it uses `clamp(2.7rem, 10.1vw, 4rem)`; up to (380px), `clamp(2.3rem, 10.4vw, 2.7rem)`. Landscape viewports up to (500px) high use (2.5rem). The shared wordmark is (32px), reducing to (29px) at the mobile breakpoint, with weight (600), line-height (1) and the same tracking.

## Layout

Preserve the bounded reading column and sticky right contents index. The rail aligns with the first chapter using a 48px top offset. Mobile uses a collapsible contents list before the notes. Sections use spacing rather than rules. Tables retain alignment, padding and header weights without row dividers. Captions use spacing without top borders. Print notes is a header icon action.

The home is a full-viewport flex column with a familiar wordmark and theme switch in its header. Four equally styled subject entries form a two-column grid, capped at (1040px) within a (1260px) main region. Column gaps are (80px); row gaps use `clamp(70px, 9svh, 110px)`. Items align at their bottom edge. Each entry's final line is offset (0.62em) on desktop and (0.36em) on mobile, with its arrow attached. At (760px) and below, entries form one column with (42px) gaps; up to (380px), gaps become (36px). Short landscape viewports use two columns with (35px 60px) gaps. Additional rows extend the document naturally. The home has no cards, separators, images or hero copy. Its composition is surface-specific; the notes retain their reading grid. See `.impeccable/surfaces/home.md` for the surface contract.

## Elevation & Depth

The reading surface is flat. Only search uses a soft modal shadow and a neutral black backdrop. No separators or ornamental progress line.

## Shapes

Retain subtle corner radii for controls and educational panels. Outlines around inputs/buttons and resource/process diagrams convey functionality; they are not document separators. Diagram arrows remain because they encode relationships.

## Components

Contents uses weight and a restrained accent for the active location. Teaching panels use neutral backgrounds and explicit text states. Retrieval questions retain native disclosure semantics without bounding rules. Search results use spacing and hover tone without dividers. Keyboard focus remains visible, both themes preserve contrast, and reduced-motion and print styles remain available.

### Home destination

Each ink subject label has the same typography, stagger, small accent SVG arrow, visual weight and interaction. Operating Systems, Computer Networks, OOPs and DBMS are native links to their complete notes routes. Each entry has one accessible name and one focus target. Availability changes semantics, not styling. A shared data registry supplies labels, line breaks and optional routes; adding a route promotes a button to a link without restyling. A polite status caption reserves two lines (3.2em) so feedback does not shift the layout. All four current subjects have complete notes; future unavailable entries do not open placeholder pages. A visible (2px) accent outline is offset (22px) on desktop and (14px) on mobile. On fine-pointer hover or keyboard focus, the first line shifts (-0.055em), second label (-0.16em) and arrow (0.13em) horizontally. Only transforms transition, over (600ms) with `cubic-bezier(0.16, 1, 0.3, 1)`. The anchor's layout box stays fixed and navigation is immediate. Touch has no hover animation; reduced-motion preference removes both transition and transform. The home and notes share persisted theme preference.

## Do's and Don'ts

- Start the notes route directly with its first chapter; keep home subject entries visually equal.
- Keep ordinary page surfaces neutral in both themes.
- Use pale green sparingly for selection or state.
- Establish hierarchy with spacing, size and weight, never separator rules.
- Preserve accessible controls and meaningful diagram edges.
- Keep home motion small, transform-only and responsive to reduced-motion preference.

Code tokens use the custom Shiki larpnotes-light and larpnotes-dark themes from src/themes/syntax.mjs, wired globally in astro.config.mjs. Syntax-only blue, green and violet roles replace red/orange tokens across supported grammars. Light-mode shades are darker for contrast; dark mode uses soft pastel shades. The syntax-light-* and syntax-dark-* frontmatter colors map directly to the source palette roles; the existing code and dark-code tokens remain the code backgrounds. Every source role exceeds 4.5:1 contrast on its actual background, with minimums of 4.61:1 in light mode and 5.72:1 in dark mode. Syntax colors do not extend the interface palette, typography, layout or interaction rules. Formula fonts are locally bundled KaTeX; display equations scroll locally when necessary. New educational labs inherit the same neutral surfaces, understated controls and restrained green active state.
