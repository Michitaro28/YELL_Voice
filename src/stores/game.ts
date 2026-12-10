'use client';
import { create } from 'zustand';
import type { Role } from '@/schemas/content';
import { CONTENT } from '@/content';
import { choose, createGame, EngineError } from '@/engine/engine';
import { computeSummary, type Summary } from '@/engine/summary';
import { deciderOf } from '@/engine/conditions';
import { pickThemes } from '@/engine/endings';
import type { WorldState } from '@/engine/types';
import { putSave, toSaveRecord } from '@/persistence/saves';

export type TimelineDigest = { label: string; role: Role; seed: string; summary: Summary; themes: string[] };

type GameStore = {
  state: WorldState | null;
  saveMode: 'none' | 'local';
  saveId: string | null;
  notice: string | null;
  previous: TimelineDigest | null;
  start: (seed: string, role: Role, saveMode: 'none' | 'local') => void;
  load: (state: WorldState, saveId: string, notice?: string) => void;
  pick: (choiceId: string) => void;
  /** 同じ初期世界から別のタイムラインを始める（元の履歴は書き換えない）。 */
  whatIf: (role: Role) => void;
  quit: () => void;
  clearNotice: () => void;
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

function newSaveId() {
  return `save-${Date.now().toString(36)}`;
}

export const useGame = create<GameStore>((set, get) => ({
  state: null,
  saveMode: 'none',
  saveId: null,
  notice: null,
  previous: null,
  start: (seed, role, saveMode) => {
    const state = createGame(CONTENT, { seed, role });
    const saveId = newSaveId();
    set({ state, saveMode, saveId, notice: null, previous: null });
    if (saveMode === 'local') putSave(toSaveRecord(state, saveId, autoName(state)));
  },
  load: (state, saveId, notice) => set({ state, saveId, saveMode: 'local', notice: notice ?? null, previous: null }),
  pick: (choiceId) => {
    const { state, saveMode, saveId } = get();
    if (!state) return;
    try {
      const next = choose(CONTENT, state, choiceId);
      set({ state: next });
      if (saveMode === 'local' && saveId) putSave(toSaveRecord(next, saveId, autoName(next)));
    } catch (e) {
      if (e instanceof EngineError) set({ notice: 'その選択肢は、いまは選べません。' });
      else throw e;
    }
  },
  whatIf: (role) => {
    const { state, saveMode } = get();
    if (!state) return;
    const prev = digest(state, `前回（${roleName(state.role)}の視点）`);
    const next = createGame(CONTENT, { seed: state.seed, role });
    const saveId = newSaveId();
    set({ state: next, previous: prev, saveId, notice: null });
    if (saveMode === 'local') putSave(toSaveRecord(next, saveId, autoName(next)));
  },
  quit: () => set({ state: null, saveId: null, notice: null, previous: null }),
  clearNotice: () => set({ notice: null }),
}));

export function currentDigest(s: WorldState): TimelineDigest {
  return digest(s, `今回（${roleName(s.role)}の視点）`);
}

function roleName(r: Role) {
  return { child: '子ども', caregiver: '親・養育者', supporter: '支援者' }[r];
}

function autoName(s: WorldState) {
  return `${roleName(s.role)}・${s.seed}・${s.choiceLog.length}手`;
}
