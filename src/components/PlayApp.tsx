'use client';
import { hasUnseen, useGame } from '@/stores/game';
import { Ending } from './Ending';
import { PlayScreen } from './PlayScreen';
import { Setup } from './Setup';

export function PlayApp() {
  const state = useGame((s) => s.state);
  const seenSeq = useGame((s) => s.seenSeq);
  if (!state) return <Setup />;
  // 最後の選択の結果を読み終えてから、エンディングへ
  if (state.ended && !hasUnseen(state, seenSeq)) return <Ending />;
  return <PlayScreen />;
}
