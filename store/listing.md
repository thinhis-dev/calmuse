# Chrome Web Store listing

Version 1.0.0 is live since 2026-12-22; the text below is for 1.3.0: <https://chromewebstore.google.com/detail/calmuse/elmgkffgjkeamalglpchfejffhplilnf>

Extension ID: `elmgkffgjkeamalglpchfejffhplilnf`

This file is the source for the text in the developer dashboard; change both together.
Before submitting an update, reread the current
[branding guidelines](https://developer.chrome.com/docs/webstore/branding) and
[program policies](https://developer.chrome.com/docs/webstore/program-policies): the
name must not contain "Facebook", and "for Facebook" may only describe what the
extension works with.

## Store listing tab

**Name:** Calmuse

**Summary** (132 characters max; the store takes it from `description` in `package.json`,
so changing it needs a new version):

> A calm, book-like reading page for Facebook. Hides ads, Reels and clutter, with your choice of font, size and warm theme.

**Category:** Workflow & Planning (under Productivity)

**Language:** English (United States)

**Description:**

> Calmuse turns your Facebook feed into a page you read like a book: one centered
> column, book type, warm paper colors, and none of the noise around it.
>
> WHAT IT DOES
> • Puts posts on one calm page, without cards, profile pictures or counts.
> • Aa reading controls: font, text size, line spacing, line width, theme and
>   colour. Five book fonts are included, or use any font on your computer, or Facebook's own.
> • Light and dark themes in brown, grey or blue, or follow your system.
> • A small menu for your feeds, Saved and Messenger, with a refresh button.
> • Opens Home on the All feed, newest first. Prefer Friends, Groups or Facebook's own
>   Home? Choose it in the popup.
> • Hides sponsored posts, right-column ads, Reels boxes and "People you may know".
> • Hides Stories, the post box, notifications and Share buttons.
> • Plays the video you open, then asks before the next one, so one clip stays one clip.
> • Shows a quiet screen instead of Reels, Marketplace, Gaming and Watch, with
>   "Back to feed" and "Continue anyway".
>
> Every change applies at once. The reading page can be turned off in the popup.
>
> PRIVACY
> Calmuse collects nothing and sends nothing. Your settings stay in your browser.
> No analytics, no remote code.
>
> Works with Facebook in any language; Calmuse's own menu is in English. Calmuse is not
> affiliated with Meta.

**Graphics** (in this folder):

- Icon: `public/icons/icon-128.png`
- Screenshots (1280×800), all with made-up posts: `screenshot-1-reading-light-1280x800.png`,
  `screenshot-2-reading-dark-1280x800.png`, `screenshot-3-popup-1280x800.png`,
  `screenshot-4-blocked-page-1280x800.png`. Never show real people.
- Small promo tile (440×280): `promo-tile-440x280.png`

## Privacy practices tab

**Single purpose:**

> Calmuse changes how facebook.com looks: it hides distracting parts of the page,
> opens the feed the user chose, and applies a calmer theme and reading layout.

**Permission justifications:**

| Permission | Justification |
|---|---|
| `storage` | Saves the user's Calmuse settings (theme, colour, reading page, font and text size, Home feed, which items to hide). |
| Host permission `https://*.facebook.com/*` | The content script hides page elements and applies the theme on Facebook pages. Facebook serves some regions from `web.facebook.com`, so all subdomains are needed. |

**Remote code:** No, I am not using remote code.

**Data usage:** Calmuse does not collect or use any of the listed user data types.
Check none of the boxes, and certify the three disclosures.

**Privacy policy URL:**
<https://github.com/thinhis-dev/calmuse/blob/main/docs/privacy-policy.md>
(the repository must stay public and keep this path, or the link breaks).
