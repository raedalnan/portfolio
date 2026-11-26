import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge'});
try {
  const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(process.env.PORTFOLIO_URL??'http://localhost:3117');
  await page.getByRole('heading',{name:'Raed Alnen.'}).waitFor();
  await page.locator('canvas').waitFor();
  await page.getByRole('button',{name:'Perf',exact:true}).click();
  await page.waitForFunction(()=>Number(document.querySelector('output')?.textContent.match(/(\d+) calls/)?.[1])>20);
  for(const title of ['Projects','Skills','Gateway']){
    const link=page.getByRole('navigation').getByRole('link',{name:title});
    await link.focus();await page.keyboard.press('Enter');
    await page.waitForFunction(t=>document.querySelector('nav [aria-current]')?.textContent===t,title);
  }
  await page.getByRole('button',{name:'Perf',exact:true}).click();
  await page.screenshot({path:'street-web-preview.png'});
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('link',{name:'Explore projects'}).click();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  assert.deepEqual(errors,[]);
  console.log('Verified scene, keyboard chapter navigation, reduced motion and mobile layout.');
}finally{await browser.close()}
