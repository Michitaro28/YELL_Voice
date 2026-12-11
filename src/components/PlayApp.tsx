'use client';
import { hasUnseen, useGame } from '@/stores/game';
import { Ending } from './Ending';
import { PlayScreen } from './PlayScreen';
import { PremiseIntro } from './PremiseIntro';
import { Setup } from './Setup';

export function PlayApp() {
  const state = useGame((s) => s.state);
  const seenSeq = useGame((s) => s.seenSeq);
  const introSeen = useGame((s) => s.introSeen);
  const beginSummer = useGame((s) => s.beginSummer);
  if (!state) return <Setup />;
  // はじめる前に、この夏の前提（自分では選んでいない条件）を見せる
  if (!introSeen) return <PremiseIntro state={state} onStart={beginSummer} />;
  // 最後の選択の結果を読み終えてから、エンディングへ
  if (state.ended && !hasUnseen(state, seenSeq)) return <Ending />;
  return <PlayScreen />;
}
