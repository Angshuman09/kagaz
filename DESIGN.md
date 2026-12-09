# DESIGN.md — Home Page

## 1. Design Intent
A calm, minimal, aesthetic home page. It should feel **simple but not boring**.
Personality comes from typography, whitespace, and one accent color, not from
decoration. If an element doesn't help the visitor, remove it.

**Keywords:** quiet · airy · confident · warm · modern

> Replace this line with your idea: `[Project name] — [one-line what it does] — [who it's for]`
> Use this idea to choose the accent color in section 2.

---

## 2. Color (keep it to 4 colors + 1 accent)

```css
:root {
  --bg:        #FAF9F6;  /* warm off-white page background */
  --surface:   #FFFFFF;  /* cards, inputs */
  --ink:       #1C1C1A;  /* headings and main text (never pure black) */
  --muted:     #6B6B66;  /* secondary text */
  --border:    #E8E6E1;  /* hairline borders */
  --accent:    #5B7F6B;  /* the ONLY color: buttons, links, small highlights */
  --accent-soft: #EEF3EF; /* very light tint for subtle backgrounds */
}
```

**Pick the accent to match the idea (use only one):**

| Idea / mood                 | Accent    |
|-----------------------------|-----------|
| Calm, wellness, nature      | `#5B7F6B` (sage) |
| Tech, productivity, SaaS    | `#3F5EFB` (soft indigo) |
| Creative, portfolio, food   | `#C2674A` (terracotta) |
| Finance, education, trust   | `#2F5D7C` (muted blue) |
| Fashion, luxury, editorial  | `#1C1C1A` (ink only, no accent) |

**Rules**
- No gradients, no neon, no rainbow palettes.
- Accent covers less than 10% of the screen.
- Same colors on every section, with no per-section color themes.
- Optional dark mode: bg `#121211`, surface `#1A1A18`, ink `#F2F1ED`, border `#2A2A27`.

---

## 3. Typography
- **Headings:** a refined serif, `Fraunces` or `Instrument Serif` (this adds character).
- **Body/UI:** `Inter` or `DM Sans`.
- Fallback: `system-ui, -apple-system, sans-serif`.

| Element   | Size (desktop / mobile) | Weight | Line height | Notes |
|-----------|-------------------------|--------|-------------|-------|
| Hero H1   | 64px / 40px             | 400–500 | 1.1        | letter-spacing -0.02em |
| H2        | 36px / 28px             | 500    | 1.2         | |
| Body      | 17px / 16px             | 400    | 1.7         | max width 60ch |
| Small     | 14px                    | 400    | 1.5         | `--muted` color |

- Maximum 2 font families. Maximum 3 sizes visible per section.
- Left-aligned text by default. Center only the hero.

---

## 4. Layout & Spacing
- Max content width: **1100px**, centered. Text blocks: **640px**.
- Spacing scale (use only these): `8, 16, 24, 40, 64, 96, 128px`.
- Section vertical padding: **96px desktop / 64px mobile**.
- Generous whitespace is the main design tool. When unsure, add more space.
- 12-column grid on desktop, single column on mobile. Mobile-first.

---

## 5. Page Structure (keep it short)
1. **Navbar:** logo (text only) on the left, 3–4 links on the right, and one small button. Sticky, with a blurred `--bg` background and a 1px bottom border on scroll.
2. **Hero:** one headline (max 10 words), one supporting sentence in `--muted`, one primary button, and one subtle text link. No stock-photo clutter. Optional: one soft image or illustration, or a quiet abstract shape in `--accent-soft`.
3. **Highlights (3 items max):** a short title and one line of text each, with no heavy cards. Use a thin top border or plain text columns.
4. **Feature / Showcase:** one image or visual beside short text, alternating sides if there is more than one.
5. **Call to action:** one sentence and one button on a calm `--accent-soft` background.
6. **Footer:** a single row with the logo, a few links, and a copyright line, in `--muted`.

Do not add more sections than this unless asked.

---

## 6. Components

**Buttons**
- Primary: `--accent` background, white text, radius `10px`, padding `12px 22px`.
- Secondary: transparent, 1px `--border`, `--ink` text.
- Hover: slightly darker (or lift 1px). Transition `200ms ease`.
- Max 1 primary button per screen.

**Cards (if needed)**
- `--surface` background, 1px `--border`, radius `16px`, padding `24–32px`.
- No heavy shadows. At most: `0 1px 2px rgba(0,0,0,0.04)`.

**Links:** `--ink` with an underline in `--accent`; on hover the text turns `--accent`.

**Inputs:** 1px `--border`, radius `10px`, accent focus ring (`2px`, 30% opacity).

---

## 7. Icons & Imagery
- **Icons: almost none.** Only use them where truly needed (menu, arrow, close).
- Style: thin line (1.5px stroke), monochrome `--ink` or `--muted`, one icon set only (e.g. Lucide).
- No icon in front of every feature or heading.
- Images: soft, natural, and consistent in tone. Radius `16–20px`. Lazy-load them.
- No emojis in the UI.

---

## 8. Motion (subtle only)
- Fade-up on scroll: `opacity 0→1`, `translateY 12px→0`, `500ms ease-out`, once.
- Hover transitions: `200ms`.
- No parallax, bouncing, or auto-playing carousels.
- Respect `prefers-reduced-motion`.

---

## 9. Do / Don't

**Do**
- Use whitespace, strong type hierarchy, and one accent.
- Keep copy short and human.
- Keep alignment and spacing consistent.
- Make sure contrast meets WCAG AA (4.5:1 for text).

**Don't**
- Use more than 1 accent color or any gradients.
- Add heavy shadows, borders everywhere, or boxes inside boxes.
- Fill every section with icons, badges, or stats.
- Center everything, or use more than 2 fonts.
- Add popups, banners, or sliders.

---

## 10. Responsive
- Breakpoints: `640px`, `1024px`.
- Mobile: stack to a single column, hero H1 at 40px, nav collapses to a simple menu button.
- Tap targets are at least 44px.

---

## 11. Acceptance Checklist
- [ ] Looks calm and uncluttered at first glance
- [ ] Only 1 accent color is used
- [ ] No more than a handful of icons on the whole page
- [ ] Hero has 1 headline, 1 sentence, 1 main button
- [ ] Consistent spacing from the scale
- [ ] Looks good at 375px, 768px, and 1440px
- [ ] Lighthouse accessibility score 90+