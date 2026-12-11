/**
 * YAML 正本を検証済みの CompiledContent に変換する（ビルド時に実行）。
 * 型（Zod）と参照整合性・出典ルール・到達可能性を検証し、問題があれば全件を報告する。
 */
import { createHash } from 'node:crypto';
import {
  ContactSchema,
  EndingThemeSchema,
  EventSchema,
  RealityCardSchema,
  ResourceSchema,
  RightsArticleSchema,
  ScenarioSchema,
  SourceSchema,
  type CompiledContent,
  type Condition,
  type Effect,
  type GameEvent,
  type RealityCard,
} from '@/schemas/content';
import { PLACEHOLDER_RE } from '@/engine/text';
import { z } from 'zod';

export type RawContent = {
  scenario: unknown; // { scenario, events }
  endings: unknown;
  rights: unknown;
  contacts: unknown;
  resources: unknown;
  sources: unknown;
  reality: unknown;
};

export class ContentError extends Error {
  constructor(public problems: string[]) {
    super(`コンテンツ検証エラー ${problems.length}件:\n- ${problems.join('\n- ')}`);
  }
}

/** YAML アンカーで効果リストを入れ子にした箇所を平らにする。 */
function flattenEffects(ev: unknown): unknown {
  if (!ev || typeof ev !== 'object') return ev;
  const e = ev as { choices?: { effects?: unknown[] }[] };
  for (const c of e.choices ?? []) {
    if (Array.isArray(c.effects)) c.effects = c.effects.flat(3);
  }
  return ev;
}

function parse<T>(schema: z.ZodType<T>, value: unknown, where: string, problems: string[]): T | undefined {
  const r = schema.safeParse(value);
  if (r.success) return r.data;
  for (const issue of r.error.issues) problems.push(`${where} ${issue.path.join('.')}: ${issue.message}`);
  return undefined;
}

function walkConditions(c: Condition, f: (c: Condition) => void) {
  f(c);
  if (c.op === 'all' || c.op === 'any') c.of.forEach((x) => walkConditions(x, f));
  if (c.op === 'not') walkConditions(c.cond, f);
}

export function compileContent(raw: RawContent, opts: { production?: boolean } = {}): CompiledContent {
  const problems: string[] = [];
  const root = raw.scenario as { scenario?: unknown; events?: unknown[] };
  const scenario = parse(ScenarioSchema, root.scenario, 'scenario', problems);
  const events: GameEvent[] = [];
  for (const [i, e] of (root.events ?? []).entries()) {
    const id = (e as { id?: string })?.id ?? `#${i}`;
    const ev = parse(EventSchema, flattenEffects(e), `event ${id}`, problems);
    if (ev) events.push(ev);
  }
  const endings = parse(z.array(EndingThemeSchema), raw.endings, 'endings', problems) ?? [];
  const rights = parse(z.array(RightsArticleSchema), raw.rights, 'rights', problems) ?? [];
  const contacts = parse(z.array(ContactSchema), raw.contacts, 'contacts', problems) ?? [];
  const resources = parse(z.array(ResourceSchema), raw.resources, 'resources', problems) ?? [];
  const sources = parse(z.array(SourceSchema), raw.sources, 'sources', problems) ?? [];
  const realityRaw = parse(z.array(RealityCardSchema), raw.reality ?? [], 'reality', problems) ?? [];
  if (!scenario) throw new ContentError(problems);

  // ---- 参照整合性 ----
  const eventIds = new Set<string>();
  for (const e of events) {
    if (eventIds.has(e.id)) problems.push(`event id 重複: ${e.id}`);
    eventIds.add(e.id);
  }
  const personIds = new Set(scenario.people.map((p) => p.id));
  const resourceIds = new Set(resources.map((r) => r.id));
  const factIds = new Set([...Object.keys(scenario.facts), ...resourceIds]);
  const articles = new Set(rights.map((r) => r.article));
  const sourceById = new Map(sources.map((s) => [s.source_id, s]));
  const traitKeys = new Set<string>();
  for (const p of scenario.people) for (const k of Object.keys(p.traits)) traitKeys.add(`${p.id}.${k}`);
  for (const g of scenario.generation) if (g.person && g.trait) traitKeys.add(`${g.person}.${g.trait}`);

  for (const role of ['child', 'caregiver', 'supporter'] as const) {
    if (!scenario.people.some((p) => p.role === role)) problems.push(`scenario: ${role} の人物がいない`);
  }
  if (!factIds.has(scenario.focus_aspiration)) problems.push(`focus_aspiration ${scenario.focus_aspiration} が facts にない`);
  for (const id of scenario.resources) if (!resourceIds.has(id)) problems.push(`scenario.resources: 未定義 ${id}`);
  for (const ie of scenario.initial_events) if (!eventIds.has(ie.event)) problems.push(`initial_events: 未定義 ${ie.event}`);
  for (const r of scenario.relationships) {
    if (!personIds.has(r.from) || !personIds.has(r.to)) problems.push(`relationship: 未定義の人物 ${r.from}→${r.to}`);
  }
  for (const k of scenario.initial_knowledge) {
    if (!personIds.has(k.person)) problems.push(`initial_knowledge: 未定義の人物 ${k.person}`);
    if (!factIds.has(k.fact)) problems.push(`initial_knowledge: 未定義の事実 ${k.fact}`);
  }
  for (const m of scenario.household.members) if (!personIds.has(m)) problems.push(`household: 未定義の人物 ${m}`);
  for (const [name, l] of Object.entries(scenario.labels)) {
    if (!traitKeys.has(`${l.person}.${l.trait}`)) problems.push(`label ${name}: ${l.person}.${l.trait} は生成も初期設定もされない`);
  }
  for (const ref of scenario.source_refs) checkSource(ref, 'scenario');

  function checkSource(ref: string, where: string) {
    const s = sourceById.get(ref);
    if (!s) problems.push(`${where}: 出典台帳にない source_ref ${ref}`);
    else if (opts.production && s.review_status !== 'verified') problems.push(`${where}: 未検証の出典 ${ref} は本番ビルドに含められない`);
  }

  const checkVar = (v: string, where: string) => {
    const m = /^person\.([a-z0-9_]+)\./.exec(v);
    if (m && !personIds.has(m[1]!)) problems.push(`${where}: 変数 ${v} の人物が未定義`);
  };

  for (const g of scenario.generation) {
    const w = `generation ${g.key}`;
    if (g.person && !personIds.has(g.person)) problems.push(`${w}: 人物 ${g.person} が未定義`);
    if ((g.person === undefined) !== (g.trait === undefined)) problems.push(`${w}: person と trait は両方指定する`);
    for (const opt of g.options) {
      for (const path of Object.keys(opt.vars)) checkVar(path, w);
    }
  }

  const generation = scenario.generation;
  function checkGenerated(key: string, value: string, where: string) {
    const g = generation.find((x) => x.key === key);
    if (!g) problems.push(`${where}: 世界生成に ${key} がない`);
    else if (!g.options.some((o) => o.value === value)) problems.push(`${where}: ${key} に値 ${value} はない`);
  }

  const checkCondition = (c: Condition, where: string) =>
    walkConditions(c, (x) => {
      switch (x.op) {
        case 'var_gte':
        case 'var_lt':
          checkVar(x.var, where);
          break;
        case 'trust_gte':
        case 'trust_lt':
          if (!personIds.has(x.from) || !personIds.has(x.to)) problems.push(`${where}: trust の人物が未定義`);
          break;
        case 'trait_is':
          if (!traitKeys.has(`${x.person}.${x.key}`)) problems.push(`${where}: trait ${x.person}.${x.key} が未定義`);
          break;
        case 'generated_is':
          checkGenerated(x.key, x.value, where);
          break;
        case 'knows':
        case 'knows_via':
          if (!personIds.has(x.person)) problems.push(`${where}: 人物 ${x.person} が未定義`);
          if (!factIds.has(x.fact)) problems.push(`${where}: 事実 ${x.fact} が未定義`);
          break;
        case 'aspiration_status':
          if (!factIds.has(x.id)) problems.push(`${where}: 希望 ${x.id} が未定義`);
          break;
        case 'chance':
          // 統計・研究に基づく確率は出典が必須。ゲーム上の仮定はその旨を明示する。
          if (x.evidence_kind !== 'game_assumption' && !x.source_ref)
            problems.push(`${where}: chance ${x.key} は ${x.evidence_kind} なのに source_ref がない`);
          if (x.source_ref) checkSource(x.source_ref, where);
          if (x.evidence_kind === 'game_assumption' && !x.note) problems.push(`${where}: chance ${x.key} に仮定の説明(note)がない`);
          break;
      }
    });

  const checkEffect = (e: Effect, where: string) => {
    const persons: string[] = [];
    switch (e.op) {
      case 'add_var':
        checkVar(e.var, where);
        break;
      case 'schedule':
        if (!eventIds.has(e.event)) problems.push(`${where}: schedule 先 ${e.event} が未定義`);
        break;
      case 'know':
        persons.push(e.person, ...(e.from ? [e.from] : []));
        if (!factIds.has(e.fact)) problems.push(`${where}: 事実 ${e.fact} が未定義`);
        break;
      case 'trust':
        persons.push(e.from, e.to);
        break;
      case 'aspiration':
        if (!factIds.has(e.id)) problems.push(`${where}: 希望 ${e.id} が facts にない`);
        if (e.owner) persons.push(e.owner);
        break;
      case 'voice':
        persons.push(e.by, ...(e.to ? [e.to] : []));
        break;
      case 'interpret':
      case 'decision':
        persons.push(e.by);
        break;
      case 'plan':
        if (e.owner) persons.push(e.owner);
        persons.push(...e.inform);
        break;
      case 'share':
        persons.push(e.from, e.to);
        if (!factIds.has(e.fact)) problems.push(`${where}: 事実 ${e.fact} が未定義`);
        break;
      case 'rights':
        if (!articles.has(e.article)) problems.push(`${where}: 第${e.article}条 が権利データにない`);
        break;
      case 'resource':
        if (!resourceIds.has(e.resource)) problems.push(`${where}: 資源 ${e.resource} が未定義`);
        persons.push(...e.inform);
        break;
    }
    for (const p of persons) if (!personIds.has(p)) problems.push(`${where}: 人物 ${p} が未定義`);
  };

  const checkText = (t: string, where: string) => {
    for (const m of t.matchAll(PLACEHOLDER_RE)) {
      const [, key, arg] = m;
      if (key === 'money' || key === 'child') continue;
      if (key === 'word') {
        if (!arg || scenario.work.words[arg] === undefined) problems.push(`${where}: 差し込み語 {word:${arg}} が work.words にない`);
        continue;
      }
      if (key === 'hours' || key === 'name') {
        if (!arg || !personIds.has(arg)) problems.push(`${where}: 差し込み語 {${key}:${arg}} の人物が未定義`);
        continue;
      }
      if (!scenario.labels[key!]) problems.push(`${where}: 未定義の差し込み語 {${key}}`);
    }
  };

  const premiseIds = new Set<string>();
  for (const p of scenario.premise) {
    if (premiseIds.has(p.id)) problems.push(`premise ${p.id}: id が重複`);
    premiseIds.add(p.id);
    if (p.when) checkGenerated(p.when.key, p.when.value, `premise ${p.id}`);
    if (Object.keys(p.text).length === 0) problems.push(`premise ${p.id}: どの視点の本文もない`);
    for (const t of Object.values(p.text)) if (t) checkText(t, `premise ${p.id}`);
  }

  const scheduled = new Set(scenario.initial_events.map((x) => x.event));
  for (const ev of events) {
    const w = `event ${ev.id}`;
    ev.conditions.forEach((c) => checkCondition(c, w));
    for (const r of ev.rights_articles) if (!articles.has(r)) problems.push(`${w}: 第${r}条 が権利データにない`);
    for (const ref of ev.source_refs) checkSource(ref, w);
    for (const p of ev.stage?.cast ?? []) if (!personIds.has(p)) problems.push(`${w}: stage.cast の人物 ${p} が未定義`);
    if (ev.actor === 'system' && ev.choices.some((c) => c.npc === undefined))
      problems.push(`${w}: system イベントの選択肢には npc.reason が必要`);
    if ((ev.sensitivity === 'moderate' || ev.sensitivity === 'severe') && !ev.skip_choice)
      problems.push(`${w}: 深刻な場面には skip_choice が必要`);
    // 選べない出来事: 受けとめる選択肢が一つだけ。条件やコストで「選べない」状態にしない。
    if (ev.forced) {
      if (ev.choices.length !== 1) problems.push(`${w}: forced イベントの選択肢は一つだけ`);
      else if (ev.choices[0]!.conditions.length > 0 || ev.choices[0]!.costs.length > 0)
        problems.push(`${w}: forced イベントの選択肢には条件やコストを付けない`);
      if (ev.actor === 'system') problems.push(`${w}: forced は人物の出来事に使う（system は元から選べない）`);
    }
    if (ev.skip_choice) {
      const skip = ev.choices.find((c) => c.id === ev.skip_choice);
      if (!skip) problems.push(`${w}: skip_choice が選択肢にない`);
      // スキップに罰を付けない: いつでも選べて、時間やお金を使わないこと。
      else if (skip.conditions.length > 0 || skip.costs.length > 0)
        problems.push(`${w}: skip_choice ${skip.id} には条件やコストを付けない`);
    }
    const choiceIds = new Set<string>();
    for (const [role, n] of Object.entries(ev.narrative)) {
      if (typeof n === 'string') checkText(n, `${w}.narrative.${role}`);
      else
        n.forEach((v, i) => {
          checkText(v.text, `${w}.narrative.${role}[${i}]`);
          if (v.when) checkCondition(v.when, w);
        });
    }
    for (const c of ev.choices) {
      const cw = `${w}.${c.id}`;
      if (choiceIds.has(c.id)) problems.push(`${w}: choice id 重複 ${c.id}`);
      choiceIds.add(c.id);
      checkText(c.label, cw);
      for (const p of c.stage?.cast ?? []) if (!personIds.has(p)) problems.push(`${cw}: stage.cast の人物 ${p} が未定義`);
      if (c.result) checkText(c.result, cw);
      for (const t of Object.values(c.observed)) if (t) checkText(t, cw);
      c.conditions.forEach((x) => checkCondition(x, cw));
      c.costs.forEach((x) => checkVar(x.var, cw));
      c.effects.forEach((x) => {
        checkEffect(x, cw);
        if (x.op === 'schedule') scheduled.add(x.event);
      });
      c.npc?.modifiers.forEach((m) => checkCondition(m.when, cw));
      // 行動主体の視点に見えない選択肢は作らない
      if (ev.actor !== 'system' && !ev.narrative[ev.actor]) problems.push(`${w}: 行動主体(${ev.actor})の本文がない`);
    }
  }
  for (const ev of events) if (!scheduled.has(ev.id)) problems.push(`event ${ev.id}: どこからも予約されない（到達不能）`);

  for (const t of endings) {
    if (!t.fallback) checkCondition(t.when, `ending ${t.id}`);
    for (const txt of Object.values(t.text)) checkText(txt, `ending ${t.id}`);
  }
  if (!endings.some((t) => t.fallback)) problems.push('endings: fallback テーマが一つもない');

  for (const c of contacts) {
    if (c.review_status === 'verified' && (!c.checked_at || !c.checked_by || (!c.url && !c.phone)))
      problems.push(`contact ${c.id}: verified には確認日・確認者・URLか電話番号が必要`);
    if (c.url && /[?#]/.test(c.url)) problems.push(`contact ${c.id}: URL にクエリやフラグメントを含めない`);
  }

  for (const r of resources) for (const ref of r.source_refs) checkSource(ref, `resource ${r.id}`);
  for (const r of resources) {
    if (r.evidence_kind !== 'game_assumption' && r.source_refs.length === 0)
      problems.push(`resource ${r.id}: ${r.evidence_kind} には出典が必要`);
    if (r.fictional && !r.name.includes('架空')) problems.push(`resource ${r.id}: 架空の資源は名称に（架空）を含める`);
  }

  // 現実の統計・実践のカード: 出典は台帳に必須。第二者確認前（verified 以外）は本番ビルドから除外する（設計書 §12）。
  const reality: RealityCard[] = [];
  const realityIds = new Set<string>();
  for (const c of realityRaw) {
    if (realityIds.has(c.id)) problems.push(`reality ${c.id}: id が重複`);
    realityIds.add(c.id);
    const src = sourceById.get(c.source_ref);
    if (!src) {
      problems.push(`reality ${c.id}: 出典台帳にない source_ref ${c.source_ref}`);
      continue;
    }
    if (src.review_status === 'rejected') problems.push(`reality ${c.id}: 不採用の出典 ${c.source_ref}`);
    if (c.figure?.kind === 'rank') {
      const of = c.figure.of;
      if (!of) problems.push(`reality ${c.id}: rank には of（順位をつけた数）が必要`);
      else if (c.figure.items.some((it) => !it.value || it.value < 1 || it.value > of)) problems.push(`reality ${c.id}: 順位が 1〜${of} の範囲にない`);
    }
    const verified = src.review_status === 'verified';
    if (opts.production && !verified) continue;
    reality.push({ ...c, verified, source: { title: src.title, publisher: src.publisher, published: src.published, url: src.url } });
  }
  reality.sort((a, b) => a.order - b.order);

  if (problems.length > 0) throw new ContentError(problems);

  const body = {
    scenario,
    events: Object.fromEntries(events.map((e) => [e.id, e])),
    resources: Object.fromEntries(resources.map((r) => [r.id, r])),
    endings: [...endings].sort((a, b) => a.order - b.order),
    rights,
    // 公開されるのは確認済みの相談先のみ
    contacts: contacts.filter((c) => c.review_status === 'verified'),
    sources,
    reality,
  };
  const contentVersion = `${scenario.id}@${scenario.version}-${createHash('sha256').update(JSON.stringify(body)).digest('hex').slice(0, 10)}`;
  return { contentVersion, ...body };
}
