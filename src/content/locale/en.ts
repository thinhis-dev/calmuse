/**
 * English interface strings Calmuse matches against. Facebook's labels change with
 * the interface language, so every string lives here; add a sibling file per language.
 * Compare with normalizeLabel() from text.ts, never raw.
 */
export const en = {
  reels: 'Reels',
  peopleYouMayKnow: 'People you may know',
  sponsored: 'Sponsored',
  logOut: 'Log out',
  /** aria-label of the account button that opens the profile dialog. */
  accountButton: 'Account, your profile',
  /** aria-label of the dialog that the account button opens. */
  accountDialog: 'Your profile',
} as const;

export type Locale = typeof en;
