# AGENTS.md — 実装エージェント向けメモ

設計の正本は `GAME_DESIGN.md`。判断の記録は `docs/DECISION_LOG.md`。

## 守ること

- ゲームを「数値の最大化」や「正解選択」にしない。人生や子どもの価値を単一スコアにしない。
- 実測データ（observed）・研究上の推定（research_estimate）・ゲーム上の仮定（game_assumption）を混同しない。出典や制度を捏造しない。observed / research_estimate の確率には、出典台帳の `source_ref` が必須（ビルド時に検証）。
- 架空の資源は名称に「（架空）」を含める。
- 相談先は `review_status: verified`（確認日・確認者つき）のものだけが表示される。未確認の相談先や受付可能性を表示しない。URL にクエリ・識別子を付けない。
- 子どもの内面を他視点の UI に出さない。UI は必ず `engine/projection.ts` を通す。`traits` は隠しパラメータ。
- 条件・効果は `src/schemas/content.ts` の DSL だけ。任意の JS を評価しない。新しい op を足すときはスキーマ・エンジン・コンパイラの検証・テストを同時に更新する。
- 深刻な場面（sensitivity: moderate/severe）には `skip_choice` を必須にしている。スキップに罰を付けない。
- 外部通信・トラッキング・個人情報の収集をしない。

## 作業の流れ

1. `content/` の YAML を編集
2. `npm run validate` で型・参照・出典・到達可能性を検証
3. `npm test`（多数シードの自動試行で全イベント・全テーマへの到達も確認する）
4. 新しい分岐を足したら `tests/unit/branches.test.ts` に台本テストを追加

## エンジンの要点

- 時間は整数日。イベントは（日 → 優先度降順 → ID → 予約順）で処理。同じイベントは重複予約されない。週が替わると各人物の `hours` が `weekly_hours` に戻る。
- 乱数は `keyedRandom(seed, key)`。確率判定は `chance:<key>` のキーだけで決まり、選択の違いでずれない。
- 選択は複製に適用し、失敗したら元の状態は変わらない（原子性）。資源が負になる効果はエラー。
- NPC は選べる選択肢から `npc.weight × modifiers` で抽選し、理由コードを履歴に残す。プレイヤーと同じ資源制約に従う。
- セーブは seed・視点・選択列・版だけ。読み込みは再生で検証する。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
