import { expect, test, type Page } from '@playwright/test';

/** 「この夏の前提」などを読んで、はじめる。季節は作品によって違う（夏・学期）。 */
const PREMISE_H = /^この.+の前提$/;
const BEGIN = /^この.+をはじめる$/;
async function beginSummer(page: Page) {
  await expect(page.getByRole('heading', { name: PREMISE_H })).toBeVisible();
  await page.getByRole('button', { name: BEGIN }).click();
}

async function playToEnd(page: Page, role: string) {
  await page.goto('/play/');
  await page.getByLabel(role).check();
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await beginSummer(page);
  for (let i = 0; i < 240; i++) {
    if (await page.getByRole('heading', { name: /^この.+の終わりに$/ }).isVisible()) return;
    const scene = page.locator('section[aria-labelledby="scene-h"]');
    await expect(scene).toBeVisible();
    await scene.getByRole('button').and(page.locator(':enabled')).first().click();
  }
  throw new Error('did not reach the ending');
}

test('トップから相談先へいつでも行ける', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'すべての子どもに、選べる未来を。' })).toBeVisible();
  await page.getByRole('link', { name: '相談先のページ' }).first().click();
  await expect(page.getByText('110番（警察）')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: '第12条' }).filter({ hasText: '意見の尊重' })).toBeVisible();
});

for (const role of ['子ども', '親・養育者', '支援者']) {
  test(`${role}の視点で最後まで遊び、別視点・振り返り・相談先を開ける`, async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      if (!r.url().startsWith('http://localhost:4173')) external.push(r.url());
    });
    await playToEnd(page, role);
    await expect(page.getByText('声のゆくえ', { exact: true })).toBeVisible();
    await expect(page.getByText('希望のゆくえ', { exact: true })).toBeVisible();
    await page.getByRole('tab', { name: '別の視点で見る' }).click();
    await expect(page.getByText('同じ出来事を、別の立場から見た記録です')).toBeVisible();
    await page.getByRole('tab', { name: '振り返り' }).click();
    await expect(page.getByRole('heading', { name: '誰が、何を知っていたか' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '自分が見た場面から、子どもの権利を考える' })).toBeVisible();
    await page.getByRole('tab', { name: 'もしも' }).click();
    await page.getByRole('button', { name: '支援者の視点でやり直す' }).click();
    await beginSummer(page);
    await expect(page.locator('section[aria-labelledby="scene-h"]')).toBeVisible();
    await page.getByRole('link', { name: /相談先/ }).first().click();
    await expect(page.getByText('110番（警察）')).toBeVisible();
    expect(external).toEqual([]); // 外部への通信なし
  });
}

test('選んだあと、相手の返事を読んでから次の場面へ進む', async ({ page }) => {
  await page.goto('/play/');
  await page.getByLabel('子ども').check();
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await beginSummer(page);
  const scene = page.locator('section[aria-labelledby="scene-h"]');
  const first = await page.locator('#scene-h').textContent();
  await scene.getByRole('button').and(page.locator(':enabled')).first().click();
  // まず自分の選択の結果が出て、次の場面はまだ出ない
  await expect(scene.getByText('あなたの選択')).toBeVisible();
  await expect(page.locator('#scene-h')).not.toHaveText(first ?? '');
  const next = page.getByRole('button', { name: /次へ|次の場面へ/ });
  await expect(next).toBeVisible();
  while (await next.isVisible()) await next.click();
  // 結果を読み終えると、選択肢のある場面に戻る
  await expect(scene.getByRole('button').first()).not.toHaveText(/次へ|次の場面へ/);
});

test('キーボードだけで選択できる', async ({ page, isMobile }) => {
  test.skip(isMobile, 'キーボード操作はPCで確認');
  await page.goto('/play/');
  await page.getByRole('button', { name: 'この視点ではじめる' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#premise-h')).toBeFocused();
  await page.getByRole('button', { name: BEGIN }).focus();
  await page.keyboard.press('Enter');
  const heading = page.locator('#scene-h');
  await expect(heading).toBeFocused();
  const first = await heading.textContent();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(heading).not.toHaveText(first ?? '');
});

test('保存して再開できる', async ({ page }) => {
  await page.goto('/play/');
  await page.getByLabel(/このブラウザに自動で保存する/).check();
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await beginSummer(page);
  const scene = page.locator('section[aria-labelledby="scene-h"]');
  await scene.getByRole('button').and(page.locator(':enabled')).first().click();
  // 選んだ結果を読み進めて、次の場面まで行く
  const next = page.getByRole('button', { name: /次へ|次の場面へ/ });
  while (await next.isVisible()) await next.click();
  const title = await page.locator('#scene-h').textContent();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: '中断する' }).click();
  await page.getByRole('button', { name: 'つづきから' }).first().click();
  await expect(page.locator('#scene-h')).toHaveText(title ?? '');
});

test('はじめる前に前提を見せ、選べない出来事は一つのボタンで受けとめる', async ({ page }) => {
  await page.goto('/play/');
  await page.getByRole('textbox').first().fill('forced');
  await page.getByLabel('子ども').check(); // 子どもの視点には、どの作品にも選べない出来事がある
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await expect(page.getByText('あなたが選んだものではありません')).toBeVisible();
  await beginSummer(page);
  const scene = page.locator('section[aria-labelledby="scene-h"]');
  for (let i = 0; i < 240; i++) {
    if (await scene.getByText('選べない出来事').first().isVisible()) break;
    await scene.getByRole('button').and(page.locator(':enabled')).first().click();
  }
  await expect(scene.getByText('この出来事は自分では選べません')).toBeVisible();
  await expect(scene.getByRole('button')).toHaveCount(1);
});

test('作品を選んで、その国の物語としてはじまる', async ({ page }) => {
  await page.goto('/play/');
  await page.getByRole('combobox').selectOption({ label: 'ケニア：水をきれいにする箱' });
  await page.getByLabel('子ども').check();
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await expect(page.getByRole('heading', { name: 'この学期の前提' })).toBeVisible();
  await expect(page.getByText('生まれた国はケニアです。')).toBeAttached();
  await expect(page.getByText('ワンジル（14歳）')).toBeVisible();
});

test('場面を読んでから参加する権利を開いて読める', async ({ page }) => {
  await page.goto('/play/');
  await page.getByRole('combobox').selectOption('jp_summer_art');
  await page.getByRole('textbox').first().fill('rights');
  await page.getByRole('radio', { name: '子ども', exact: true }).check();
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await beginSummer(page);
  const scene = page.locator('section[aria-labelledby="scene-h"]');
  const note = scene.getByText('この場面から子どもの権利を考える', { exact: true });
  for (let i = 0; i < 35 && !(await note.isVisible()); i++) {
    await scene.locator('button:enabled:visible').first().click();
  }
  const article = scene.getByText(/第31条/);
  await expect(article).toBeHidden();
  await note.click();
  await expect(article).toBeVisible();
  await expect(scene.getByRole('link', { name: /条約の全文/ })).toHaveAttribute('href', 'https://www.mofa.go.jp/mofaj/gaiko/jido/zenbun.html');
});

test('表紙でパスの行き先を試してから、物語を始められる', async ({ page }) => {
  await page.goto('/play/');
  await page.getByRole('combobox').selectOption('no_football_club');
  await page.getByRole('button', { name: 'この視点ではじめる' }).click();
  await page.getByText('パスの練習で遊ぶ').click();
  await page.getByRole('button', { name: '右へパス' }).click();
  await expect(page.getByRole('img', { name: 'パスの練習・右へパス' })).toBeVisible();
  await beginSummer(page);
  await expect(page.locator('#scene-h')).toBeVisible();
});

test('エンディングから別の作品に移り、同じ視点で新しい物語を始める', async ({ page }) => {
  await playToEnd(page, '子ども');
  const shelf = page.locator('section').filter({ has: page.getByRole('heading', { name: '次は、どの物語へ？' }) });
  const works = shelf.getByRole('button').filter({ has: page.locator('strong') });
  await expect(works).toHaveCount(6);
  const title = await works.first().locator('strong').innerText();
  await works.first().click();
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(page.getByText('はじまる前に・子どもの視点')).toBeVisible();
  await beginSummer(page);
  await expect(page.locator('#scene-h')).toBeVisible();
});
