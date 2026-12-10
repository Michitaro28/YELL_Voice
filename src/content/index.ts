import type { CompiledContent } from '@/schemas/content';
import compiled from '@/generated/content.json';

/** ビルド時に検証済みのコンテンツ（実行時に外部から取得しない）。 */
export const CONTENT = compiled as unknown as CompiledContent;
