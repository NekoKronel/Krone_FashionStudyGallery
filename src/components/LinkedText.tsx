import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { entryPath, items, terms } from '../data';
import type { Item, Term } from '../data/schema';

// 本文中に登場する専門用語を自動で用語図鑑へリンクし、簡単な説明をツールチップで表示する。
const dict = new Map<string, Term | Item>();
for (const e of [...terms, ...items]) {
  for (const n of [e.name, ...e.aliases]) {
    if (n.length >= 2 && !dict.has(n)) dict.set(n, e);
  }
}
const names = [...dict.keys()].sort((a, b) => b.length - a.length);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const re = names.length ? new RegExp(`(${names.map(escape).join('|')})`, 'g') : null;

export function LinkedText({ text, selfId }: { text: string; selfId?: string }) {
  if (!re) return <>{text}</>;
  const used = new Set<string>();
  const parts: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const e = dict.get(m[0])!;
    if (e.id === selfId || used.has(e.id)) continue;
    used.add(e.id);
    parts.push(text.slice(last, m.index));
    parts.push(
      <Link key={m.index} to={entryPath(e)} className="term-link" title={`${e.name}：${e.summary}`}>
        {m[0]}
      </Link>,
    );
    last = m.index! + m[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts.map((p, i) => <Fragment key={i}>{p}</Fragment>)}</>;
}

export function Paragraphs({ text, selfId }: { text: string; selfId?: string }) {
  return (
    <>
      {text.split(/\n+/).map((p, i) => (
        <p key={i}>
          <LinkedText text={p} selfId={selfId} />
        </p>
      ))}
    </>
  );
}

export function BulletList({ items: list, selfId }: { items: string[]; selfId?: string }) {
  if (!list.length) return null;
  return (
    <ul className="bullets">
      {list.map((t, i) => (
        <li key={i}>
          <LinkedText text={t} selfId={selfId} />
        </li>
      ))}
    </ul>
  );
}
