'use client';
import { create } from 'zustand';
import type { Role } from '@/schemas/content';
import { CONTENT, contentFor, pickWork, setActiveWork } from '@/content';
import { keyedRandom } from '@/engine/rng';
import { ChoiceUnavailableError, choose, createGame } from '@/engine/engine';
import { computeSummary, type Summary } from '@/engine/summary';
import { deciderOf } from '@/engine/conditions';
import { pickThemes } from '@/engine/endings';
import type { WorldState } from '@/engine/types';
import { newSaveId, putSave, toSaveRecord } from '@/persistence/saves';

export type TimelineDigest = { label: string; role: Role; seed: string; summary: Summary; themes: string[] };

type GameStore = {
  state: WorldState | null;
  saveMode: 'none' | 'local';
  saveId: string | null;
  notice: string | null;
  /** ゲームを始められなかったときの通知（設定画面に出す）。 */
  startError: string | null;
  previous: TimelineDigest | null;
  /** 読み終えた記録の最後の番号。これより後の記録は「結果」として一件ずつ見せる。 */
  seenSeq: number;
  /** 直前の選択より前の最後の記録番号（結果の「何件中何件目」用）。 */
  batchFrom: number;
  /** 直前の選択をする前の状態（結果で「変わったこと」を見せるため。表示専用）。 */
  before: WorldState | null;
  /** 「この夏の前提」を読んだか。始めたとき・別視点でやり直したときに出す（再開時は出さない）。 */
  introSeen: boolean;
  /** role・work に 'random' を渡すと、世界のたねから決める。 */
  start: (seed: string, role: Role | 'random', saveMode: 'none' | 'local', work?: string | 'random') => void;
  load: (state: WorldState, saveId: string, notice?: string) => void;
  pick: (choiceId: string) => void;
  /** 同じ初期世界から別のタイムラインを始める（元の履歴は書き換えない）。 */
  whatIf: (role: Role) => void;
  quit: () => void;
  clearNotice: () => void;
  /** 結果を一件読み終えた。 */
  ack: (seq: number) => void;
  /** 前提を読み終えた。 */
  beginSummer: () => void;
};

function digest(s: WorldState, label: string): TimelineDigest {
  return {
    label,
    role: s.role,
    seed: s.seed,
    summary: computeSummary(s, CONTENT.scenario.focus_aspiration, deciderOf(CONTENT)),
    themes: pickThemes(CONTENT, s).map((t) => t.title),
  };
}

const UNAVAILABLE = 'その選択肢は、いまは選べません。';
const INTERNAL = 'ゲームの内部でエラーが起きたため、先へ進めませんでした。お手数ですが、はじめからやり直してください。';
const SAVE_FAILED = 'このブラウザに保存できませんでした（容量不足や、保存が許可されていない端末の可能性があります）。ゲームは続けられますが、保存はされません。';

function report(e: unknown) {
  // 内容の不具合などは利用者の選択のせいにしない。開発者向けにだけ詳細を出す。
  console.error(e);
}

/** 保存を試み、失敗したら通知文を返す。 */
function save(state: WorldState, saveMode: 'none' | 'local', saveId: string | null): string | null {
  if (saveMode !== 'local' || !saveId) return null;
  return putSave(toSaveRecord(state, saveId, autoName(state))) ? null : SAVE_FAILED;
}

export const useGame = create<GameStore>((set, get) => ({
  state: null,
  saveMode: 'none',
  saveId: null,
  notice: null,
  startError: null,
  previous: null,
  seenSeq: 0,
  batchFrom: 0,
  before: null,
  introSeen: true,
  start: (seed, roleChoice, saveMode, workChoice = 'random') => {
    let state: WorldState;
    try {
      const work = workChoice === 'random' ? pickWork(seed) : workChoice;
      const role = roleChoice === 'random' ? pickRole(seed) : roleChoice;
      state = createGame(setActiveWork(work), { seed, role });
    } catch (e) {
      report(e);
      set({ startError: INTERNAL });
      return;
    }
    const saveId = newSaveId();
    set({ state, saveMode, saveId, notice: save(state, saveMode, saveId), previous: null, startError: null, introSeen: false, ...fresh(state) });
  },
  load: (state, saveId, notice) => {
    setActiveWork(state.scenarioId);
    set({ state, saveId, saveMode: 'local', notice: notice ?? null, previous: null, introSeen: true, ...fresh(state) });
  },
  pick: (choiceId) => {
    const { state, saveMode, saveId } = get();
    if (!state) return;
    let next: WorldState;
    try {
      next = choose(CONTENT, state, choiceId);
    } catch (e) {
      if (e instanceof ChoiceUnavailableError) set({ notice: UNAVAILABLE });
      else {
        report(e);
        set({ notice: INTERNAL });
      }
      return;
    }
    set({ state: next, notice: save(next, saveMode, saveId), before: state, batchFrom: state.seqCounter, seenSeq: Math.max(get().seenSeq, state.seqCounter) });
  },
  whatIf: (role) => {
    const { state, saveMode } = get();
    if (!state) return;
    const prev = digest(state, `前回（${roleName(state.role)}の視点）`);
    let next: WorldState;
    try {
      next = createGame(contentFor(state.scenarioId) ?? CONTENT, { seed: state.seed, role });
    } catch (e) {
      report(e);
      set({ notice: INTERNAL });
      return;
    }
    const saveId = newSaveId();
    set({ state: next, previous: prev, saveId, notice: save(next, saveMode, saveId), introSeen: false, ...fresh(next) });
  },
  quit: () => set({ state: null, saveId: null, notice: null, previous: null, startError: null }),
  clearNotice: () => set({ notice: null }),
  ack: (seq) => set({ seenSeq: Math.max(get().seenSeq, seq) }),
  beginSummer: () => set({ introSeen: true }),
}));

/** 始めた・読み込んだ直後は、それまでの記録を読み終えたものとして扱う。 */
function fresh(s: WorldState) {
  return { seenSeq: s.seqCounter, batchFrom: s.seqCounter, before: null };
}

/** まだ読んでいない「結果」の記録があるか（エンディングの文章は除く。エンディング画面で出す）。 */
export function hasUnseen(s: WorldState, seenSeq: number): boolean {
  return s.history.some((h) => h.seq > seenSeq && h.texts[s.role] && h.event !== 'ending');
}

export function currentDigest(s: WorldState): TimelineDigest {
  return digest(s, `今回（${roleName(s.role)}の視点）`);
}

const ROLES: Role[] = ['child', 'caregiver', 'supporter'];
/** 「おまかせ」の視点: たねから均等に決める。 */
export function pickRole(seed: string): Role {
  return ROLES[Math.min(2, Math.floor(keyedRandom(seed, 'role') * 3))]!;
}

function roleName(r: Role) {
  return { child: '子ども', caregiver: '親・養育者', supporter: '支援者' }[r];
}

function autoName(s: WorldState) {
  return `${contentFor(s.scenarioId)?.scenario.title ?? ''}・${roleName(s.role)}・${s.seed}・${s.choiceLog.length}手`;
}
