import type {
  AspirationStatus,
  Condition,
  KnowledgeSource,
  Role,
} from '@/schemas/content';

export const SCHEMA_VERSION = 1;

export type Person = {
  id: string;
  role: Role | null;
  name: string;
  age: number;
  description: string;
  weeklyHours: number;
  /** 今週の残り時間（週の切り替わりで weeklyHours に戻る）。 */
  hours: number;
  /** 隠しパラメータ。UI の視点別 projection には出さない。 */
  traits: Record<string, string>;
};

export type Household = { id: string; money: number; members: string[] };

/** 方向付きの関係（A→B と B→A は別）。 */
export type Relationship = { from: string; to: string; trust: number; contacts: number; note?: string };

export type KnowledgeRecord = {
  person: string;
  fact: string;
  source: KnowledgeSource;
  from?: string;
  day: number;
};

export type Aspiration = {
  id: string;
  owner: string;
  text: string;
  status: AspirationStatus;
  history: { day: number; status: AspirationStatus }[];
};

export type VoiceRecord = {
  seq: number;
  day: number;
  /** 表明が起きたイベント（絵の演出で、どの場面の出来事かを結びつけるため）。 */
  event?: string;
  aspiration: string;
  by: string;
  to: string | null;
  method: 'spoken' | 'written' | 'none';
  content: string;
  received: boolean;
  /** 受け手の解釈（原文とは分離）。 */
  interpretations: { by: string; text: string; rewritten: boolean; day: number }[];
};

export type DecisionRecord = {
  seq: number;
  day: number;
  event?: string;
  aspiration: string;
  by: string;
  outcome: 'pending' | 'accepted' | 'rejected' | 'deferred' | 'rewritten';
  considered: boolean;
  reason?: string;
  feedback: 'none' | 'brief' | 'explained';
  reviewPath: boolean;
};

export type SupportPlan = {
  aspiration: string;
  owner: string;
  status: 'active' | 'suspended';
  consent: 'granted' | 'refused' | 'not_asked';
  steps: { text: string; done: boolean; day: number }[];
  createdDay: number;
  /** 所有者以外が知っている計画の様子（知らされた時点の写し）。人物ID → 写し。 */
  sharedViews: Record<string, PlanSnapshot>;
};

export type PlanSnapshot = {
  status: SupportPlan['status'];
  consent: SupportPlan['consent'];
  steps: { text: string; done: boolean }[];
  day: number;
};

export type ShareRecord = {
  day: number;
  from: string;
  to: string;
  fact: string;
  purpose: string;
  consent: 'granted' | 'refused' | 'not_asked';
  exception?: string;
};

export type RightsRecord = { day: number; article: number; status: 'respected' | 'unmet' | 'at_risk'; note: string };

export type ResourceState = {
  id: string;
  status: 'known' | 'open' | 'applied' | 'used' | 'full' | 'unavailable';
  day: number;
  /** 現在の状態を知っている人。状態が変わると、知らされた人だけに入れ替わる。 */
  knownBy: string[];
};

export type ScheduledEvent = { event: string; day: number; priority: number; seq: number };

export type HistoryEntry = {
  seq: number;
  day: number;
  event: string;
  choice: string | null;
  actor: Role | 'system';
  actorKind: 'player' | 'npc' | 'system';
  /** 視点ごとに見えた文章。キーのない視点には見えていない。 */
  texts: Partial<Record<Role, string>>;
  /** NPC の理由コード（振り返りでのみ表示）。 */
  reasons: string[];
  rightsArticles: number[];
  tags: string[];
};

export type AwaitingChoice = {
  event: string;
  day: number;
  /** プレイヤー視点の本文（描画済み）。 */
  text: string;
  choices: { id: string; label: string; available: boolean; reason?: string }[];
  /** 選べない出来事（受けとめるしかない）。 */
  forced: boolean;
};

export type WorldState = {
  schemaVersion: number;
  contentVersion: string;
  scenarioId: string;
  seed: string;
  day: number;
  /** キー付き乱数を使うため状態は持たない（seed から毎回導出）。 */
  rngState: null;
  /** 世界生成の結果（generation の key → value）。UI へは前提（premise）を通してだけ出す。 */
  generated: Record<string, string>;
  playerId: string;
  role: Role;
  people: Record<string, Person>;
  households: Record<string, Household>;
  relationships: Relationship[];
  knowledge: KnowledgeRecord[];
  aspirations: Aspiration[];
  voiceRecords: VoiceRecord[];
  decisions: DecisionRecord[];
  supportPlans: SupportPlan[];
  shares: ShareRecord[];
  rightsRecords: RightsRecord[];
  resources: ResourceState[];
  flags: string[];
  pendingEvents: ScheduledEvent[];
  firedEvents: Record<string, number>;
  history: HistoryEntry[];
  /** プレイヤーが選んだ選択肢の列（セーブ・再現の正本）。 */
  choiceLog: string[];
  awaiting: AwaitingChoice | null;
  ended: boolean;
  seqCounter: number;
  stepCount: number;
};

export type { Condition };
