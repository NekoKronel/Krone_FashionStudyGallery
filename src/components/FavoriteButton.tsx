import { useFavorites } from '../utils/storage';

export function FavoriteButton({ k }: { k: string }) {
  const { has, toggle } = useFavorites();
  const on = has(k);
  return (
    <button type="button" className={`fav-btn${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggle(k)}>
      {on ? '★ お気に入り登録済み' : '☆ お気に入りに追加'}
    </button>
  );
}
