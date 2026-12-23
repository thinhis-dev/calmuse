---
name: store-draft
description: Check, package and upload a new Calmuse version to the Chrome Web Store as a draft, then submit it for review only after the user says yes. Use when the user wants to release, publish or send a new version to the Chrome Web Store, or asks what is live or in review there. Not for trying the extension locally; that is local-zip.
compatibility: Node 24 or newer, network access, store access set up as in docs/maintenance-runbook.md
metadata:
  version: "1.0.0"
---

# Store draft

Uploads a tested version to the Chrome Web Store as a draft. Users see nothing until the draft is
submitted and Google approves it, so the draft is the safe stopping point.

## When to use

- "Send a draft to the store", "publish the new version", "is 1.2.0 approved yet?"
- Not for trying the extension in the user's own Chrome: use `/local-zip`.

## What needs a yes

Being asked for a draft covers `status`, the checks and `upload`. Ask first, each time, before:

- `npm run store -- submit`, which sends the draft to Google and goes live once approved;
- `npm run store -- cancel`, which withdraws the version in review;
- committing, pushing or tagging, unless the user already asked for it.

"Submit it" or "send it for review" from the user in this conversation is that yes for `submit`.

## Steps

1. **Look at the store.** `npm run -s store -- status` shows the live version (`published`) and any
   version in review (`submitted`, absent when there is none). For a status question, answer and
   stop here. If a version is in review, ask whether to wait for it or cancel it.
2. **Check what would ship.** Run `git status --short` and `git log origin/main..HEAD --oneline`. A
   release must match a commit. If there are uncommitted changes, name them and ask; never stash,
   revert or commit work that is not yours.
3. **Set the version.** It must be higher than the live one. If `package.json` is not, run
   `npm version <new> --no-git-tag-version`: patch for fixes, minor for new features. This edit is
   then the only uncommitted change; say so in the report.
4. **Package and test.** Run `npm run build && npm run zip` first, because the browser tests load
   its output. Then run these four at the same time: `npm run typecheck`, `npm run lint`,
   `npm test`, `npx playwright test`. Stop at any failure and show it.
5. **Upload.** `npm run -s store -- upload` sends `calmuse-<version>.zip`.
6. **Compare the listing.** The API cannot change the description, screenshots or privacy answers.
   Read the commits since the live version against `store/listing.md` and
   `docs/privacy-policy.md`. Propose edits to those files where they are out of date, and list
   exactly what the user must change by hand in the
   [developer dashboard](https://chrome.google.com/webstore/devconsole).

## Done when

The upload answers `"uploadState": "SUCCEEDED"`. Report:

- the version now in draft and the version still live;
- what changed for users since the live version, in plain words;
- check results, and which rows of `docs/qa-checklist.md` still need a look on real Facebook;
- what to change by hand in the dashboard, or that nothing is needed.

End by asking whether to submit it for review. After a submit, run `status` again and report the
state it shows. Tag only once that version is live: see "Release" in `docs/maintenance-runbook.md`.

## If it fails

- **A key or publisher ID file is missing:** point to "Store access" in the runbook. Never open,
  print or copy anything in `~/.config/calmuse/`; the key can publish every extension of the publisher.
- **The store refuses the request:** show its message as it is. Run `status` before another
  upload, since the draft may have arrived.
