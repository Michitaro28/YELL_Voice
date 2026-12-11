# コンテンツ契約（DSL）

正本は `src/schemas/content.ts`（Zod）。ここは執筆者向けの要約。

## イベント

```yaml
- id: caregiver_response        # 小文字英数字と _
  version: 1
  fictional: true               # 必須（架空であること）
  country: JP
  title: 講座の話を聞いて
  actor: caregiver              # child | caregiver | supporter | system
  once: false                   # 既定 true。false でも重複予約はされない
  priority: 0                   # 同日内で大きいほど先
  forced: false                 # true = 選べない出来事（選択肢は一つ・条件/コストなし・system 以外）
  sensitivity: none             # moderate/severe は skip_choice 必須（skip_choice には条件・コストを付けない）
  rights_articles: [12, 3]      # content/rights にある条文のみ
  tags: [rights, turning]       # turning は振り返りの「転機」に出る
  conditions: []                # 発生時に評価。満たさなければ何も起きない
  narrative:                    # 視点ごとの本文。キーのない視点には見えない
    caregiver: 文字列 or [{ when: 条件, text: 文字列 }, ...]
  choices:
    - id: listen
      label: 手を止めて、どうして行きたいのか聞く
      conditions: []            # 満たさないと非表示（unavailable_text があれば理由つきで表示）
      costs: [{ var: person.p_caregiver.hours, amount: 1 }]   # 足りなければ選べない
      effects: [...]
      result: 行動した本人に見える文
      observed: { child: ほかの視点から観察できること }        # 内面は書かない
      npc: { weight: 1.5, reason: 話を聞く, modifiers: [{ when: 条件, factor: 2, reason: ... }] }
  fallback: { text: {...}, effects: [] }   # 選べる選択肢がないとき
  source_refs: []
  review_status: draft
```

場面の絵：`stage: { place, time, cast, extras }`（表示専用。判定には使わない）。`place` は home_kitchen / home_living / child_room / library / hidamari / hidamari_office / city_office / workplace / studio / riverside / calendar / classroom / festival、`time` は morning / day / evening / night、`cast` はその場にいて誰からも見える人物ID。`extras` は背景の人物（friend / kids / teacher / coworker）で、世界の人物ではなく関係・状態を持たない。選択肢にも `stage` を書くと、その選択の結果の場面になる（例: 居間で話しかける）。

選べない出来事：`forced: true` の出来事は、プレイヤーの番でも「選べない出来事」として錠前の印つきで出し、ボタンは一つだけ（受けとめる）。ラベルに何が減るかを書く（例：`引き受けるしかない（ハルと話せる時間 −1時間／週）`）。減らす量が残りより多いときは `add_var` の `min` で下限を付ける。

この夏の前提：`scenario.premise` に `{ id, icon, when?, text }` を書く。`when: { key, value }` は世界生成（generation）の結果で、出やすさは重みから「3回に1回」のように示す（ゲーム上の仮定）。`text` は視点ごとで、キーのない視点には出ない。その人が知りえないこと（子どもにとっての家計の金額、他人の価値観など）は書かない。`icon` は family / town / day / night / money / heart / clock / hand。

差し込み語：`{caregiver}`（labels で定義）、`{money}`、`{hours:人物ID}`、`{name:人物ID}`。

## 条件（op）

`flag` / `not_flag` / `var_gte` / `var_lt` / `trust_gte` / `trust_lt` / `trait_is` / `generated_is`（世界生成の結果。人物の性質でない前提＝家計など）/ `knows` / `knows_via` / `aspiration_status` / `chance` / `summary`（エンディング用）/ `all` / `any` / `not`

`chance` は `evidence_kind` 必須。`observed` / `research_estimate` は出典台帳の `source_ref` 必須、`game_assumption` は `note` 必須。

変数は `household.money` と `person.<id>.hours|weekly_hours` のみ。`household.money` は「この夏（シナリオ期間）に家計から自由に使えるお金」で、月ごとには戻らない（本文で「今月」と書かない）。`hours` は今週の残り、`weekly_hours` は毎週戻る基準値（生成で `weekly_hours` を指定すると初週の残りも同じ値になる）。

## 効果（op）

| op | 意味 |
|---|---|
| set_flag / clear_flag | フラグ |
| add_var | 数値の増減（負になるとエラー→全体を巻き戻し）。`min` を付けると、その値より下げない |
| schedule | N日後にイベントを予約。予約済みなら重複させず、より早い日なら前倒しする |
| know | 人物が事実を知る（self / observation / statement / hearsay / inference）。資源について知らされた人は、その時点の資源の状態も知る |
| trust | 方向付きの信頼（0〜5） |
| aspiration | 希望の作成・状態変更（forming / formed / held / changed / withdrawn / realized / continuing） |
| voice | 表明（相手・方法・原文・受領）。表明しない選択は `to: null, method: none` |
| interpret | 受け手の解釈（原文と分離。rewritten で書き換えを記録） |
| decision | 決定（結果・考慮の有無・理由・本人へのフィードバック・再検討経路） |
| plan | 支援計画（create / add_step / complete_step / suspend / resume / consent）。所有者は常に最新を見る。ほかの人は `inform: [人物ID]` で知らされた時点の写しだけを見る。consent では希望の本人に自動で知らされる |
| share | 情報共有（共有元・相手・目的・同意状態・例外理由） |
| rights | 権利保障の記録（respected / unmet / at_risk） |
| resource | 資源の状態（known / open / applied / used / full / unavailable）。状態を知るのは、選択した本人と `inform: [人物ID]` で知らされた人だけ |
| end | 終了 |

## 作品（work）

- 作品は `content/scenarios/<id>.yaml` 一つにつき一つ。`scenario.id` はファイル名と同じにする（ビルド時に検証）。
- 社会資源は `content/resources/<id>.yaml`。エンディングは `content/endings/<id>.yaml` があればそれを、なければ共通の `content/endings/generic.yaml` を使う。権利・相談先・出典・現実のカードは全作品で共通。
- `scenario.work` に、作品ごとの見せ方を書く：`country_name`、`season`（「夏」「学期」など。画面の「この◯◯の前提」「この◯◯が終わる」に使う）、`tagline`、`weight`（抽選の重み。既定1）、`currency`（`unit`・`prefix`・`coin`）、`hours_label`、`roles_intro`（始める前に見せる「あなたは◯◯」）、`deadline_label`、`words`、`realized_line` / `alternative_line` / `not_realized_line`、`hope_label`、`ending_stage`、`place_labels`（場面の絵の名札の上書き）、`rainy_months`、`friend`。
- `scenery`（屋外の景色。`river` 既定・`harbor`・`fjord`・`city_park`・`highland`・`town`）と `motif`（希望の種類。`art` 既定・`language`・`football`・`theatre`・`music`・`science`・`voice`）で、場面の絵を作品に合わせる。`motif` はポスターの絵記号・黒板・舞台の小物に使う。
- `look`（季節の見た目。`summer` 既定・`blossom`・`autumn`・`snow`・`rainy`）で、屋外の場面（riverside・field・plaza）に雪・落ち葉・花びら・雨季の水たまりを重ねる。`snow` の作品では、`rainy_months` の雨の日が雪になる。`season`（期間の呼び名）・`start_month` / `start_day`・本文の日付と、季節が食い違わないようにする。
- 場所（`stage.place`）には、共通の場所に加えて `stage`（舞台）・`assembly`（議場）・`field`（グラウンド）・`plaza`（広場）が使える。名札は `place_labels` で作品ごとに付ける。
- 作品はたねで抽選される（既定は「おまかせ」）。お金の値は、その作品の通貨の単位で書く（表示は `formatMoney`）。
- 締切は `deadline`、終わりは `ending`、実現は旗 `participated` という名前で揃える（画面がこの名前を使う）。

## 差し込み語

`{caregiver}` などのラベル、`{money}`（作品の通貨で表示）、`{hours:人物ID}`、`{name:人物ID}`、`{child}`（子どもの名前）、`{word:キー}`（`work.words` の語。語の中にも差し込み語を書ける）。イベントの題名（title）には差し込まれないので、そのまま書く。共通エンディング（generic）は、新しい作品が `hope` `want` `place` `subject` `grant` `alt` `cost` `deadline_name` `new_hope` `redirect` `season` の語を持つ前提で書かれている。

## 検証（`npm run validate`）

型、ID 重複、人物・事実・資源・条文・イベントの参照、差し込み語、出典ルール、深刻な場面の skip_choice（条件・コストなし）、世界生成の人物・変数、前提の when と generated_is の値、forced（選択肢一つ・条件/コストなし）、相談先の確認情報、到達不能イベント、fallback エンディングの存在、`scenario.id` とファイル名の一致（全作品をそれぞれ検証）。全作品について、多数シードの自動試行（`tests/unit/fuzz.test.ts`）で全イベント・全テーマへの到達を確かめる。
