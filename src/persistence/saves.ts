/**
 * セーブ（設計書 §17）。保存するのは「seed・視点・選択列・版」だけで、状態は再生して復元する。
 * これにより読み込み時に任意の状態を受け入れず、エンジンを通して検証できる。
 * 個人情報やゲーム外の識別子は保存しない。
 */
import { z } from 'zod';
import { RoleSchema, type CompiledContent } from '@/schemas/content';
import { EngineError, replay } from '@/engine/engine';
import { SCHEMA_VERSION, type WorldState } from '@/engine/types';

export const MAX_IMPORT_BYTES = 64 * 1024;
const STORAGE_KEY = 'yellvoice.saves.v1';

export const SaveRecordSchema = z
  .object({
    format: z.literal('yell-voice-save'),
    id: z.string().regex(/^[a-z0-9-]{1,40}$/),
    name: z.string().max(60),
    updatedAt: z.string().max(40),
    schemaVersion: z.number().int(),
    contentVersion: z.string().max(80),
    /** 作品ID。以前のセーブにはないので、ないときは最初の作品（夏の美術講座）として読む。 */
    scenarioId: z.string().regex(/^[a-z][a-z0-9_]{0,39}$/).optional(),
    seed: z.string().regex(/^[a-zA-Z0-9_-]{1,32}$/),
    role: RoleSchema,
    choices: z.array(z.string().regex(/^[a-z][a-z0-9_]*$/)).max(500),
  })
  .strict();
export type SaveRecord = z.infer<typeof SaveRecordSchema>;

export function toSaveRecord(state: WorldState, id: string, name: string, now: Date = new Date()): SaveRecord {
  return {
    format: 'yell-voice-save',
    id,
    name,
    updatedAt: now.toISOString(),
    schemaVersion: state.schemaVersion,
    contentVersion: state.contentVersion,
    scenarioId: state.scenarioId,
    seed: state.seed,
    role: state.role,
    choices: [...state.choiceLog],
  };
}

export type LoadResult =
  | { ok: true; state: WorldState; versionMismatch: boolean; record: SaveRecord }
  | { ok: false; error: string };

/** 作品の引き方: 作品そのもの（その作品のセーブだけ読める）か、作品IDから引く関数。 */
export type WorkLookup = CompiledContent | ((id: string) => CompiledContent | undefined);
const LEGACY_WORK = 'jp_summer_art';

function resolveWork(lookup: WorkLookup, record: SaveRecord): CompiledContent | undefined {
  const id = record.scenarioId ?? LEGACY_WORK;
  if (typeof lookup === 'function') return lookup(id);
  return lookup.scenario.id === id ? lookup : undefined;
}

/** セーブから状態を復元する。版が違う場合は再生を試み、結果に注意書きを付ける。 */
export function restore(lookup: WorkLookup, record: SaveRecord): LoadResult {
  const content = resolveWork(lookup, record);
  if (!content) return { ok: false, error: 'このセーブの作品は、この版のゲームにはありません。' };
  if (record.schemaVersion !== SCHEMA_VERSION) {
    return { ok: false, error: `このセーブは別の形式（schema v${record.schemaVersion}）で作られたため、読み込めません。` };
  }
  try {
    const state = replay(content, { seed: record.seed, role: record.role, choices: record.choices });
    return { ok: true, state, versionMismatch: record.contentVersion !== content.contentVersion, record };
  } catch (e) {
    if (e instanceof EngineError) {
      return {
        ok: false,
        error:
          record.contentVersion !== content.contentVersion
            ? 'このセーブは別の版のゲームで作られたため、同じ流れを再現できませんでした。'
            : 'セーブの内容が正しくないため、読み込めませんでした。',
      };
    }
    throw e;
  }
}

/** JSON 文字列の読み込み。サイズ・型・再生の順に検証し、HTML やコードは一切実行しない。 */
export function parseImport(content: WorkLookup, text: string): LoadResult {
  if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) return { ok: false, error: 'ファイルが大きすぎます。' };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'JSON として読み込めませんでした。ファイルが壊れている可能性があります。' };
  }
  const r = SaveRecordSchema.safeParse(json);
  if (!r.success) return { ok: false, error: 'YELL Voice のセーブファイルではないか、内容が壊れています。' };
  return restore(content, r.data);
}

export function exportJson(record: SaveRecord): string {
  return JSON.stringify(record, null, 2);
}

// ---- ブラウザのローカル保存（localStorage）。共有端末では他の人に見える可能性がある。 ----

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function listSaves(st: StorageLike | null = storage()): SaveRecord[] {
  if (!st) return [];
  try {
    const raw = JSON.parse(st.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((x) => {
      const r = SaveRecordSchema.safeParse(x);
      return r.success ? [r.data] : [];
    });
  } catch {
    return [];
  }
}

/** 保存する。容量不足や保存禁止の端末では false を返す（例外は外に出さない）。 */
export function putSave(record: SaveRecord, st: StorageLike | null = storage()): boolean {
  if (!st) return false;
  const all = listSaves(st).filter((x) => x.id !== record.id);
  all.unshift(record);
  return safely(() => st.setItem(STORAGE_KEY, JSON.stringify(all.slice(0, 20))));
}

export function deleteSave(id: string, st: StorageLike | null = storage()): boolean {
  if (!st) return false;
  return safely(() => st.setItem(STORAGE_KEY, JSON.stringify(listSaves(st).filter((x) => x.id !== id))));
}

export function deleteAllSaves(st: StorageLike | null = storage()): boolean {
  if (!st) return false;
  return safely(() => st.removeItem(STORAGE_KEY));
}

function safely(fn: () => void): boolean {
  try {
    fn();
    return true;
  } catch {
    return false;
  }
}

/** 新しいセーブID。書き出し・読み込みのたびに別の ID にして、既存のセーブを上書きしない。 */
export function newSaveId(now: number = Date.now(), rand: () => number = Math.random): string {
  return `save-${now.toString(36)}-${Math.floor(rand() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

/** 読み込んだセーブを、手元のセーブを上書きしないよう新しい ID で保存する。 */
export function importAsNew(record: SaveRecord, st: StorageLike | null = storage(), id: string = newSaveId()): SaveRecord | null {
  const copy = { ...record, id };
  return putSave(copy, st) ? copy : null;
}
