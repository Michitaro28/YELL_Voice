/**
 * 履歴から「何が起きたか」を要約する。希望の実現（realized）と
 * 意見の尊重（voice_respected）は独立に判定する（設計書 §7, §20）。
 */
import type { SummaryKey } from '@/schemas/content';
import type { WorldState } from './types';

export type Summary = Record<SummaryKey, boolean>;

export function computeSummary(s: WorldState, aspirationId: string, deciderId: string): Summary {
  const asp = s.aspirations.find((a) => a.id === aspirationId);
  const voices = s.voiceRecords.filter((v) => v.aspiration === aspirationId);
  const decisions = s.decisions.filter((d) => d.aspiration === aspirationId);
  const plan = s.supportPlans.find((p) => p.aspiration === aspirationId);
  const flags = new Set(s.flags);

  const expressed = voices.some((v) => v.method !== 'none' && v.to !== null);
  const received = voices.some((v) => v.received);
  const reachedDecider = s.knowledge.some((k) => k.person === deciderId && k.fact === aspirationId);
  const considered = decisions.some((d) => d.considered);
  const explained = decisions.some((d) => d.feedback === 'explained');
  const rewritten =
    voices.some((v) => v.interpretations.some((i) => i.rewritten)) || decisions.some((d) => d.outcome === 'rewritten');
  const dismissed = decisions.some((d) => d.outcome === 'rejected' && !d.considered);
  const consentBypassed = s.shares.some((sh) => sh.fact === aspirationId && sh.consent !== 'granted');
  const realized = flags.has('participated');
  const resourceShortage = s.resources.some((r) => r.status === 'full') && !realized;
  const changed = asp?.history.some((h) => h.status === 'changed') ?? false;

  // 意見の尊重: 表明され、届き、考慮され、理由の説明か実現でフィードバックされ、
  // 本人を飛ばした情報共有や書き換えがないこと。実現の有無そのものには依存しない。
  const voiceRespected =
    expressed && received && considered && (explained || realized) && !consentBypassed && !rewritten;

  return {
    formed: asp !== undefined && asp.status !== 'forming',
    expressed,
    received,
    reached_decider: reachedDecider,
    considered,
    explained,
    dismissed,
    rewritten,
    promise_dropped: flags.has('promise_dropped'),
    plan_created: plan !== undefined,
    plan_suspended: plan?.status === 'suspended',
    consent_bypassed: consentBypassed,
    resource_shortage: resourceShortage,
    realized,
    alternative_found: flags.has('alternative_activity'),
    aspiration_changed: changed,
    change_not_respected: flags.has('change_not_respected'),
    gap_reported: flags.has('gap_reported'),
    voice_respected: voiceRespected,
  };
}
