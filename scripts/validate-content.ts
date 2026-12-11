/** 書き出さずに検証だけ行う（CI・執筆時用）。全作品を検証する。 */
import { compileContent, ContentError } from '../src/content/compile';
import { listWorkIds, loadRawContent } from './load-content';

let failed = false;
for (const work of listWorkIds()) {
  try {
    const c = compileContent(loadRawContent(work), { production: process.argv.includes('--production') });
    if (c.scenario.id !== work) throw new ContentError([`content/scenarios/${work}.yaml: scenario.id（${c.scenario.id}）がファイル名と違う`]);
    console.log(`OK ${c.contentVersion}`);
  } catch (e) {
    if (!(e instanceof ContentError)) throw e;
    console.error(`NG ${work}\n${e.message}`);
    failed = true;
  }
}
if (failed) process.exit(1);
