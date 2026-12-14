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
  await page.locator('#reduce').click();
  assert(await page.locator('#miniDownload').isVisible());
  assert(!(await page.locator('#mini').innerText()).includes('PRIVATE_TEST_STRING'));
  await page.locator('#repair').click();
  for(const [id,file] of [['portablePy','replyspecimen.py'],['portableJs','reader.mjs']]){
    const ready=page.waitForEvent('download');
    await page.locator('#'+id).click();
    assert.equal(await readFile(await (await ready).path(),'utf8'),await readFile(file,'utf8'));
  }
  await page.locator('#tryStream').click();
  assert.match(await page.locator('#eventLabel').innerText(),/1 \/ 7/);
  await page.locator('#forward').click();
  assert.match(await page.locator('#eventLabel').innerText(),/Reasoning/);
  await page.locator('#forward').click();
  assert.match(await page.locator('#location').innerText(),/delta.content/);
  await page.locator('#back').click();
  assert.equal(await page.locator('#location').innerText(),'No text yet');
  await page.locator('#play').click();
  await page.getByText('7 / 7 · Done',{exact:true}).waitFor({timeout:10000});
  assert.equal(await page.locator('#outcome').innerText(),'Answer found');
  await input.fill(JSON.stringify({choices:[{message:{content:'PRIVATE_TEST_STRING'}}]}));
  await page.locator('#run').click();
  await page.locator('#exampleRule').click();
  assert.equal(await page.locator('#score').innerText(),'3 of 13 pass');
  await page.locator('#mode').selectOption('portable');
  assert.equal(await page.locator('#score').innerText(),'9 of 13 pass');
  await page.locator('#mode').selectOption('strict');
  await page.locator('#lock').click();
  const savedRule = page.waitForEvent('download');
  await page.locator('#rules').click();
  const ruleText = await readFile(await (await savedRule).path(),'utf8');
  assert(!ruleText.includes('PRIVATE_TEST_STRING'));
  assert.equal(JSON.parse(ruleText).path,'choices[0].message.content');
  await page.getByRole('button',{name:'Chat · expensive'}).click();
  assert.match(await page.locator('#liveCheck').innerText(), /1100 tokens/);
  await page.getByText('Estimate output cost',{exact:true}).click();
  await page.locator('#rate').fill('2');
  assert((await page.locator('#estimate').innerText()).includes('$2.40'));
  await page.setViewportSize({width:375,height:820});
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await input.fill('{');
  await page.locator('#run').click();
  assert(await page.locator('#exports').isHidden());
  await page.locator('#clear').click();
  assert.equal(await input.inputValue(),'');
  assert(await page.locator('#comparison').isHidden());
  assert(await page.locator('#report').isHidden());
  assert.equal(await page.locator('#rate').inputValue(),'');
  assert.deepEqual(errors,[]);
  console.log('Chrome checks passed at mobile and desktop widths');
} finally {
  await browser.close();
}
