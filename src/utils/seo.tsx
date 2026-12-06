import { createContext, useContext, useEffect } from 'react';

export interface HeadData {
  title: string;
  description: string;
  path?: string;
  jsonLd?: object;
  noindex?: boolean;
}

export const SITE_NAME = 'ファッション総合図鑑';
/** SSR 時に各ページが設定した head 情報を受け取る入れ物 */
export const HeadContext = createContext<{ head?: HeadData } | null>(null);

export function useHead(data: HeadData) {
  const ctx = useContext(HeadContext);
  if (ctx) ctx.head = data; // 事前レンダリング時
  useEffect(() => {
    document.title = data.title === SITE_NAME ? SITE_NAME : `${data.title}｜${SITE_NAME}`;
    let m = document.querySelector('meta[name="description"]');
    if (!m) {
      m = document.createElement('meta');
      m.setAttribute('name', 'description');
      document.head.appendChild(m);
    }
    m.setAttribute('content', data.description);
  }, [data.title, data.description]);
}
