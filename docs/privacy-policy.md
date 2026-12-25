# Calmuse privacy policy

Last updated: 2026-12-23

Calmuse is a Chrome extension that changes how facebook.com looks in your browser.
It does not collect, sell or share any data.

## What Calmuse stores

- **Your Calmuse settings** (theme, colour, reading page, font, text size and spacing, which
  feed Home opens, which items to hide, and the last feed tab you used). They are kept in `chrome.storage.sync`, so Chrome can sync them
  between your own browsers if you have Chrome sync turned on.
- **A copy of the same settings** in facebook.com's local storage (key
  `calmuse:settings`), so the page can apply them before it first appears. It holds
  nothing else.
- **Two short-lived flags** in facebook.com's session storage, which stop the Home
  redirect from looping. They are deleted when you close the tab.

Calmuse does not store or read your posts, messages, contacts, account details or
browsing history.

## Problem reports

When you click **Report a problem**, Calmuse builds a report about the page you are on and shows
it to you. It holds your Calmuse settings, your browser version, language and window size, how
many elements each Calmuse rule matches, and the structure of the post you clicked and of one
other post near it. Names, post text, photos, IDs and links to people are replaced first.

This is automatic and can miss something, so read the report before you share it. Calmuse does not
keep or send it: it leaves your browser only if you copy or save it and share it yourself.

## What Calmuse sends

Nothing. Calmuse makes no network requests of its own, has no server, loads no remote
code and contains no analytics or tracking. The reading fonts are part of the extension,
not downloaded.

## Permissions

| Permission | Why |
|---|---|
| `storage` | To save your settings |
| Access to `https://*.facebook.com/*` | To hide parts of Facebook pages and apply the theme. Facebook serves some regions from `web.facebook.com`, so all of its subdomains are covered |

## Log out

The popup's Log out button asks the open Facebook page to use Facebook's own Log out
menu item. Calmuse never sees or handles your password or session.

## Contact

Questions or problems: open an issue at
<https://github.com/thinhis-dev/calmuse/issues>.

Calmuse is not made by, endorsed by or affiliated with Meta Platforms, Inc.
