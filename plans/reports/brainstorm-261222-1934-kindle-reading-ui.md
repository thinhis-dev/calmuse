# Brainstorm: Kindle-like reading layout for Calmuse

Date: 2026-12-22. Status: approved by the user on 2026-12-22, with the defaults below.
Plan: [kindle-reading-layout](../261222-1934-kindle-reading-layout/plan.md).
Mockup: [mockup-261222-1934-kindle-reading-ui.html](./mockup-261222-1934-kindle-reading-ui.html).

## Outcome

Facebook's feed reads like a Kindle page: one centered, warm, paper-like column with large
book type. Facebook's top bar is gone; a small Calmuse menu and an "Aa" button replace it.

## Decisions (user)

| Topic | Decision |
|---|---|
| Layout | Page centered at about 48% of the window (from the sketch); search and round menu button top left; round button top right |
| Left list | Navigation menu opened by the round button: All, Friends, Groups, Pages, Saved, Messenger |
| Right circle | "Aa" reading controls: font, text size, line spacing, line width, theme |
| Post flow | Continuous scroll, thin dividers instead of cards, keys to jump between posts |
| Post buttons | Like and Comment always visible, small and grey, no counts |
| Fonts | The user can choose the font |
| Color | Warm, Kindle-like, in dark mode too |
| Home feed | **All** is the default instead of Friends, with a choice in the extension settings |

The Home decision replaces the 2026-12-21 one (Friends by default, last tab remembered).

## Defaults (approved with the mockup)

- The new layout is on by default. The current "Reading mode" switch becomes its off switch.
- Text is 20 px Literata, line height 1.65, about 70 characters per line.
- Bundled fonts, all under the Open Font License with a Vietnamese subset: Literata, Source Serif 4,
  Lora, Merriweather, Be Vietnam Pro. A text field accepts any font installed on the computer.
- "Open Home on" choices: All (default), Friends, Favourites, Groups, Pages, the last tab used,
  Facebook's own Home. The last two keep today's behaviors available.
- The setting is a new key defaulting to All, so existing users move to All too. Users who had
  switched the redirect off keep Facebook's own Home.
- Palette (replaces the green-tinted one; text contrast is at least 5:1 on both backgrounds):

| Token | Light | Dark |
|---|---|---|
| Background | `#efe4cf` | `#17120d` |
| Page | `#f8f0df` | `#1f1811` |
| Text | `#3a2e21` | `#e3d2b6` |
| Secondary text | `#6b5a45` | `#ab9779` |
| Accent | `#8a4f1d` | `#dba262` |

## Constraints

- Permissions stay `storage` plus `*.facebook.com`; no network requests; no generated class names.
- No flash on first paint: the layout must come from the stylesheet and cached settings.
- Likes, comments, "See more", photos and video keep Facebook's own behavior.
- Search stays Facebook's own field, moved by CSS.

## Non-goals

- One-post-at-a-time paging; a table of contents; a separate reader that copies posts.
- Restyling Messenger, profiles, groups and event pages beyond colors and the shared menu.
- Interface languages other than English.

## Acceptance criteria

1. On the feed, Facebook's top bar is not visible. Search, menu and Aa sit where the sketch puts them.
2. The page is centered at about 48% of a desktop window, and narrows sensibly on small windows.
3. Font, size, spacing, width and theme apply at once and survive a restart.
4. Every bundled font renders Vietnamese text, with no request leaving the browser.
5. Posts have no card borders or shadows. Like and Comment work, and show no counts.
6. Both themes use the warm palette, and text contrast is at least 4.5:1.
7. Home opens All on a fresh install; each "Open Home on" choice works.
8. Turning the layout off restores the normal Facebook layout without a reload.
9. Unit and e2e tests pass, and the live QA checklist passes on the new layout.

## Evidence

- `readingMode` defaults to `false` (`src/shared/settings.ts`), so new users never see the reading layout.
- Reading mode only sets 1.0625rem text and a 640 px column (`src/content/styles/reading.css`).
- That text rule needs `data-ad-rendering-role="story_message"`. The older `post-group` fixture lacks it,
  but a live check on 2026-12-22 found it on group posts too.
- Bundled fonts work: a test extension loaded a WOFF2 through `web_accessible_resources` on a fake
  facebook.com page that allowed only the font sources in Facebook's current policy (2026-12-22).
- Font weight: 45 to 179 KB per family for the Latin, Latin Extended and Vietnamese subsets.

## Trade-offs

- **Restyle in place plus a Calmuse menu (chosen).** Depends most on Facebook's roles and labels
  staying stable. Fails first when the header or post structure changes; posts then look
  like Facebook again but still work.
- **CSS only.** Depends on Facebook's own controls being enough. Fails first at the menu and Aa panel.
- **Separate reader.** Depends on extracting every post type. Fails first on video, comments and
  "See more", and content can go missing without notice.
- **All as Home.** Recon found All is mostly group posts, so it is noisier than Friends.

## Better approaches

None: the recommended direction is the requested one (the sketch is feasible with in-place restyling).

## Risks

- The header, post header and button row need fresh live recon before CSS is written. The search
  dropdown may be positioned relative to the old top bar.
- `web_accessible_resources` lets facebook.com detect that Calmuse is installed. Embedding fonts as
  `data:` URLs avoids this but loads them on every page. Decide in the plan.
- "Friends feed" is in the store summary, description, single-purpose text and README. All of them
  must change with the new default. The privacy policy needs the new settings listed.
