---
name: local-zip
description: Build Calmuse, send its zip to D:\projects and extract it to a folder named after the version, so the user can load it in their own Chrome. Use when the user wants to try, test or review the current code locally, or asks for a zip in D:\projects. Not for the Chrome Web Store; that is store-draft.
compatibility: WSL with the Windows D drive mounted at /mnt/d, Node 24 or newer
metadata:
  version: "1.0.0"
---

# Local zip

Puts the current code in `D:\projects\<version>`, where the user's Chrome on Windows loads it
unpacked. It is for trying a change by hand, so speed matters more than release checks.

## When to use

- "Send me a zip", "let me try it locally", "update my 1.2.0 folder".
- Not for sending a version to the Chrome Web Store: use `/store-draft`.

## Steps

1. Run `git status --short`. The zip contains whatever is in the working tree. Changes you did
   not make may belong to another session: go ahead, but name those files in your answer.
2. From the repository root:

   ```bash
   npm run build && npm run zip && npm run unpack -- /mnt/d/projects
   ```

The version comes from `package.json`. Keep it unless the user asks for a new one: the same
version updates its folder in place, so Chrome needs only a reload. Folders of other versions stay.

If `unpack` says the folder holds something other than a Calmuse build, stop and ask. Do not
empty the folder to get past it.

## Done when

`unpack` prints `Extracted to …`; it has then compared every file with the zip. Tell the user:

- the folder as a Windows path, such as `D:\projects\1.2.0`;
- what is new in it since their last copy, in a line or two, and any uncommitted files in it;
- how to load it: in `chrome://extensions`, press the reload arrow on Calmuse if it already loads
  from that folder, otherwise **Load unpacked** and pick it. Then refresh the Facebook tab. The
  store copy should be off, or both run at once.

Do not commit, push or change the version as part of this.
