# Chrome Web Store listing

Live since 2026-12-22 (version 1.0.0): <https://chromewebstore.google.com/detail/calmuse/elmgkffgjkeamalglpchfejffhplilnf>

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

> A calm, reading-first Friends feed for Facebook.

**Category:** Workflow & Planning (under Productivity)

**Language:** English (United States)

**Description:**

> Calmuse makes Facebook quiet again. Home opens your Friends feed, newest first, and
> the noise around it goes away.
>
> WHAT IT DOES
> • Opens Home on the chronological Friends feed. The All, Favourites, Groups and Pages
>   tabs stay one click away, and Calmuse remembers the one you used last.
> • Hides sponsored posts, right-column ads, Reels boxes and "People you may know".
> • Hides the sidebars, Reels/Marketplace/Gaming tabs, notifications, Stories, the post
>   box and Share buttons. Turn any of them back on in the popup.
> • Shows a quiet screen instead of Reels, Marketplace, Gaming and Watch, with
>   "Back to feed" and "Continue anyway".
> • Opens Messenger as a full page instead of a chat popup.
> • Light and dark themes in soft, warm colors, or follow your system.
> • Reading mode: one narrow column, larger text, no likes or comment counts.
>
> Every switch applies at once, without reloading the page.
>
> PRIVACY
> Calmuse collects nothing and sends nothing. Your settings stay in your browser.
> No analytics, no remote code.
>
> Works with Facebook's English interface. Calmuse is not affiliated with Meta.

**Graphics** (in this folder):

- Icon: `public/icons/icon-128.png`
- Screenshots (1280×800): `screenshot-1-popup-1280x800.png`, `screenshot-2-blocked-page-1280x800.png`.
  A screenshot of the cleaned-up feed would help the listing. Take it with a test
  account, or blur every name and face; never show real people.
- Small promo tile (440×280): `promo-tile-440x280.png`

## Privacy practices tab

**Single purpose:**

> Calmuse changes how facebook.com looks: it hides distracting parts of the page,
> opens the Friends feed, and applies a calmer theme and reading layout.

**Permission justifications:**

| Permission | Justification |
|---|---|
| `storage` | Saves the user's Calmuse settings (theme, reading mode, which items to hide). |
| Host permission `https://*.facebook.com/*` | The content script hides page elements and applies the theme on Facebook pages. Facebook serves some regions from `web.facebook.com`, so all subdomains are needed. |

**Remote code:** No, I am not using remote code.

**Data usage:** Calmuse does not collect or use any of the listed user data types.
Check none of the boxes, and certify the three disclosures.

**Privacy policy URL:**
<https://github.com/thinhis-dev/calmuse/blob/main/docs/privacy-policy.md>
(the repository must stay public and keep this path, or the link breaks).
