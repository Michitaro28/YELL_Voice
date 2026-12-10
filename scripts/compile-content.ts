/** YAML → 検証 → src/generated/content.json */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { compileContent, ContentError } from '../src/content/compile';
import { loadRawContent, ROOT } from './load-content';

try {
  const compiled = compileContent(loadRawContent(), { production: process.argv.includes('--production') });
  const out = path.join(ROOT, 'src/generated/content.json');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(compiled));
  console.log(`content compiled: ${compiled.contentVersion} (${Object.keys(compiled.events).length} events)`);
} catch (e) {
  if (e instanceof ContentError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
