/** YAML → 検証 → src/generated/content.json（全作品）。 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { compileContent, ContentError } from '../src/content/compile';
import type { CompiledContent } from '../src/schemas/content';
import { listWorkIds, loadRawContent, ROOT } from './load-content';

const production = process.argv.includes('--production');
const works: Record<string, CompiledContent> = {};
let failed = false;
for (const id of listWorkIds()) {
  try {
    const c = compileContent(loadRawContent(id), { production });
    if (c.scenario.id !== id) throw new ContentError([`scenario.id（${c.scenario.id}）がファイル名（${id}）と違う`]);
    works[id] = c;
    console.log(`content compiled: ${c.contentVersion} (${Object.keys(c.events).length} events)`);
  } catch (e) {
    if (e instanceof ContentError) {
      console.error(`[${id}] ${e.message}`);
      failed = true;
    } else throw e;
  }
}
if (failed) process.exit(1);
const out = path.join(ROOT, 'src/generated/content.json');
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify({ works }));
console.log(`${Object.keys(works).length} works`);
