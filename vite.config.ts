import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages のプロジェクトページは /<リポジトリ名>/ 配下で公開されるため base を設定する。
// 独自ドメインやユーザーページで公開する場合は BASE_PATH=/ を指定してビルドする。
const base = process.env.BASE_PATH ?? '/Krone_FashionStudyGallery/';

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    sourcemap: false,
    // React 本体と図鑑データを別ファイルに分け、毎月のデータ更新時も React 部分はブラウザキャッシュを再利用できるようにする
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'data', test: /[\\/]data[\\/].*\.json$/ },
          ],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    environment: 'node',
  },
} as never);
