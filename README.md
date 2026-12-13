# PHOTOBOOTH

A cloud-hosted photobooth for Vercel: Next.js + TypeScript, browser camera, canvas-composed strips.

**Design direction:** minimalist, premium, editorial. The product is **PHOTOBOOTH**; event names (Thanksgiving, Christmas, wedding, etc.) are themes — not the app identity.

## Design system

| Token | Value |
|-------|--------|
| Font | Manrope (400–800), bundled via `next/font` |
| Background | Warm Ivory `#F8F6F1` |
| Cards | Pure White `#FFFFFF` |
| Text | Charcoal `#252525` / Muted `#858585` |
| Border | Soft `#E8E4DC` |
| Primary action | Deep Burgundy `#743B43` |
| Secondary accent | Warm Taupe `#B8A99A` |

## Run

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

Camera requires `https://` or `localhost`. On iPad, use a Vercel preview URL or `npx next dev --experimental-https`.

## Templates (aesthetic / teen-friendly)

**Classic** — Classic Strip, Classic Duo, Polaroid Stack  
**Minimal** — Minimal Strip, Minimal Grid, Minimal Wide  
**Soft** — Soft Blush, Soft Lilac, Soft Mint, Heart Polka  
**Editorial** — Editorial Portrait, Editorial Duo  
**Film** — Film Strip, Mono Film  
**Dark** — Noir Strip, Burgundy Night  
**Polka** — Cream / Black polka (engine-driven)  
**Event seeds** — Thanksgiving, Happy Holidays (editable starting points only)

Templates seed layout + defaults. Guests can change background, text, spacing, and borders in the editor.

## Structure

```
app/            welcome, capture, editor, photo/[id], api stubs
components/     camera/, templates/, ui/
lib/            render, templates, backgrounds, export, decor, presets
types/          shared types
public/assets/  fonts, stickers, frames (ready for later phases)
```

## Roadmap notes

Phases 4+ (stickers, filters, blob upload, QR) are still stubbed. Backgrounds are solid / gradient / polka for now; texture + image upload land with the fuller background editor.

## Countdown fix

Each countdown second mounts with a unique key and the overlay animation fully fades to opacity 0 so numbers never stack after capture.
