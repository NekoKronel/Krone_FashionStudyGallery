# ファッション総合図鑑（Fashion Study Gallery）

ファッションのジャンル・用語・アイテム・コーディネートテクニック・髪型・メイク・月ごとのトレンドを、初心者にもわかる言葉でまとめた学習用の図鑑サイトです。VRChat などのアバター衣装を選ぶときのヒントも載せています。

- 公開先（GitHub Pages）: `https://nekokronel.github.io/Krone_FashionStudyGallery/`
- 構成: React 19 + TypeScript + Vite（静的サイト。全ページを事前レンダリング）
- データ: `data/` 配下の JSON（コードと分離）
- 月次更新: Claude Code の定期タスクが毎月1日にトレンドを収集・執筆し、検証に通れば自動で `main` にマージ・公開します（API キー不要）

実装状況・テスト結果・未実装項目は [docs/IMPLEMENTATION_REPORT.md](docs/IMPLEMENTATION_REPORT.md) にまとめています。

---

## 目次

1. [セットアップ](#1-セットアップ)
2. [ディレクトリ構成](#2-ディレクトリ構成)
3. [データの追加・編集](#3-データの追加編集)
4. [コマンド一覧](#4-コマンド一覧)
5. [GitHub Pages への公開](#5-github-pages-への公開)
6. [月次自動更新の仕組み](#6-月次自動更新の仕組み)
7. [予備：APIキーを使う場合](#7-予備apiキーを使う場合)
8. [運用方法](#8-運用方法)
9. [トラブルシューティング](#9-トラブルシューティング)

---

## 1. セットアップ

必要なもの: Node.js 20 以上（推奨 22）、npm

```bash
git clone https://github.com/NekoKronel/Krone_FashionStudyGallery.git
cd Krone_FashionStudyGallery
npm ci
npm run dev        # 開発サーバー（http://localhost:5173/Krone_FashionStudyGallery/）
```

本番と同じ形で確認する場合:

```bash
npm run build      # データ検証 → ビルド → 全ページ事前レンダリング（dist/）
npm run preview    # http://localhost:4173/Krone_FashionStudyGallery/
```

独自ドメインやユーザーページ（`<user>.github.io`）で公開する場合は、`BASE_PATH=/ npm run build` のようにベースパスを指定します。GitHub Actions でのデプロイでは、Pages の設定から自動で決まります。

## 2. ディレクトリ構成

```
data/
  fashion-styles/   ジャンル図鑑（1ジャンル = 1ファイル、ファイル名 = ID）
  fashion-terms/    用語図鑑
  fashion-items/    アイテム図鑑
  techniques/       コーディネートテクニック
  hairstyles/       髪型図鑑（matchingStyles で合うジャンルを指定すると、ジャンル側にも「合う髪型」として表示）
  makeup/           メイク図鑑（同じく matchingStyles でジャンル側に「合うメイク」として表示）
  trends/YYYY/MM/   月ごとのトレンド（基礎知識とは別フォルダで管理）
config/sources.json 月次収集の情報源（RSS）と許可ドメイン
src/
  data/schema.ts    データ構造の正式な定義（zod）
  data/labels.ts    分類・ラベルの定義
  pages/ components/ layouts/ utils/  画面
scripts/
  build/prerender.mjs          全ページの事前レンダリング・sitemap・robots.txt 生成
  validate/validate-data.ts    データ検証
  validate/check-links.ts      出典URLのリンク切れチェック
  validate/automerge-check.ts  自動マージ可否（差分ポリシー）の判定
  duplicate-check/             重複チェック
  collect/collect.ts           RSS 収集（robots.txt 遵守）
  generate/generate-trends.ts  Claude API によるトレンド記事生成
  generate/archive-trends.ts   前月以前のトレンドのアーカイブ
tests/              ユニットテスト（vitest）とビルド成果物のスモークテスト
.github/workflows/  ci.yml / deploy.yml / monthly-update.yml
```

## 3. データの追加・編集

1. 既存のファイル（例: `data/fashion-styles/gothic.json`）をコピーし、ファイル名と `id` を同じにします（半角英小文字・数字・ハイフン）。
2. 項目の意味は `src/data/schema.ts` のコメントを参照してください。必須項目が欠けているとビルドが止まります。
3. `related` などで他の項目を参照するときは、相手の `id` を書きます。存在しない `id` はエラーになります。
4. `sources`（出典）は必須です。`https://` の URL と、トレンドの場合は参照日（`accessedAt`）を入れてください。文章は出典をもとに**自分の言葉で**書き、転載はしないでください。
5. `npm run validate && npm run duplicate-check && npm test` で確認します。

**トレンドの掲載ルール**（検証スクリプトで強制）

- `status: "current"`（注目中）にできるのは、**2つ以上の異なるドメイン**の出典があり、信頼度が `low` 以外のものだけです。
- 情報源が1つしかないものは `watch`（要観察）にします。
- 「最新トレンド」として表示されるのは、データ中で**最も新しい対象月**の `current` だけです。古い月のものは自動的に「トレンド履歴」の扱いになります。
- 過去のトレンドは削除せず、`archived: true` にして履歴に残します。
- 定番化したトレンドは `status: "established"` にして、基礎知識（ジャンル・用語など）への追加を検討します。

## 4. コマンド一覧

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバー |
| `npm run build` | データ検証 + 本番ビルド + 事前レンダリング |
| `npm run build:site` | 検証なしのビルドのみ |
| `npm run preview` | ビルド結果の確認 |
| `npm run typecheck` | TypeScript の型チェック |
| `npm run validate` | データ検証（スキーマ・参照切れ・ID重複・トレンド掲載ルール・文字化け） |
| `npm run duplicate-check` | 名前・別名・説明文の重複チェック |
| `npm test` | ユニットテスト |
| `npm run test:site` | ビルド成果物のスモークテスト（全ページ・サイト内リンク切れ・sitemap） |
| `npm run check:links` | 出典URLのリンク切れチェック（`-- --trends` でトレンドのみ、`-- --strict` で失敗時に終了コード1） |
| `npm run collect` | 月次トレンドの収集（`scripts/.out/` に保存） |
| `npm run archive-trends` | 前月以前のトレンドをアーカイブ |
| `npm run monthly:prepare` | 月次更新：収集 + アーカイブ |
| `npm run monthly:write -- <下書きJSON>` | 月次更新：下書きを変換・安全チェックして `data/trends/` に書き出す |
| `npm run monthly:verify` | 月次更新：マージ前の全検証（型・データ・重複・テスト・ビルド・スモーク・出典リンク・差分ポリシー） |
| `npm run generate` | 予備：Claude API によるトレンド記事生成（要 `ANTHROPIC_API_KEY`） |
| `npm run automerge-check` | 現在のブランチの差分が自動マージ条件を満たすか判定 |

## 5. GitHub Pages への公開

1. このリポジトリの既定ブランチを `main` にします（作業ブランチを `main` にマージ）。
2. GitHub の **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にします。
3. `main` に push すると `deploy.yml` が動き、ビルド・スモークテストの後に公開されます。**Actions** タブから手動実行（Run workflow）もできます。

## 6. 月次自動更新の仕組み

月次更新は **Claude Code の定期タスク**（claude.ai/code の Scheduled tasks）で行います。記事を書くのはタスクを実行する Claude 自身なので、**API キーや API の料金は不要**です（Claude のプラン内で動きます）。

- 実行日時: 毎月1日 11:47（日本時間）
- 実行環境: Claude Code のクラウド環境「Krone_FashionStudyGallery」。RSS の取得先と Wikipedia だけを通信許可し、起動時に `npm ci` を実行します。
- 作業手順: [docs/MONTHLY_UPDATE_TASK.md](docs/MONTHLY_UPDATE_TASK.md)（タスクはこの手順書に従います）

### 処理の流れ

1. **収集とアーカイブ**（`npm run monthly:prepare`）
   - `config/sources.json` の RSS/Atom フィードだけを取得します。記事本文は取得しません。
   - 取得前に各サイトの `robots.txt` を確認し、拒否されていればスキップします。`robots.txt` を取得できない場合も、安全のためスキップします。
   - 保存するのは見出し・短い要約（最大200文字）・URL・公開日・取得日だけです。
   - 成功したフィードが2件未満、または記事が10件未満のときは中止します。
   - 前月以前の `current` / `watch` は `archived` にします（削除はしません）。
2. **執筆**: Claude が収集結果を読み、最大8件のトレンドを自分の言葉で書いて、下書き（`scripts/.out/draft-YYYY-MM.json`）を作ります。
3. **変換と安全チェック**（`npm run monthly:write -- <下書き>`）
   - 出典は「収集した記事の番号」でしか指定できないので、存在しない URL は入りません。
   - 出典が2ドメイン未満、または信頼度が `low` のものは、自動で `watch`（要観察）にします。
   - 存在しない関連IDは取り除きます。
   - 収集した見出し・要約と30文字以上一致する文章や、重複率の高い文章は**転載とみなして除外**します。
   - 書き出した記事には `generatedBy: "ai"`、`verification: "unverified"` を付けます。画面にも「AIが出典をもとに要約」と表示されます。
4. **検証**（`npm run monthly:verify`）
   - 型チェック、データ検証、重複チェック、ユニットテスト、ビルド、スモークテスト、新規トレンドの出典リンクチェックを行います。
   - 差分ポリシーも確認します。変更が `data/trends/` だけで、削除や基礎知識・設定・コードの変更がないことです。
5. **マージ**: すべて成功した場合だけ、作業ブランチ（`auto/trends-YYYY-MM`）を push し、`main` に fast-forward で反映します。`main` への push で「Deploy to GitHub Pages」が動き、サイトが更新されます。
6. **失敗時**: `data/trends/` の中だけを直して最大2回やり直します。それでも通らなければ `main` にはマージせず、作業ブランチだけを push して終わります。結果は定期タスクのセッションに残ります。

### 定期タスクの管理

- claude.ai/code の **Scheduled tasks** で、実行日時の変更・一時停止・手動実行ができます。
- 実行結果は、タスクが起動したセッションで確認できます。
- RSS の取得先を増やす場合は、`config/sources.json` を編集し、クラウド環境「Krone_FashionStudyGallery」のネットワーク設定（Allowed hosts）にもそのホストを追加してください。

### 必要なリポジトリ設定

| 設定場所 | 設定 |
|---|---|
| Settings → General → Default branch | `main` |
| Settings → Pages → Source | **GitHub Actions** |

ワークフローの権限は最小限にしています。

- `ci.yml`: `contents: read`
- `deploy.yml`: ビルドは `contents: read`、公開ジョブのみ `pages: write` と `id-token: write`

## 7. 予備：APIキーを使う場合

GitHub Actions だけで月次更新を動かす経路（`monthly-update.yml`）も残しています。こちらは Claude API を使うため有料で、現在は**手動実行のみ**です。

使う場合は、次を設定します。

1. [Claude Console](https://platform.claude.com/) で API キーを発行し、リポジトリの **Settings → Secrets and variables → Actions** に `ANTHROPIC_API_KEY` として登録します。
2. **Settings → Actions → General → Workflow permissions** で、「Allow GitHub Actions to create and approve pull requests」にチェックを入れます。
3. **Actions → Monthly trend update (API) → Run workflow** で実行します。
   - 定期実行にしたい場合は、`monthly-update.yml` の `on:` に `schedule: - cron: '0 3 1 * *'` を戻します。
   - Claude Code の定期タスクと二重に実行しないよう、どちらか一方だけを使ってください。

注意事項:

- API キーをソースコード・`config/`・コミット・Issue・PR に**書かないでください**。
- `main` にブランチ保護（必須ステータスチェック）を設定している場合は、Secret `AUTOMATION_TOKEN`（fine-grained token。Contents / Pull requests / Actions の Read and write）も必要です。

## 8. 運用方法

**毎月やること**
- 自動マージされた月は、公開されたトレンドページを確認します。内容に誤りがあれば、`data/trends/YYYY/MM/<id>.json` を直して PR を出してください。
- 自動マージされなかった月は、定期タスクのセッションの報告と `auto/trends-YYYY-MM` ブランチを確認し、直してから `main` にマージするか、そのブランチを削除します。
- 人が出典を確認したトレンドは、`verification` を `source-linked` または `verified` に変えてください。

**情報源を変えるとき**
- `config/sources.json` の `feeds` を編集します。**利用規約で自動取得や転載を禁止しているサイトは追加しないでください**。`allowedSourceDomains` に入っていないドメインの記事は、出典として使われません。
- 設定ファイルの変更は自動マージの対象外です。必ず人が確認してマージします。取得先のホストは、クラウド環境「Krone_FashionStudyGallery」の Allowed hosts にも追加が必要です。

**ときどきやること**
- `npm run check:links` で、全出典のリンク切れを確認します。
- 2〜3か月続けて取り上げられたトレンドは、`established` にして、ジャンルや用語の図鑑への追加を検討します。

## 9. トラブルシューティング

| 症状 | 原因と対処 |
|---|---|
| ビルドが「データ検証エラー」で止まる | 表示されたファイルと項目を直してください。参照先 ID の綴り違い、`summary` / `description` の文字数不足、出典 URL が `http://` になっている、などがよくある原因です。 |
| 月次更新が「収集件数が不足しています」で止まる | 定期タスクのセッションのログで、各フィードの結果（`ok` / `error` / `robots-disallowed`）を確認してください。フィード URL が変わっていれば `config/sources.json` を直します。`error` が続く場合は、クラウド環境の Allowed hosts にそのホストが入っているか確認してください。 |
| 月次更新が実行されていない | claude.ai/code の Scheduled tasks で、タスクが有効になっているか確認してください。 |
| 月次更新が `main` にマージされていない | 検証に失敗しています。`auto/trends-YYYY-MM` ブランチと、タスクのセッションの報告を確認してください。直してから手動で `main` にマージできます。 |
| 「ANTHROPIC_API_KEY が設定されていません」 | 予備の API 経路でだけ出ます。7章の手順で Secret を登録してください。 |
| 「モデルが生成を拒否しました」「スキーマどおりに解析できませんでした」 | 一時的な問題のことがあります。Run workflow で再実行してください。続く場合は `MAX_TRENDS` を減らしてください。 |
| 「公開条件を満たすトレンドが生成されませんでした」 | 収集した記事の質や量が足りません。情報源を増やすか、翌月まで待ちます。 |
| （予備の API 経路）PR が作られない・自動マージされない | 7章の設定を確認してください。 |
| マージしたのにサイトが更新されない | Actions の「Deploy to GitHub Pages」の実行結果を確認してください。手動で Run workflow しても公開できます。 |
| 公開したページの CSS や JS が 404 になる | ベースパスの不一致です。Pages の Source が「GitHub Actions」になっているか確認してください。ローカルでは `BASE_PATH` を指定してビルドします。 |
| ページを開くとすぐ「ページが見つかりません」になる | URL の末尾スラッシュや大文字・小文字を確認してください。GitHub Pages のパスは大文字・小文字を区別します。 |
| お気に入り・閲覧履歴が消えた | ブラウザの localStorage に保存しているため、ブラウザのデータ削除や別の端末では引き継がれません。 |
