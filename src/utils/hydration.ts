import { useSyncExternalStore } from 'react';
import { useSearchParams } from 'react-router-dom';

const noop = () => () => {};
/** 事前レンダリングHTMLとの整合（hydration）が終わった後だけ true になる */
export function useHydrated(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}

const EMPTY = new URLSearchParams();
/**
 * クエリ文字列（?q= など）は事前レンダリング時には存在しないため、
 * hydration 完了までは空として扱い、その後に実際の値で再描画する。
 */
export function useClientSearchParams(): [URLSearchParams, ReturnType<typeof useSearchParams>[1]] {
  const [sp, set] = useSearchParams();
  const hydrated = useHydrated();
  return [hydrated ? sp : EMPTY, set];
}
