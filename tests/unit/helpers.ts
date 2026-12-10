import { compileContent } from '@/content/compile';
import { choose, createGame, type EngineOptions } from '@/engine/engine';
import type { WorldState } from '@/engine/types';
import type { CompiledContent, Role } from '@/schemas/content';
import { loadRawContent } from '../../scripts/load-content';

export const content: CompiledContent = compileContent(loadRawContent());

export type Script = Record<string, string>;

/** 台本どおりに進める。台本にないイベントは「選べる最初の選択肢」。NPC も同じ台本に従う。 */
export function run(role: Role, script: Script, opts: { seed?: string; chance?: Record<string, boolean>; c?: CompiledContent } = {}): WorldState {
  const c = opts.c ?? content;
  const engineOpts: EngineOptions = {
    chance: (key) => opts.chance?.[key],
    npc: (ev, _actor, avail) => script[ev] ?? avail[0],
  };
  let s = createGame(c, { seed: opts.seed ?? 'test-seed', role }, engineOpts);
  let guard = 0;
  while (!s.ended) {
    if (guard++ > 200) throw new Error('too many player choices');
    const aw = s.awaiting!;
    const id = script[aw.event] ?? aw.choices.find((x) => x.available)!.id;
    s = choose(c, s, id, engineOpts);
  }
  return s;
}

/** 条件に合う世界生成になる seed を探す。 */
export function findSeed(pred: (s: WorldState) => boolean, role: Role = 'child'): string {
  for (let i = 0; i < 500; i++) {
    const seed = `find-${i}`;
    const s = createGame(content, { seed, role }, { npc: (_e, _a, av) => av[0] });
    if (pred(s)) return seed;
  }
  throw new Error('seed not found');
}

export function themes(s: WorldState) {
  return import('@/engine/endings').then((m) => m.pickThemes(content, s).map((t) => t.id));
}
