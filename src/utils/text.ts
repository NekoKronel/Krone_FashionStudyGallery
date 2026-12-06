/** 検索用の正規化：全角半角統一・小文字化・カタカナ→ひらがな・空白や記号の除去 */
export function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・／/＿_()（）「」『』、。,.!！?？"'`]/g, '');
}

export function excerpt(s: string, n = 80): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}
