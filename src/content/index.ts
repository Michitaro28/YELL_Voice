import type { CompiledContent } from '@/schemas/content';
import { keyedRandom, weightedPick } from '@/engine/rng';
import compiled from '@/generated/content.json';

/** ビルド時に検証済みの全作品（実行時に外部から取得しない）。 */
export const LIBRARY = (compiled as unknown as { works: Record<string, CompiledContent> }).works;
export const DEFAULT_WORK = 'jp_summer_art';
/** 作品の一覧（国名の順）。 */
export const WORKS: CompiledContent[] = Object.values(LIBRARY).sort((a, b) =>
  a.scenario.work.country_name.localeCompare(b.scenario.work.country_name, 'ja'),
);

/**
 * いま遊んでいる作品。画面はこれを読む。ゲームを始める・読み込むときに setActiveWork で切り替える。
 * （ES モジュールの live binding なので、import した側にも切り替えが反映される）
 */
export let CONTENT: CompiledContent = LIBRARY[DEFAULT_WORK] ?? WORKS[0]!;

export function contentFor(id: string): CompiledContent | undefined {
  return LIBRARY[id];
}

export function setActiveWork(id: string): CompiledContent {
  const c = LIBRARY[id];
  if (!c) throw new Error(`unknown work ${id}`);
  CONTENT = c;
  return c;
}

/** 世界のたねから作品（国・物語）を抽選する。重みは作品ごとの work.weight（ゲーム上の仮定）。 */
export function pickWork(seed: string): string {
  return weightedPick(
    // 順序が環境で変わらないよう、作品ID の順で並べてから抽選する
    Object.keys(LIBRARY)
      .sort()
      .map((id) => ({ item: id, weight: LIBRARY[id]!.scenario.work.weight })),
    keyedRandom(seed, 'work'),
  );
}
