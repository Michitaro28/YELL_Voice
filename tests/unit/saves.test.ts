import { describe, expect, it } from 'vitest';
import { choose, createGame } from '@/engine/engine';
import { deleteSave, exportJson, listSaves, MAX_IMPORT_BYTES, parseImport, putSave, toSaveRecord } from '@/persistence/saves';
import { content } from './helpers';

function played() {
  let s = createGame(content, { seed: 'save-test', role: 'supporter' });
  for (let i = 0; i < 3 && !s.ended; i++) s = choose(content, s, s.awaiting!.choices.find((c) => c.available)!.id);
  return s;
}

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.m.set(k, v);
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}

describe('セーブ', () => {
  it('書き出し→読み込みで同じ状態に復元される', () => {
    const s = played();
    const r = parseImport(content, exportJson(toSaveRecord(s, 'abc', 'x')));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(JSON.stringify(r.state)).toBe(JSON.stringify(s));
      expect(r.versionMismatch).toBe(false);
    }
  });

  it('壊れたデータ・別形式・巨大ファイルを拒否する', () => {
    expect(parseImport(content, '{not json').ok).toBe(false);
    expect(parseImport(content, JSON.stringify({ hello: 1 })).ok).toBe(false);
    expect(parseImport(content, 'x'.repeat(MAX_IMPORT_BYTES + 1)).ok).toBe(false);
    const rec = toSaveRecord(played(), 'abc', '<script>alert(1)</script>');
    // 余計なキーは拒否（任意データを受け入れない）
    expect(parseImport(content, JSON.stringify({ ...rec, state: {} })).ok).toBe(false);
  });

  it('不正な選択列は再生で検出される', () => {
    const rec = { ...toSaveRecord(played(), 'abc', 'x'), choices: ['nonexistent_choice'] };
    const r = parseImport(content, JSON.stringify(rec));
    expect(r.ok).toBe(false);
  });

  it('版の不一致を知らせ、スキーマ不一致は拒否する', () => {
    const rec = toSaveRecord(played(), 'abc', 'x');
    const r = parseImport(content, JSON.stringify({ ...rec, contentVersion: 'old@0-000' }));
    expect(r.ok && r.versionMismatch).toBe(true);
    expect(parseImport(content, JSON.stringify({ ...rec, schemaVersion: 999 })).ok).toBe(false);
  });

  it('ローカル保存の追加・一覧・削除', () => {
    const st = new MemStorage();
    const s = played();
    putSave(toSaveRecord(s, 'a1', 'one'), st);
    putSave(toSaveRecord(s, 'a2', 'two'), st);
    expect(listSaves(st).map((x) => x.id)).toEqual(['a2', 'a1']);
    deleteSave('a1', st);
    expect(listSaves(st).map((x) => x.id)).toEqual(['a2']);
    st.setItem('yellvoice.saves.v1', 'corrupted');
    expect(listSaves(st)).toEqual([]);
  });
});
