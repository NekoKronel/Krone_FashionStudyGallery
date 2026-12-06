// robots.txt の簡易パーサ（RFC 9309 に沿った最長一致・Allow優先）
export interface RobotsRules { allow: string[]; disallow: string[] }

export function parseRobots(txt: string, uaToken: string): RobotsRules {
  const groups: { agents: string[]; allow: string[]; disallow: string[] }[] = [];
  let cur: (typeof groups)[number] | null = null;
  let lastWasAgent = false;
  for (const rawLine of txt.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === 'user-agent') {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], allow: [], disallow: [] };
        groups.push(cur);
      }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!cur) continue;
    if (key === 'allow' && val) cur.allow.push(val);
    if (key === 'disallow' && val) cur.disallow.push(val);
  }
  const token = uaToken.toLowerCase();
  const specific = groups.filter((g) => g.agents.some((a) => a !== '*' && token.includes(a)));
  const chosen = specific.length ? specific : groups.filter((g) => g.agents.includes('*'));
  return { allow: chosen.flatMap((g) => g.allow), disallow: chosen.flatMap((g) => g.disallow) };
}

function patternLen(p: string) {
  return p.replace(/\*/g, '').replace(/\$$/, '').length;
}
function matches(pattern: string, path: string): boolean {
  const re = '^' + pattern.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  const anchored = pattern.endsWith('$') ? re.replace(/\\\$$/, '') + '$' : re;
  return new RegExp(anchored).test(path);
}

/** path（パス＋クエリ）へのアクセスが許可されているか */
export function isAllowed(rules: RobotsRules, path: string): boolean {
  let best: { len: number; allow: boolean } | null = null;
  for (const [list, allow] of [[rules.disallow, false], [rules.allow, true]] as const)
    for (const p of list) {
      if (!matches(p, path)) continue;
      const len = patternLen(p);
      if (!best || len > best.len || (len === best.len && allow)) best = { len, allow };
    }
  return best ? best.allow : true;
}
