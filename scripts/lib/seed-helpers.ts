// シードデータ（簡潔な記法）を正式なJSON形式に変換するヘルパー。
// 新規データを手で追加する際は、data/ 配下の既存JSONをコピーして編集するほうが簡単です。
const G: Record<string, 'mens' | 'ladies' | 'unisex'> = { m: 'mens', l: 'ladies', u: 'unisex' };
const F = { c: 'casual', f: 'formal', b: 'both' } as const;
const E = { m: 'modern', c: 'classic', f: 'fantasy' } as const;
const L = { b: 'beginner', i: 'intermediate', a: 'advanced' } as const;

/** 'ul c m b v' → 性別(u/l/m) フォーマル度(c/f/b) 時代(m/c/f) レベル(b/i/a) VRChat(v/-) */
export function attrs(s: string) {
  const [g, f, e, l, v] = s.split(/\s+/);
  return {
    gender: [...g].map((c) => G[c]),
    formality: F[f as keyof typeof F],
    era: E[e as keyof typeof E],
    level: L[l as keyof typeof L],
    vrchat: v === 'v',
  };
}

/** 'ネイビー#1f2a44' → { name, hex } */
export const colors = (list: string[]) =>
  list.map((s) => {
    const i = s.lastIndexOf('#');
    return { name: s.slice(0, i), hex: s.slice(i) };
  });

/** 'en:Lolita fashion' / 'ja:ロリータ・ファッション' / { title, url, publisher } */
export function sources(list: (string | { title: string; url: string; publisher?: string; publishedAt?: string })[], accessedAt: string) {
  return list.map((s) => {
    if (typeof s !== 'string') return { ...s, accessedAt };
    const [lang, ...rest] = s.split(':');
    const title = rest.join(':');
    return {
      title: `${title}（Wikipedia${lang === 'ja' ? '日本語版' : '英語版'}）`,
      url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`,
      publisher: 'Wikipedia',
      accessedAt,
    };
  });
}
