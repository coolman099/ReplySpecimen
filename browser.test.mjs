import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) errors.push('Unexpected network request');
  });
  await page.goto(new URL('index.html', import.meta.url).href);
  for (const width of [375, 1280]) {
    await page.setViewportSize({width, height:820});
    for (const [label, title] of Object.entries({
      'Token limit':'Output limit reached',
      'Tool call':'Tool step requested',
      'Reasoning only':'Reasoning without an answer',
      'Moved answer':'Answer found',
      'Refusal':'Refusal returned',
      'Cut stream':'Incomplete stream',
      'Claude':'Answer found',
      'Gemini':'Answer found',
      'DeepSeek':'Answer found',
      'SenseNova':'Answer found'
    })) {
      await page.getByRole('button',{name:label, exact:true}).click();
      assert.equal(await page.locator('#title').textContent(), title);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label);
    }
  }
  await page.locator('#pin').click();
  await page.getByRole('button',{name:'Gemini',exact:true}).click();
  assert.match(await page.locator('#rows').innerText(), /-9.62 pp/);
  await page.locator('#theme').click();
  assert.equal(await page.locator('#theme').innerText(),'Dark mode');
  const input = page.locator('#raw');
  await input.fill(JSON.stringify({choices:[{message:{content:'PRIVATE_TEST_STRING'}}]}));
  assert(await page.locator('#exports').isHidden());
  await page.locator('#run').click();
  for (const id of ['save','test','python','javascript']) {
    const event = page.waitForEvent('download');
    await page.locator('#'+id).click();
    const path = await (await event).path();
    const value = await readFile(path,'utf8');
    assert(!value.includes('PRIVATE_TEST_STRING'));
    if (id === 'save') assert.equal(JSON.parse(value).choices[0].message.content,'Example answer');
    else if (id === 'test') {
      const result = spawnSync('python',[path],{encoding:'utf8'});
      assert.equal(result.status,0,result.stderr);
    }
  }
  await input.fill('{');
  await page.locator('#run').click();
  assert(await page.locator('#exports').isHidden());
  await page.locator('#clear').click();
  assert.equal(await input.inputValue(),'');
  assert(await page.locator('#comparison').isHidden());
  assert.deepEqual(errors,[]);
  console.log('Chrome checks passed at mobile and desktop widths');
} finally {
  await browser.close();
}
