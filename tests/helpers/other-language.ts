/**
 * A fixture as a reader of another language gets it: every label, placeholder and known text
 * is replaced by the same meaningless word, so a rule that reads one of them fails.
 */
export function inAnotherLanguage(html: string): string {
  return html.replace(/(aria-label|placeholder)="[^"]*"/g, '$1="Nhãn"').replace(/>[^<>]*\p{L}[^<>]*</gu, '>Chữ<');
}
