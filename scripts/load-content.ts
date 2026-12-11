import { readFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import type { RawContent } from '../src/content/compile';

export const ROOT = path.resolve(import.meta.dirname, '..');

function y(rel: string): unknown {
  return parse(readFileSync(path.join(ROOT, rel), 'utf8'), { merge: true, maxAliasCount: 1000 });
}

export function loadRawContent(): RawContent {
  return {
    scenario: y('content/scenarios/jp_summer_art.yaml'),
    endings: y('content/endings/themes.yaml'),
    rights: y('content/rights/crc.yaml'),
    contacts: y('content/help/contacts.yaml'),
    resources: y('content/resources/jp_fictional_town.yaml'),
    sources: y('datasets/sources/sources.yaml'),
    reality: y('content/reality/reality.yaml'),
  };
}
