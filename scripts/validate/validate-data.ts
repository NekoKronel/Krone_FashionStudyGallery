// データ検証：JSON構文・必須項目（スキーマ）・ID重複・参照整合性・出典・トレンド公開条件・文字化け
import { loadAll, validateAll } from '../lib/data-io';

const files = loadAll();
const { errors, warnings } = validateAll(files);
for (const w of warnings) console.warn(`⚠ ${w}`);
for (const e of errors) console.error(`✖ ${e}`);
const count = (d: string) => files.filter((f) => f.dir === d).length;
console.log(
  `検証対象: ジャンル${count('fashion-styles')} 用語${count('fashion-terms')} アイテム${count('fashion-items')} テクニック${count('techniques')} 髪型${count('hairstyles')} メイク${count('makeup')} トレンド${count('trends')}（計${files.length}件）`,
);
if (errors.length) {
  console.error(`\nデータ検証に失敗しました（エラー${errors.length}件）`);
  process.exit(1);
}
console.log(`データ検証OK（警告${warnings.length}件）`);
