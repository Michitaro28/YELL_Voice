import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { RawContent } from '../src/content/compile';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const DEFAULT_WORK = 'jp_summer_art';

function y(rel: string): unknown {
  return parse(readFileSync(path.join(ROOT, rel), 'utf8'), { merge: true, maxAliasCount: 1000 });
}

/** 作品（content/scenarios/*.yaml）の一覧。ファイル名が作品ID。 */
export function listWorkIds(): string[] {
  return readdirSync(path.join(ROOT, 'content/scenarios'))
    .filter((f) => f.endsWith('.yaml'))
    .map((f) => f.replace(/\.yaml$/, ''))
    .sort();
}

/**
 * 一つの作品の材料。エンディングは作品ごとのファイルがあればそれを、なければ共通（generic）を使う。
 * 権利・相談先・出典・現実のカードは全作品で共通。
 */
export function loadRawContent(work: string = DEFAULT_WORK): RawContent {
  const endings = existsSync(path.join(ROOT, `content/endings/${work}.yaml`)) ? `content/endings/${work}.yaml` : 'content/endings/generic.yaml';
  return {
    scenario: y(`content/scenarios/${work}.yaml`),
    endings: y(endings),
    rights: y('content/rights/crc.yaml'),
    contacts: y('content/help/contacts.yaml'),
    resources: y(`content/resources/${work}.yaml`),
    sources: y('datasets/sources/sources.yaml'),
    reality: y('content/reality/reality.yaml'),
  };
}
