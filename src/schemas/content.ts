/**
 * コンテンツ契約（YAML 正本 → 検証済み JSON）。
 * 条件・効果は許可リスト型 DSL。任意の JavaScript 文字列は評価しない（設計書 §11）。
 */
import { z } from 'zod';

export const RoleSchema = z.enum(['child', 'caregiver', 'supporter']);
export type Role = z.infer<typeof RoleSchema>;
export const ROLES: readonly Role[] = ['child', 'caregiver', 'supporter'];

export const EvidenceKindSchema = z.enum(['observed', 'research_estimate', 'game_assumption']);
export type EvidenceKind = z.infer<typeof EvidenceKindSchema>;

export const ReviewStatusSchema = z.enum(['draft', 'in_review', 'approved']);

const Id = z.string().regex(/^[a-z][a-z0-9_]*$/, 'id は小文字英数字とアンダースコア');

/** 変更できる数値の許可リスト。person.<id>.hours は今週の残り時間、weekly_hours は週の基準値。 */
export const VarPathSchema = z
  .string()
  .regex(/^(household\.money|person\.[a-z][a-z0-9_]*\.(hours|weekly_hours))$/, '許可されていない変数パス');
export type VarPath = z.infer<typeof VarPathSchema>;

export const AspirationStatusSchema = z.enum([
  'forming', // 形成中
  'formed', // 形成済み
  'held', // 保留
  'changed', // 変更
  'withdrawn', // 撤回
  'realized', // 実現
  'continuing', // 継続
]);
export type AspirationStatus = z.infer<typeof AspirationStatusSchema>;

export const KnowledgeSourceSchema = z.enum(['self', 'observation', 'statement', 'hearsay', 'inference']);
export type KnowledgeSource = z.infer<typeof KnowledgeSourceSchema>;

export const ConsentSchema = z.enum(['granted', 'refused', 'not_asked']);

/** エンディング判定用の要約キー（engine/summary.ts で算出）。 */
export const SummaryKeySchema = z.enum([
  'formed',
  'expressed',
  'received',
  'reached_decider',
  'considered',
  'explained',
  'dismissed',
  'rewritten',
  'promise_dropped',
  'plan_created',
  'plan_suspended',
  'consent_bypassed',
  'resource_shortage',
  'realized',
  'alternative_found',
  'aspiration_changed',
  'change_not_respected',
  'gap_reported',
  'voice_respected',
]);
export type SummaryKey = z.infer<typeof SummaryKeySchema>;

export type Condition =
  | { op: 'flag'; key: string }
  | { op: 'not_flag'; key: string }
  | { op: 'var_gte'; var: VarPath; value: number }
  | { op: 'var_lt'; var: VarPath; value: number }
  | { op: 'trust_gte'; from: string; to: string; value: number }
  | { op: 'trust_lt'; from: string; to: string; value: number }
  | { op: 'trait_is'; person: string; key: string; value: string }
  | { op: 'generated_is'; key: string; value: string }
  | { op: 'knows'; person: string; fact: string }
  | { op: 'knows_via'; person: string; fact: string; source: KnowledgeSource }
  | { op: 'aspiration_status'; id: string; in: AspirationStatus[] }
  | { op: 'chance'; key: string; p: number; evidence_kind: EvidenceKind; source_ref?: string; note?: string }
  | { op: 'summary'; key: SummaryKey; value: boolean }
  | { op: 'all'; of: Condition[] }
  | { op: 'any'; of: Condition[] }
  | { op: 'not'; cond: Condition };

export const ConditionSchema: z.ZodType<Condition> = z.lazy(() =>
  z.discriminatedUnion('op', [
    z.object({ op: z.literal('flag'), key: Id }).strict(),
    z.object({ op: z.literal('not_flag'), key: Id }).strict(),
    z.object({ op: z.literal('var_gte'), var: VarPathSchema, value: z.number() }).strict(),
    z.object({ op: z.literal('var_lt'), var: VarPathSchema, value: z.number() }).strict(),
    z.object({ op: z.literal('trust_gte'), from: Id, to: Id, value: z.number() }).strict(),
    z.object({ op: z.literal('trust_lt'), from: Id, to: Id, value: z.number() }).strict(),
    z.object({ op: z.literal('trait_is'), person: Id, key: Id, value: z.string() }).strict(),
    /** 世界生成（generation）で何が出たか。人物の性質に属さない前提（家計など）に使う。 */
    z.object({ op: z.literal('generated_is'), key: Id, value: z.string() }).strict(),
    z.object({ op: z.literal('knows'), person: Id, fact: Id }).strict(),
    z.object({ op: z.literal('knows_via'), person: Id, fact: Id, source: KnowledgeSourceSchema }).strict(),
    z.object({ op: z.literal('aspiration_status'), id: Id, in: z.array(AspirationStatusSchema).min(1) }).strict(),
    z
      .object({
        op: z.literal('chance'),
        key: Id,
        p: z.number().min(0).max(1),
        evidence_kind: EvidenceKindSchema,
        source_ref: Id.optional(),
        note: z.string().optional(),
      })
      .strict(),
    z.object({ op: z.literal('summary'), key: SummaryKeySchema, value: z.boolean() }).strict(),
    z.object({ op: z.literal('all'), of: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ op: z.literal('any'), of: z.array(ConditionSchema).min(1) }).strict(),
    z.object({ op: z.literal('not'), cond: ConditionSchema }).strict(),
  ]),
) as z.ZodType<Condition>;

export const DecisionOutcomeSchema = z.enum(['pending', 'accepted', 'rejected', 'deferred', 'rewritten']);
export const FeedbackSchema = z.enum(['none', 'brief', 'explained']);

export const EffectSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('set_flag'), key: Id }).strict(),
  z.object({ op: z.literal('clear_flag'), key: Id }).strict(),
  /**
   * 結果が負になる場合は失敗（原子的に巻き戻す）。債務は別モデル。
   * min を指定すると、その値より下がらない（選べない出来事で「あるだけ減る」を表す）。
   */
  z.object({ op: z.literal('add_var'), var: VarPathSchema, delta: z.number().int(), min: z.number().int().min(0).optional() }).strict(),
  z
    .object({ op: z.literal('schedule'), event: Id, delay_days: z.number().int().min(0).max(365), priority: z.number().int().optional() })
    .strict(),
  z
    .object({ op: z.literal('know'), person: Id, fact: Id, source: KnowledgeSourceSchema, from: Id.optional() })
    .strict(),
  z.object({ op: z.literal('trust'), from: Id, to: Id, delta: z.number().int() }).strict(),
  z
    .object({ op: z.literal('aspiration'), id: Id, owner: Id.optional(), text: z.string().optional(), status: AspirationStatusSchema })
    .strict(),
  z
    .object({
      op: z.literal('voice'),
      aspiration: Id,
      by: Id,
      to: Id.nullable(),
      method: z.enum(['spoken', 'written', 'none']),
      content: z.string(),
      received: z.boolean(),
    })
    .strict(),
  /** 受け手の解釈。原文（voice.content）とは別に記録する。 */
  z
    .object({ op: z.literal('interpret'), aspiration: Id, by: Id, text: z.string(), rewritten: z.boolean() })
    .strict(),
  z
    .object({
      op: z.literal('decision'),
      aspiration: Id,
      by: Id,
      outcome: DecisionOutcomeSchema,
      considered: z.boolean(),
      reason: z.string().optional(),
      feedback: FeedbackSchema,
      review_path: z.boolean(),
    })
    .strict(),
  z
    .object({
      op: z.literal('plan'),
      aspiration: Id,
      action: z.enum(['create', 'add_step', 'complete_step', 'suspend', 'resume', 'consent']),
      owner: Id.optional(),
      step: z.string().optional(),
      consent: ConsentSchema.optional(),
      /** この変更（計画の現状）を知らせる相手。所有者は常に最新を知る。consent では希望の本人に自動で知らされる。 */
      inform: z.array(Id).default([]),
    })
    .strict(),
  z
    .object({
      op: z.literal('share'),
      from: Id,
      to: Id,
      fact: Id,
      purpose: z.string(),
      consent: ConsentSchema,
      exception: z.string().optional(),
    })
    .strict(),
  z
    .object({ op: z.literal('rights'), article: z.number().int().positive(), status: z.enum(['respected', 'unmet', 'at_risk']), note: z.string() })
    .strict(),
  z
    .object({
      op: z.literal('resource'),
      resource: Id,
      status: z.enum(['known', 'open', 'applied', 'used', 'full', 'unavailable']),
      /** この状態を知る人。選択した本人（行動主体）には自動で知らされる。 */
      inform: z.array(Id).default([]),
    })
    .strict(),
  z.object({ op: z.literal('end') }).strict(),
]);
export type Effect = z.infer<typeof EffectSchema>;

const RoleText = z.partialRecord(RoleSchema, z.string());

const NarrativeVariantSchema = z.object({ when: ConditionSchema.optional(), text: z.string() }).strict();
/** 視点ごとの本文。文字列、または条件付きの候補リスト（最初に一致したものを使う）。 */
const NarrativeSchema = z.partialRecord(RoleSchema, z.union([z.string(), z.array(NarrativeVariantSchema).min(1)]));
export type Narrative = z.infer<typeof NarrativeSchema>;

/** 場面の絵（表示専用。ゲームの判定には使わない）。 */
export const PLACES = [
  'home_kitchen',
  'home_living',
  'child_room',
  'library',
  'hidamari',
  'hidamari_office',
  'city_office',
  'workplace',
  'studio',
  'riverside',
  'calendar',
  'classroom',
  'festival',
  'stage',
  'assembly',
  'field',
  'plaza',
] as const;
/** 屋外（riverside）の景色。作品の舞台に合わせる（表示専用）。 */
export const SCENERIES = ['river', 'harbor', 'fjord', 'city_park', 'highland', 'town'] as const;
/** 作品の希望の種類。ポスターや舞台の小道具に使う（表示専用）。 */
export const MOTIFS = ['art', 'language', 'football', 'theatre', 'music', 'science', 'voice'] as const;
/** 季節の見た目（屋外の雪・落ち葉・花びら・雨季）。物語の期間に合わせる（表示専用）。 */
export const LOOKS = ['summer', 'blossom', 'autumn', 'snow', 'rainy'] as const;
/** 場面に描く脇役（ゲーム世界の人物データではない、絵の上だけの人物）。 */
export const EXTRAS = ['friend', 'kids', 'teacher', 'coworker'] as const;
export const StageSchema = z
  .object({
    place: z.enum(PLACES),
    time: z.enum(['morning', 'day', 'evening', 'night']).default('day'),
    /** 場面に描く人物。ここに描かれるのは、その場にいて誰からも見える人だけ。 */
    cast: z.array(Id).default([]),
    /** 脇役（友だち、ほかの子、先生、同僚）。絵の上だけの人物。 */
    extras: z.array(z.enum(EXTRAS)).default([]),
  })
  .strict();
export type Stage = z.infer<typeof StageSchema>;
export type Place = Stage['place'];

export const ChoiceSchema = z
  .object({
    id: Id,
    label: z.string(),
    conditions: z.array(ConditionSchema).default([]),
    /** 条件を満たさないときに選択肢を表示する場合の理由文。省略時は非表示。 */
    unavailable_text: z.string().optional(),
    /** この選択の結果の場面が、イベントの場面と違うとき（例: 居間で話しかける）。 */
    stage: StageSchema.optional(),
    costs: z.array(z.object({ var: VarPathSchema, amount: z.number().int().positive() }).strict()).default([]),
    effects: z.array(EffectSchema).default([]),
    /** 選んだ本人に表示する結果。 */
    result: z.string().optional(),
    /** 他の視点に見える（観察できる）こと。内面は書かない。 */
    observed: RoleText.default({}),
    npc: z
      .object({
        weight: z.number().min(0),
        reason: z.string(),
        modifiers: z
          .array(z.object({ when: ConditionSchema, factor: z.number().min(0), reason: z.string() }).strict())
          .default([]),
      })
      .strict()
      .optional(),
    tags: z.array(z.string()).default([]),
  })
  .strict();
export type Choice = z.infer<typeof ChoiceSchema>;

export const SensitivitySchema = z.enum(['none', 'mild', 'moderate', 'severe']);


export const EventSchema = z
  .object({
    id: Id,
    version: z.number().int().positive(),
    fictional: z.literal(true),
    country: z.string().length(2),
    title: z.string(),
    actor: z.union([RoleSchema, z.literal('system')]),
    /** once=true は一度だけ発生。false でも同一イベントの重複予約はしない。 */
    once: z.boolean().default(true),
    priority: z.number().int().default(0),
    /** 選べない出来事。本人の意思と関係なく起きる（選択肢は一つで、条件・コストなし）。 */
    forced: z.boolean().default(false),
    sensitivity: SensitivitySchema.default('none'),
    /** 深刻な場面（moderate 以上）で「とばす」を選んだときの選択肢。 */
    skip_choice: Id.optional(),
    rights_articles: z.array(z.number().int().positive()).default([]),
    tags: z.array(z.string()).default([]),
    conditions: z.array(ConditionSchema).default([]),
    narrative: NarrativeSchema,
    stage: StageSchema.optional(),
    choices: z.array(ChoiceSchema).min(1),
    /** 選べる選択肢が一つもないときに使う安全な代替。 */
    fallback: z.object({ text: RoleText, effects: z.array(EffectSchema).default([]) }).strict().optional(),
    source_refs: z.array(Id).default([]),
    review_status: ReviewStatusSchema,
  })
  .strict();
export type GameEvent = z.infer<typeof EventSchema>;

const GenOptionSchema = z
  .object({
    value: z.string(),
    /** 説明ページでの呼び名（表示専用）。 */
    label: z.string().optional(),
    weight: z.number().positive(),
    vars: z.record(VarPathSchema, z.number().int().min(0)).default({}),
    flags: z.array(Id).default([]),
  })
  .strict();

export const PersonTemplateSchema = z
  .object({
    id: Id,
    role: RoleSchema.nullable(),
    name: z.string(),
    age: z.number().int().min(0).max(120),
    description: z.string(),
    weekly_hours: z.number().int().min(0),
    traits: z.record(Id, z.string()).default({}),
  })
  .strict();

/** 作品の表示に使う情報（画面の言葉・通貨・季節など）。判定には使わない。 */
export const WorkInfoSchema = z
  .object({
    /** 国名（表示用）。 */
    country_name: z.string(),
    /** 「この夏」の「夏」。作品の期間の呼び名（夏・学期 など）。 */
    season: z.string().default('夏'),
    /** 作品を選ぶ・明かすときのひとこと。 */
    tagline: z.string(),
    /** 抽選の重み（ゲーム上の仮定）。 */
    weight: z.number().positive().default(1),
    currency: z
      .object({ unit: z.string(), prefix: z.boolean().default(false), coin: z.number().positive() })
      .strict()
      .default({ unit: '円', prefix: false, coin: 2000 }),
    hours_label: z.object({ child: z.string(), caregiver: z.string(), supporter: z.string() }).strict(),
    roles_intro: z
      .object({
        child: z.object({ who: z.string(), desc: z.string() }).strict(),
        caregiver: z.object({ who: z.string(), desc: z.string() }).strict(),
        supporter: z.object({ who: z.string(), desc: z.string() }).strict(),
      })
      .strict(),
    /** カレンダーの赤い印の説明（例: 講座の申込締切）。締切イベントは id が deadline。 */
    deadline_label: z.string().optional(),
    /** 差し込み語 {word:キー}。エンディングの共通文などで使う。 */
    words: z.record(Id, z.string()).default({}),
    /** エピローグの一文（希望の実現）。 */
    realized_line: z.string(),
    alternative_line: z.string(),
    not_realized_line: z.string(),
    /** 振り返りで、希望をどう呼ぶか（例: ハルの講座への希望）。 */
    hope_label: z.string(),
    /** 最後の場面の場所と時間。 */
    ending_stage: z.object({ place: z.enum(PLACES), time: z.enum(['morning', 'day', 'evening', 'night']).default('evening') }).strict(),
    /** 場所の呼び名の上書き（例: hidamari → 地域の学習スペース「ひだまり」）。 */
    place_labels: z.partialRecord(z.enum(PLACES), z.string()).default({}),
    /** 雨の日がある月（場面の絵の天気。表示専用）。 */
    rainy_months: z.array(z.number().int().min(1).max(12)).default([]),
    /** 屋外（riverside）の景色。 */
    scenery: z.enum(SCENERIES).default('river'),
    /** 希望の種類（ポスター・舞台の小道具）。 */
    motif: z.enum(MOTIFS).default('art'),
    /** 季節の見た目。snow のときは、雨の月の天気が雪になる。 */
    look: z.enum(LOOKS).default('summer'),
    /** 子どもの友だち（いれば、最後の場面にいる）。flag が立っているときだけ。 */
    friend: z.object({ flag: Id, name: z.string() }).strict().optional(),
  })
  .strict();

export const ScenarioSchema = z
  .object({
    id: Id,
    version: z.number().int().positive(),
    title: z.string(),
    summary: z.string(),
    country: z.string().length(2),
    work: WorkInfoSchema,
    fictional: z.literal(true),
    /** 0日目の暦（月・日）。年は持たない。 */
    start_month: z.number().int().min(1).max(12),
    start_day: z.number().int().min(1).max(31),
    end_day: z.number().int().positive(),
    setting: z.string(),
    focus_aspiration: Id,
    people: z.array(PersonTemplateSchema).min(3),
    household: z.object({ money: z.number().int().min(0), members: z.array(Id) }).strict(),
    relationships: z
      .array(z.object({ from: Id, to: Id, trust: z.number().int().min(0).max(5), note: z.string().optional() }).strict())
      .default([]),
    facts: z.record(Id, z.string()),
    initial_knowledge: z.array(z.object({ person: Id, fact: Id, source: KnowledgeSourceSchema }).strict()).default([]),
    initial_flags: z.array(Id).default([]),
    generation: z
      .array(
        z
          .object({
            key: Id,
            /** 説明ページでの見出し（表示専用）。 */
            title: z.string().optional(),
            person: Id.optional(),
            trait: Id.optional(),
            evidence_kind: EvidenceKindSchema,
            note: z.string(),
            options: z.array(GenOptionSchema).min(1),
          })
          .strict(),
      )
      .default([]),
    /**
     * この夏の前提（本人が選んだものではない初期条件）。視点ごとに、その人が知りうることだけを書く。
     * when は世界生成の結果。出やすさは generation の重みから示す（統計ではなくゲーム上の仮定）。
     */
    premise: z
      .array(
        z
          .object({
            id: Id,
            icon: z.enum(['family', 'town', 'day', 'night', 'money', 'heart', 'clock', 'hand']),
            when: z.object({ key: Id, value: z.string() }).strict().optional(),
            text: RoleText,
          })
          .strict(),
      )
      .default([]),
    /** {caregiver} 等の差し込み語。trait の値から決まる。 */
    labels: z.record(Id, z.object({ person: Id, trait: Id, map: z.record(z.string(), z.string()) }).strict()).default({}),
    initial_events: z.array(z.object({ event: Id, day: z.number().int().min(0), priority: z.number().int().optional() }).strict()).min(1),
    resources: z.array(Id).default([]),
    source_refs: z.array(Id).default([]),
    review_status: ReviewStatusSchema,
  })
  .strict();
export type Scenario = z.infer<typeof ScenarioSchema>;

export const ResourceSchema = z
  .object({
    id: Id,
    name: z.string(),
    fictional: z.boolean(),
    category: z.enum(['education', 'living', 'culture', 'consultation', 'family_support', 'accommodation']),
    description: z.string(),
    eligibility: z.string(),
    cost_yen: z.number().int().min(0),
    distance: z.string(),
    capacity: z.string(),
    waiting: z.string(),
    awareness: z.string(),
    continuity: z.string(),
    how_to_use: z.string(),
    region: z.string(),
    period: z.string(),
    evidence_kind: EvidenceKindSchema,
    source_refs: z.array(Id).default([]),
    review_status: ReviewStatusSchema,
  })
  .strict();
export type Resource = z.infer<typeof ResourceSchema>;

export const EndingThemeSchema = z
  .object({
    id: Id,
    title: z.string(),
    order: z.number().int(),
    when: ConditionSchema,
    /** 他のテーマが一つも該当しないときだけ使う。 */
    fallback: z.boolean().default(false),
    text: z.object({ child: z.string(), caregiver: z.string(), supporter: z.string() }).strict(),
    reflection: z.string(),
    review_status: ReviewStatusSchema,
  })
  .strict();
export type EndingTheme = z.infer<typeof EndingThemeSchema>;

export const RightsArticleSchema = z
  .object({
    article: z.number().int().positive(),
    title: z.string(),
    plain: z.string(),
    general_principle: z.boolean().default(false),
    source_refs: z.array(Id).default([]),
    review_status: ReviewStatusSchema,
  })
  .strict();
export type RightsArticle = z.infer<typeof RightsArticleSchema>;

export const ContactSchema = z
  .object({
    id: Id,
    name: z.string(),
    operator: z.string(),
    url: z.string().url().nullable(),
    phone: z.string().nullable(),
    target_age: z.string(),
    region: z.string(),
    hours: z.string(),
    fee: z.string(),
    how_to_use: z.string(),
    confidentiality: z.string(),
    emergency_note: z.string(),
    topics: z.array(z.enum(['listen', 'realize', 'rights', 'find', 'support_others'])).min(1),
    checked_at: z.string().nullable(),
    checked_by: z.string().nullable(),
    review_status: z.enum(['unverified', 'verified']),
  })
  .strict();
export type Contact = z.infer<typeof ContactSchema>;

export const SourceSchema = z
  .object({
    source_id: Id,
    title: z.string(),
    publisher: z.string(),
    url: z.string().url(),
    survey_year: z.string().nullable(),
    published: z.string().nullable(),
    retrieved: z.string().nullable(),
    population: z.string().nullable(),
    region: z.string().nullable(),
    denominator: z.string().nullable(),
    unit: z.string().nullable(),
    definition: z.string().nullable(),
    value: z.string().nullable(),
    missing: z.string().nullable(),
    license: z.string().nullable(),
    application: z.string().nullable(),
    evidence_kind: EvidenceKindSchema,
    review_status: z.enum(['candidate', 'verified', 'rejected']),
  })
  .strict();
export type Source = z.infer<typeof SourceSchema>;

const RealityItemSchema = z
  .object({
    label: z.string().optional(),
    title: z.string().optional(),
    text: z.string().optional(),
    value: z.number().optional(),
    unit: z.string().optional(),
    who: z.enum(['child', 'caregiver', 'supporter', 'friend']).nullable().optional(),
  })
  .strict();

/** 「ゲームの外の、ほんとうのこと」。現実の統計・文書・実践を、出典つきで紹介するカード。 */
export const RealityCardSchema = z
  .object({
    id: Id,
    /** ending=エンディング、help=相談先ページ（日本）、world=相談先ページの「世界では？」 */
    placement: z
      .union([z.enum(['ending', 'help', 'world']), z.array(z.enum(['ending', 'help', 'world'])).min(1)])
      .transform((p) => (Array.isArray(p) ? p : [p])),
    /** 国・地域の札（例: ノルウェー、EU）。日本の資料では省略。 */
    region: z.string().optional(),
    /** エンディングで、この国の作品のときだけ出す（省略すると、どの作品でも出す）。 */
    country: z.string().length(2).optional(),
    order: z.number().int().default(0),
    show_when: ConditionSchema.optional(),
    title: z.string(),
    text: z.string(),
    figure: z
      .object({
        kind: z.enum(['pictogram', 'bars', 'number', 'steps', 'list', 'rank']),
        unit: z.string().optional(),
        /** rank のとき、順位をつけた国の数。 */
        of: z.number().int().positive().optional(),
        items: z.array(RealityItemSchema).min(1),
      })
      .strict()
      .optional(),
    caveat: z.string(),
    source_ref: Id,
    review_status: ReviewStatusSchema,
  })
  .strict();
export type RealityCard = z.infer<typeof RealityCardSchema> & {
  /** 出典が第二者確認済み（verified）か。開発版でだけ false のカードが残る。 */
  verified: boolean;
  source: { title: string; publisher: string; published: string | null; url: string };
};

export type CompiledContent = {
  contentVersion: string;
  scenario: Scenario;
  events: Record<string, GameEvent>;
  resources: Record<string, Resource>;
  endings: EndingTheme[];
  rights: RightsArticle[];
  contacts: Contact[];
  sources: Source[];
  reality: RealityCard[];
};
