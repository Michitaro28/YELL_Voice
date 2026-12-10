'use client';
import { useGame } from '@/stores/game';
import { Ending } from './Ending';
import { PlayScreen } from './PlayScreen';
import { Setup } from './Setup';

export function PlayApp() {
  const state = useGame((s) => s.state);
  if (!state) return <Setup />;
  if (state.ended) return <Ending />;
  return <PlayScreen />;
}
