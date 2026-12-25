import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const baseURL = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:3117';
const browser = await chromium.launch({
  channel: 'msedge',
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});

async function checkLayout(page, width) {
  await page.setViewportSize({ width, height: 850 });
  await page.goto('/');
  await page.getByRole('heading', { name: 'Selected Work' }).waitFor();
  const heroContact = page.locator('.editorial-hero').getByRole('link', { name: 'Contact', exact: true });
  assert.equal((await heroContact.textContent()).trim(), 'Contact');
  assert.equal(await heroContact.locator('svg.arrow-icon[aria-hidden="true"]').count(), 1);
  assert.deepEqual(await page.locator('.editorial-projects h3').allTextContents(),
    ['QR Paper', 'Passport & Visa Photo Maker', 'Home Designer', 'Little City', 'Level UAE']);
  assert.equal(await page.locator('.editorial-featured h3').textContent(), 'QR Paper');
  assert.equal(await page.getByRole('link', { name: /Source code.*QR Paper/ }).getAttribute('href'),
    'https://github.com/RaedAlan/qr.raedgenerator');
  assert.equal(await page.locator('article').filter({ hasText: 'Passport & Visa' }).getByRole('link').count(), 2);
  for (const [title, subdomain] of [['QR Paper', 'smart-qr'], ['Passport & Visa Photo Maker', 'passport-photo'],
    ['Home Designer', 'home-designer'], ['Little City', 'little-city'], ['Level UAE', 'level-uae']]) {
    const action = title === 'Level UAE' ? 'View Prototype' : 'View Project';
    assert.equal(await page.getByRole('link', { name: new RegExp(action + '.*' + title) }).evaluate(link => link.href),
      'https://' + subdomain + '.raed-alnen.com/');
  }
  assert.deepEqual(await page.locator('nav a').allTextContents(), ['Work', 'About', 'Contact']);
  assert.deepEqual(await page.locator('main > .editorial-section').evaluateAll(sections =>
    sections.map(s => [s.id, s.querySelector('.eyebrow').textContent])),
    [['work', '01'], ['skills', '02'], ['about', '03'], ['contact', '04']]);
  assert.equal(await page.locator('#skills dl dt').count(), 6);
  assert(await page.locator('#skills dl > div').evaluateAll((rows, columns) =>
    rows.every(row => getComputedStyle(row).gridTemplateColumns.split(' ').length === columns), width <= 600 ? 1 : 2));
  assert.equal(await page.getByRole('link', { name: /WhatsApp/ }).getAttribute('href'), 'https://wa.me/971562775661');
  assert(await page.getByRole('link', { name: 'Raed Alnen, return home' }).locator('img')
    .evaluate(image => image.complete && image.naturalWidth > 0));
  assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
  assert.equal(await page.locator('.editorial-hero').evaluate(element =>
    getComputedStyle(element).gridTemplateColumns.split(' ').length), width <= 800 ? 1 : 2);
  for (const still of await page.locator('main img').all()) {
    assert(await still.evaluate(image => image.complete && image.naturalWidth > 0));
  }
  for (const [name, alt] of [
    ['qr-paper', '3D illustration of a QR code built from small blocks beside a phone'],
    ['passport-photo', '3D illustration of a portrait inside passport photo guides'],
    ['home-designer', '3D illustration of a furnished living room'],
    ['little-city', '3D illustration of a small city with a scooter rider'],
  ]) {
    assert.equal(await page.getByAltText(alt, { exact: true }).getAttribute('src'), '/previews/thumb-' + name + '.webp');
  }
  const details = [
    ['qr-paper', 'QR Paper', 'qr-paper'],
    ['passport-photo', 'Passport & Visa Photo Maker', 'passport-photo'],
    ['home-design', 'Home Designer', 'home-designer'],
    ['little-city', 'Little City', 'little-city'],
  ];
  for (const [slug, title] of details) {
    assert.equal(await page.getByRole('link', { name: new RegExp('Project details.*' + title) }).getAttribute('href'), '/projects/' + slug);
  }
  await page.getByRole('link', { name: /Project details.*QR Paper/ }).click();
  for (const [index, [slug, title, image]] of details.entries()) {
    await page.getByRole('heading', { name: title, level: 1 }).waitFor();
    assert.equal(new URL(page.url()).pathname, '/projects/' + slug);
    assert.equal(await page.locator('.detail-section').count(), 3);
    assert.equal(await page.locator('.detail-section li').count(), 3);
    assert.equal(await page.getByRole('link', { name: 'Source Code' }).count(), slug === 'passport-photo' ? 0 : 1);
    const media = page.locator('.editorial-project-media');
    assert.equal(await media.locator('img').getAttribute('src'), '/previews/thumb-' + image + '.webp');
    assert(await media.locator('img').evaluate(img => img.complete && img.naturalWidth > 0));
    assert(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
    const ratio = await media.evaluate(element => element.clientWidth / element.clientHeight);
    assert(Math.abs(ratio - (width <= 800 ? 1.15 : 2.05)) < 0.025);
    if (index < details.length - 1) await page.locator('.detail-next').click();
  }
}

try {
  const noScript = await browser.newPage({ baseURL, javaScriptEnabled: false });
  for (const width of [375, 768, 1024, 1440]) await checkLayout(noScript, width);
  await noScript.getByRole('navigation').getByRole('link', { name: 'Contact' }).click();
  await noScript.getByRole('link', { name: /alnanraed@gmail.com/ }).waitFor();
  assert.equal(await noScript.locator('canvas').count(), 0);
  await noScript.close();

  const page = await browser.newPage({ baseURL, viewport: { width: 1280, height: 850 } });
  const errors = [];
  const modelRequests = [];
  await page.addInitScript(() => {
    const draw = WebGL2RenderingContext.prototype.drawArraysInstanced;
    WebGL2RenderingContext.prototype.drawArraysInstanced = function (...args) {
      if (this.canvas.closest('.editorial-hero-viewport')) {
        const canvas = this.canvas;
        canvas.dataset.drawCount = Number(canvas.dataset.drawCount ?? 0) + 1;
      }
      return draw.apply(this, args);
    };
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().endsWith('.glb')) modelRequests.push(request.url()); });
  await page.goto('/');
  const hero = page.locator('.editorial-hero-viewport[data-live="true"] canvas');
  await hero.waitFor();
  const initial = await hero.screenshot();
  await page.getByRole('button', { name: /Change formation.*1/ }).click();
  await page.getByRole('button', { name: /Change formation.*2/ }).waitFor();
  assert(!(await hero.screenshot()).equals(initial));
  assert.deepEqual(modelRequests, []);

  async function preview(title) {
    await page.getByRole('button', { name: 'Try 3D preview of ' + title }).click();
    const canvas = page.locator('.scene-canvas[data-ready="true"] canvas');
    await canvas.waitFor();
    const before = await canvas.screenshot();
    await page.getByRole('button', { name: 'Orbit right' }).click();
    assert(!(await canvas.screenshot()).equals(before));
    assert.equal(await canvas.count(), 1);
  }

  async function checkHeroPaused(inView) {
    await page.waitForFunction(visible => {
      const canvas = document.querySelector('.editorial-hero-viewport canvas');
      const { bottom, top } = canvas.getBoundingClientRect();
      return (bottom > 0 && top < innerHeight) === visible;
    }, inView);
    await page.waitForFunction(async () => {
      const canvas = document.querySelector('.editorial-hero-viewport canvas');
      const count = canvas.dataset.drawCount;
      for (let index = 0; index < 5; index++) await new Promise(requestAnimationFrame);
      return count === canvas.dataset.drawCount;
    });
  }

  await page.locator('#work').scrollIntoViewIfNeeded();
  await checkHeroPaused(false);
  await preview('Home Designer');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await checkHeroPaused(true);
  await preview('Little City');
  assert(modelRequests.some(url => url.endsWith('/little-city.glb')));
  assert(modelRequests.some(url => url.endsWith('/atelier-standard-sofa.glb')));
  await page.getByRole('button', { name: 'Close 3D preview of Little City' }).click();
  assert.equal(await page.locator('.scene-canvas').count(), 0);
  await page.getByRole('link', { name: /Project details.*Home Designer/ }).click();
  await preview('Home Designer');
  assert.deepEqual(errors, []);
  await page.close();

  const reduced = await browser.newPage({ baseURL, reducedMotion: 'reduce' });
  await reduced.goto('/');
  await reduced.getByRole('button', { name: /Try 3D preview of Home Designer/ }).waitFor();
  assert.equal(await reduced.locator('.editorial-hero-viewport canvas').count(), 0);
  await reduced.close();

  const mobile = await browser.newPage({
    baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  });
  await mobile.goto('/');
  await mobile.getByRole('button', { name: 'Try 3D preview of Home Designer' }).tap();
  const roomCanvas = mobile.locator('.scene-canvas[data-ready="true"] canvas');
  await roomCanvas.waitFor();
  await roomCanvas.scrollIntoViewIfNeeded();
  const bounds = await roomCanvas.boundingBox();
  const beforeScroll = await mobile.evaluate(() => scrollY);
  const touch = await mobile.context().newCDPSession(mobile);
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height * 0.65);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (const distance of [25, 55, 90, 130]) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - distance }] });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await mobile.waitForFunction(start => scrollY > start + 30, beforeScroll);
  const gallery = mobile.getByRole('region', { name: 'Level UAE website preview' });
  await gallery.getByText('Homepage 1/3', { exact: true }).waitFor();
  for (const label of ['BIM Solutions 2/3', 'Projects 3/3', 'Homepage 1/3']) {
    await gallery.getByRole('button', { name: 'Next Level UAE screenshot' }).tap();
    await gallery.getByText(label, { exact: true }).waitFor();
  }
  await gallery.getByRole('button', { name: 'Previous Level UAE screenshot' }).tap();
  await gallery.getByText('Projects', { exact: false }).waitFor();
  const galleryTrack = gallery.getByLabel('Website screenshots');
  await galleryTrack.scrollIntoViewIfNeeded();
  const galleryBounds = await galleryTrack.boundingBox();
  const swipeX = Math.round(galleryBounds.x + galleryBounds.width * 0.16);
  const swipeY = Math.round(galleryBounds.y + galleryBounds.height * 0.5);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: swipeX, y: swipeY }] });
  for (const distance of [35, 80, 145, 205, 245]) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: swipeX + distance, y: swipeY }] });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await gallery.getByText('BIM Solutions', { exact: false }).waitFor();
  await mobile.close();

  const noWebGL = await browser.newPage({ baseURL });
  await noWebGL.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...options) {
      return /^webgl|experimental-webgl/.test(type) ? null : getContext.call(this, type, ...options);
    };
  });
  await noWebGL.goto('/');
  await noWebGL.getByRole('button', { name: 'Try 3D preview of Home Designer' }).click();
  await noWebGL.getByRole('status').filter({ hasText: '3D preview unavailable' }).waitFor();
  await noWebGL.getByRole('link', { name: /Project details.*Home Designer/ }).click();
  await noWebGL.getByRole('link', { name: /Source Code/ }).waitFor();
  assert(await noWebGL.getByAltText('3D illustration of a furnished living room').evaluate(image => image.complete && image.naturalWidth > 0));
  console.log('Verified responsive HTML, links, lazy WebGL, formation and orbit controls, offscreen pause, touch scrolling, reduced motion, and WebGL fallback.');
} finally {
  await browser.close();
}
