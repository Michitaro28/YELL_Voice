# YELL Voice（仮称）

> すべての子どもに、選べる未来を。

子ども・親／養育者・支援者の3つの立場から、子どもの声が届く／届かない過程と、希望の実現を支える／妨げる社会を体験する人生シミュレーションの**試作版**です。設計の正本は [GAME_DESIGN.md](GAME_DESIGN.md)。

現在は **段階1：垂直スライス**（1家庭・1地域・3視点・1つの共通シナリオ「夏の美術講座」）です。人物・団体・制度はすべて架空で、確率や重みはすべて「ゲーム上の仮定」です。監修・試遊前のため、一般公開はしません。

## 動かす

```bash
npm install
npm run dev          # http://localhost:3000 （コンテンツをコンパイルしてから起動）
```

## 静的ビルド

```bash
npm run build        # content を本番モードで検証 → out/ に静的書き出し
node scripts/serve-out.mjs 4173   # out/ を確認用に配信
```

`out/` を静的ホスティングに置けば動きます。サーバー・API キー・ログイン・外部通信は不要です。

## テスト

```bash
npm test             # ユニット（エンジン・分岐・視点の情報漏れ・セーブ・コンテンツ検証・多数シード試行）
npm run typecheck
npm run build && npm run test:e2e   # Playwright（PC・スマホ、3視点で通しプレイ、保存・再開、キーボード）
npm run validate     # コンテンツ YAML の検証のみ（--production で本番ルール）
```

## 構成

```text
content/            コンテンツの正本（YAML）
  scenarios/        シナリオ・イベント（条件・効果は許可リスト型 DSL）
  endings/          複合エピローグのテーマ
  rights/           子どもの権利条約の条文（暫定の要約、公式訳と照合前）
  resources/        社会資源（架空）
  help/             現実の相談先（verified のものだけ表示）
datasets/sources/   出典台帳（現在は空）
scripts/            compile-content.ts / validate-content.ts / serve-out.mjs
src/
  schemas/          Zod によるコンテンツ契約
  content/          YAML → 検証済み JSON（参照整合性・出典ルール・到達可能性）
  engine/           React から独立した純粋な状態遷移（乱数・NPC 方策は注入可能）
  persistence/      セーブ（seed＋選択列を保存し、読み込み時に再生して検証）
  stores/           Zustand
  components/ app/  画面（Next.js static export）
tests/unit, tests/e2e
docs/               実装計画・decision log・データ調査／監修計画・コンテンツ契約
```

## 既知の制約

- シナリオは1本、イベント約30件。親・養育者や支援者の視点は、子どもが話さない展開だと短く終わります（「気づかない」こと自体も体験の一部ですが、日常イベントの拡充が必要）。
- 文章・確率・資源・エンディングはすべて `review_status: draft`。専門家の監修と子どもの試遊は未実施。
- 相談先は確認済みのものがまだないため、一覧は未掲載（110/119 の緊急案内のみ）。
- 権利条約の見出し・説明は暫定の要約で、公式訳との照合が必要。
- 深刻な場面（sensitivity: moderate 以上）の警告・スキップの仕組みは実装済みだが、現シナリオには該当場面がない。
- セーブは localStorage（IndexedDB/Dexie は未採用。decision log D-007）。
- PWA・オフライン対応、i18n は未着手。
