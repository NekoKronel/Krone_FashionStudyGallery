# ファッション総合図鑑（Fashion Study Gallery）

ファッションのジャンル・用語・アイテム・コーディネートテクニック・月ごとのトレンドを、初心者にもわかる言葉でまとめた学習用の図鑑サイトです。VRChat などのアバター衣装を選ぶときのヒントも載せています。

- 公開先（GitHub Pages）: `https://nekokronel.github.io/Krone_FashionStudyGallery/`
- 構成: React 19 + TypeScript + Vite（静的サイト。全ページを事前レンダリング）
- データ: `data/` 配下の JSON（コードと分離）
- 月次更新: GitHub Actions が毎月1日にトレンドを収集し、AI で記事を作成して、検証に通れば自動で反映します

実装状況・テスト結果・未実装項目は [docs/IMPLEMENTATION_REPORT.md](docs/IMPLEMENTATION_REPORT.md) にまとめています。

---

## 目次

1. [セットアップ](#1-セットアップ)
2. [ディレクトリ構成](#2-ディレクトリ構成)
3. [データの追加・編集](#3-データの追加編集)
4. [コマンド一覧](#4-コマンド一覧)
5. [GitHub Pages への公開](#5-github-pages-への公開)
6. [月次自動更新の設定](#6-月次自動更新の設定)
7. [APIキーの設定](#7-apiキーの設定)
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
| `npm run generate` | AI によるトレンド記事生成（要 `ANTHROPIC_API_KEY`） |
| `npm run automerge-check` | 現在のブランチの差分が自動マージ条件を満たすか判定 |

## 5. GitHub Pages への公開

1. このリポジトリの既定ブランチを `main` にします（作業ブランチを `main` にマージ）。
2. GitHub の **Settings → Pages → Build and deployment → Source** を **GitHub Actions** にします。
3. `main` に push すると `deploy.yml` が動き、ビルド・スモークテストの後に公開されます。**Actions** タブから手動実行（Run workflow）もできます。

## 6. 月次自動更新の設定

`monthly-update.yml` は **毎月1日 03:00 UTC（日本時間 12:00）** に動きます（`cron: '0 3 1 * *'`）。**Actions → Monthly trend update → Run workflow** から手動でも実行でき、対象年月（`YYYY-MM`）と自動マージの有無を指定できます。

### 処理の流れ

1. **収集**（`npm run collect`）
   - `config/sources.json` の RSS/Atom フィードだけを取得します。記事本文は取得しません。
   - 取得前に各サイトの `robots.txt` を確認し、拒否されていればスキップします。`robots.txt` を取得できない場合（通信エラー・5xx）も、安全のためスキップします。
   - 保存するのは見出し・短い要約（最大200文字）・URL・公開日・取得日だけです。
   - 成功したフィードが2件未満、または記事が10件未満のときは、ここで中止します。
2. **アーカイブ**（`npm run archive-trends`）: 前月以前の `current` / `watch` を `archived` にします。
3. **生成**（`npm run generate`）: Claude API（構造化出力。モデルは環境変数 `TREND_MODEL` で変更可）で記事の下書きを作り、次の処理をします。
   - 出典は「収集した記事の番号」でしか指定できないので、存在しない URL は作られません。
   - 出典が2ドメイン未満、または信頼度が `low` のものは、自動で `watch`（要観察）にします。
   - 存在しない関連IDは取り除きます。
   - 収集した見出し・要約と30文字以上一致する文章や、重複率の高い文章は**転載とみなして除外**します。
   - スキーマ違反、同名・同IDのものは除外します。既存ファイルは上書きしません。
   - 生成した記事には `generatedBy: "ai"`、`verification: "unverified"` を付けます。画面にも「AIが出典をもとに要約」と表示されます。
4. **検証**: 型チェック、データ検証、重複チェック、ユニットテスト、ビルド、スモークテスト、新規トレンドの出典リンクチェックを行います。
5. **ブランチ作成 → push → PR 作成**（`auto/trends-YYYY-MM-<実行ID>`）。PR の本文に生成レポートと検証結果を載せます。
6. **自動マージ**: 次の**すべて**を満たすときだけマージします。満たさない場合は PR を開いたままにし、理由をコメントします。
   - 手順4の検証がすべて成功している
   - 差分が `data/trends/YYYY/MM/*.json` だけで、削除・リネームがない
   - 既存トレンドの変更はアーカイブ化（`status` / `archived` / `updatedAt`）だけで、追加ファイル数が上限以内
   - 設定・ワークフロー・コード・基礎知識データの変更を含まない
7. **デプロイ**: マージ後に `deploy.yml` を起動します。

### 必要なリポジトリ設定

| 設定場所 | 設定 |
|---|---|
| Settings → Actions → General → Workflow permissions | **Allow GitHub Actions to create and approve pull requests** にチェックを入れる（PR 作成に必要） |
| Settings → General → Pull Requests | **Allow squash merging** を有効にする（自動マージは squash を使用） |
| Settings → Pages → Source | **GitHub Actions** |
| Settings → Secrets and variables → Actions | `ANTHROPIC_API_KEY`（必須）、`AUTOMATION_TOKEN`（任意。下記参照） |

ワークフローの権限は最小限にしています。

- `ci.yml`: `contents: read`
- `deploy.yml`: ビルドは `contents: read`、公開ジョブのみ `pages: write` と `id-token: write`
- `monthly-update.yml`: `contents: write`、`pull-requests: write`、`actions: write`（デプロイの起動用）。ワークフロー全体の既定は `permissions: {}` です。

**`main` にブランチ保護（必須ステータスチェック）を設定する場合**: `GITHUB_TOKEN` で作った PR では CI が起動しないため、必須チェックが満たされず自動マージが失敗します。この場合は、対象リポジトリだけに権限を絞った fine-grained personal access token（Contents / Pull requests / Actions の Read and write）を作り、Secret `AUTOMATION_TOKEN` に登録してください。登録すると PR 作成とマージにこのトークンが使われ、CI とデプロイが通常どおり起動します。

## 7. APIキーの設定

AI による記事生成には Anthropic の API キーが必要です。

1. [Claude Console](https://platform.claude.com/) で API キーを発行します。
2. GitHub の **Settings → Secrets and variables → Actions → New repository secret** で、名前を `ANTHROPIC_API_KEY`、値を発行したキーにして登録します。
3. 以上です。キーはワークフローの「AIによるトレンド記事生成」の手順にだけ環境変数として渡されます。

注意事項:

- API キーをソースコード・`config/`・コミット・Issue・PR に**書かないでください**。`.env` は `.gitignore` に入っています。
- ローカルで生成を試す場合は、シェルの環境変数で渡します（`ANTHROPIC_API_KEY=... npm run generate`）。
- 1回の実行で使うのは API 呼び出し1回（出力上限 16,000 トークン、トレンド最大8件）です。件数は環境変数 `MAX_TRENDS`（上限12）、モデルは `TREND_MODEL` で変えられます。
- キーが未設定の場合、生成の手順でエラー終了し、PR は作られません。

## 8. 運用方法

**毎月やること**
- 自動マージされた月は、公開されたトレンドページを確認します。内容に誤りがあれば、`data/trends/YYYY/MM/<id>.json` を直して PR を出してください。
- 自動マージされなかった月は、PR の「自動検証の結果」と Actions のログを見て、直してからマージするか、PR を閉じます。
- 人が出典を確認したトレンドは、`verification` を `source-linked` または `verified` に変えてください。

**情報源を変えるとき**
- `config/sources.json` の `feeds` を編集します。**利用規約で自動取得や転載を禁止しているサイトは追加しないでください**。`allowedSourceDomains` に入っていないドメインの記事は、出典として使われません。
- 設定ファイルの変更は自動マージの対象外です。必ず人が確認してマージします。

**ときどきやること**
- `npm run check:links` で、全出典のリンク切れを確認します。
- 2〜3か月続けて取り上げられたトレンドは、`established` にして、ジャンルや用語の図鑑への追加を検討します。

## 9. トラブルシューティング

| 症状 | 原因と対処 |
|---|---|
| ビルドが「データ検証エラー」で止まる | 表示されたファイルと項目を直してください。参照先 ID の綴り違い、`summary` / `description` の文字数不足、出典 URL が `http://` になっている、などがよくある原因です。 |
| 月次更新が「収集件数が不足しています」で止まる | Actions のログで各フィードの結果（`ok` / `error` / `robots-disallowed`）を確認してください。フィード URL が変わっていれば `config/sources.json` を直します。 |
| 「ANTHROPIC_API_KEY が設定されていません」 | 7章の手順で Secret を登録してください。名前の綴りも確認してください。 |
| 「モデルが生成を拒否しました」「スキーマどおりに解析できませんでした」 | 一時的な問題のことがあります。Run workflow で再実行してください。続く場合は `MAX_TRENDS` を減らしてください。 |
| 「公開条件を満たすトレンドが生成されませんでした」 | 収集した記事の質や量が足りません。情報源を増やすか、翌月まで待ちます。 |
| PR が作られない（403 / not permitted） | 「Allow GitHub Actions to create and approve pull requests」を有効にしてください。 |
| 自動マージされない | PR の「自動検証の結果」を確認してください。ブランチ保護がある場合は 6章の `AUTOMATION_TOKEN` を設定してください。 |
| マージしたのにサイトが更新されない | Actions の「Deploy to GitHub Pages」の実行結果を確認してください。手動で Run workflow しても公開できます。 |
| 公開したページの CSS や JS が 404 になる | ベースパスの不一致です。Pages の Source が「GitHub Actions」になっているか確認してください。ローカルでは `BASE_PATH` を指定してビルドします。 |
| ページを開くとすぐ「ページが見つかりません」になる | URL の末尾スラッシュや大文字・小文字を確認してください。GitHub Pages のパスは大文字・小文字を区別します。 |
| お気に入り・閲覧履歴が消えた | ブラウザの localStorage に保存しているため、ブラウザのデータ削除や別の端末では引き継がれません。 |
