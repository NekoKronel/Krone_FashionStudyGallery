// 外部取得用の fetch。HTTPS_PROXY / HTTP_PROXY が設定されていればプロキシ経由にする。
import fs from 'node:fs';
import { EnvHttpProxyAgent, fetch as ufetch, type RequestInit } from 'undici';

export const USER_AGENT =
  'FashionStudyGallery-Bot/1.0 (+https://github.com/NekoKronel/Krone_FashionStudyGallery; monthly trend digest)';

const hasProxy = !!(process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy);
const ca = process.env.NODE_EXTRA_CA_CERTS && fs.existsSync(process.env.NODE_EXTRA_CA_CERTS)
  ? fs.readFileSync(process.env.NODE_EXTRA_CA_CERTS, 'utf8')
  : undefined;
const dispatcher = hasProxy ? new EnvHttpProxyAgent(ca ? { requestTls: { ca }, proxyTls: { ca } } : {}) : undefined;

export async function httpFetch(url: string, init: RequestInit & { timeoutMs?: number } = {}) {
  const { timeoutMs = 20000, headers, ...rest } = init;
  return ufetch(url, {
    redirect: 'follow',
    ...rest,
    headers: { 'user-agent': USER_AGENT, ...(headers as Record<string, string> | undefined) },
    signal: AbortSignal.timeout(timeoutMs),
    dispatcher,
  });
}
