/** 書き出さずに検証だけ行う（CI・執筆時用）。 */
import { compileContent, ContentError } from '../src/content/compile';
import { loadRawContent } from './load-content';

try {
  const c = compileContent(loadRawContent(), { production: process.argv.includes('--production') });
  console.log(`OK ${c.contentVersion}`);
} catch (e) {
  if (e instanceof ContentError) {
    console.error(e.message);
    process.exit(1);
  }
  throw e;
}
