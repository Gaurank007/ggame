// qa.mjs - one-shot QA bot: plays the game on desktop + mobile, crawls menus, load-tests the server.
// One-time setup:  npm i -D playwright ws   then   npx playwright install chromium
// Run:             node qa.mjs          (about 2.5 min; QA_FAST=1 node qa.mjs for about 1.2 min)
import { chromium } from 'playwright';
import { spawn, execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import WebSocket from 'ws';

const FAST = !!process.env.QA_FAST;

// ===================== CONFIG: adjust ONCE after reading the project =====================
const CFG = {
  server: { cmd: 'node', args: ['server.js'], url: 'http://localhost:3000', bootMs: 15000 },
  classes: ['Specter', 'Bulwark', 'Aegis', 'Eclipse'],       // first two are played in FFA, last two in Team Battle
  expect: {
    maxSp: { Specter: 15, Bulwark: 30, Aegis: 15, Eclipse: 20 },
    maxHp: { Specter: 50, Bulwark: 400, Aegis: 100, Eclipse: 100 },
    dashCooldown: 1.5,
  },
  flow: {                                                   // button texts (case-insensitive regex)
    play: /^\s*play\s*$/i, ffa: /free for all/i, team: /team battle/i, length: /5\s*min/i,
    begin: /begin match|start/i, teamSizes: /\b[2-4]\s*v\s*[2-4]\b/i,
    back: /^\s*(back|close|menu|main menu)\s*$/i, quit: /quit|main menu|leave/i,
  },
  screens: { rules: /how to play|rules/i, settings: /settings/i, training: /training/i },
  touch: { move: [80 / 844, 304 / 390], aim: [764 / 844, 304 / 390] }, // measured stick centers
  playSeconds: FAST ? 6 : 12,
  net: {
    wsUrl: 'ws://localhost:3000', clients: 8, seconds: FAST ? 6 : 12,
    join: (i) => [
      { type: 'create', name: `QA_${i + 1}`, color: '#32dcff',
        config: { mode: 'ffa', kind: 'deathmatch', length: '5', teamSize: 4, botsEnabled: false, energyEnabled: true, shipScale: 1.7 } }
    ],
    input: (i, t) => {
      const phase = (t / 1000) + i * 0.37;
      return { type: 'input', input: [Math.cos(phase) * 0.15, Math.sin(phase) * 0.15, phase, 0] };
    },
  },
};
// =========================================================================================

const F = [], M = {};
const add = (sev, area, msg) => { msg = String(msg).replace(/\s+/g, ' ').slice(0, 220); if (!F.some(f => f.area === area && f.msg === msg)) F.push({ sev, area, msg }); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ---------- server ----------
let srv = null, stopping = false;
async function startServer() {
  srv = spawn(CFG.server.cmd, CFG.server.args, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const onData = (d) => { for (const l of String(d).split('\n')) if (/(TypeError|ReferenceError|RangeError|UnhandledPromise|Uncaught)/.test(l)) add('HIGH', 'server', 'log: ' + l.trim()); };
  srv.stdout.on('data', onData); srv.stderr.on('data', onData);
  srv.on('exit', (c) => { if (!stopping) add('HIGH', 'server', 'server process exited (code ' + c + ')'); });
  const t0 = Date.now();
  while (Date.now() - t0 < CFG.server.bootMs) {
    try { const r = await fetch(CFG.server.url); if (r.status < 500) return true; } catch { }
    if (srv.exitCode !== null) return false;
    await sleep(400);
  }
  add('HIGH', 'server', 'no answer from ' + CFG.server.url + ' within ' + CFG.server.bootMs + ' ms');
  return false;
}
function stopServer() {
  if (!srv) return; stopping = true;
  if (process.platform === 'win32') execFile('taskkill', ['/pid', String(srv.pid), '/T', '/F'], () => { }); else srv.kill();
}
const serverAlive = () => !!srv && srv.exitCode === null;

// ---------- browser helpers ----------
const INIT = () => {
  window.__qa = { raf: 0, listeners: {} };
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { window.__qa.raf++; return raf(cb); };
  const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener = function (t, f, o) { if (this === window || this === document) window.__qa.listeners[t] = (window.__qa.listeners[t] || 0) + 1; return add.call(this, t, f, o); };
  EventTarget.prototype.removeEventListener = function (t, f, o) { if (this === window || this === document) window.__qa.listeners[t] = Math.max(0, (window.__qa.listeners[t] || 0) - 1); return rem.call(this, t, f, o); };
};

function watch(page, area) {
  page.on('pageerror', e => add('HIGH', area, 'JS error: ' + (e.message || e)));
  page.on('console', m => {
    const t = m.text();
    if (m.type() === 'error' && !/favicon|Failed to load resource/i.test(t)) add('MED', area, 'console.error: ' + t);
    if (/\bFAIL\b/.test(t) && !/\b0 fail/i.test(t)) add('HIGH', area, 'rule check: ' + t);
  });
  page.on('requestfailed', r => { if (!/favicon/.test(r.url())) add('LOW', area, 'request failed: ' + r.url().slice(0, 100)); });
  page.on('dialog', d => { add('LOW', area, 'alert/confirm dialog shown: ' + d.message().slice(0, 60)); d.dismiss().catch(() => { }); });
}

async function clickText(page, re, mobile, timeout = 2500) {
  for (const c of [page.getByRole('button', { name: re }), page.getByText(re)]) {
    const n = await c.count().catch(() => 0);
    for (let i = 0; i < Math.min(n, 4); i++) {
      const el = c.nth(i);
      if (await el.isVisible().catch(() => false)) {
        try { if (mobile) await el.tap({ timeout }); else await el.click({ timeout }); return true; } catch { }
      }
    }
  }
  return false;
}
const seen = async (page, re, wait = 1500) => { try { await page.getByText(re).first().waitFor({ state: 'visible', timeout: wait }); return true; } catch { return false; } };
const S = (page) => page.evaluate(() => { try { const s = window.__debug && window.__debug.getState && window.__debug.getState(); return s ? JSON.parse(JSON.stringify(s)) : null; } catch (e) { return null; } });
const rafRate = async (page) => { const a = await page.evaluate(() => window.__qa.raf); await sleep(2000); const b = await page.evaluate(() => window.__qa.raf); return (b - a) / 2; };
const heapMB = (page) => page.evaluate(() => { if (window.gc) window.gc(); return performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null; });

async function layoutChecks(page, area, mobile) {
  const out = await page.evaluate((mobile) => {
    const o = [], de = document.documentElement, min = mobile ? 44 : 30;
    if (de.scrollWidth > innerWidth + 2) o.push(`horizontal overflow (${de.scrollWidth} > ${innerWidth})`);
    if (de.scrollHeight > innerHeight + 2) o.push(`page scrolls vertically (${de.scrollHeight} > ${innerHeight})`);
    if (document.querySelectorAll('select').length) o.push('<select> dropdowns still present');
    const bs = [...document.querySelectorAll('button,[role=button],.btn')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden'; });
    const small = bs.filter(b => { const r = b.getBoundingClientRect(); return r.height < min || r.width < min; }).length;
    if (small) o.push(`${small} buttons smaller than ${min}px`);
    const off = bs.filter(b => { const r = b.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1; }).length;
    if (off) o.push(`${off} buttons partly off-screen`);
    return o;
  }, mobile);
  out.forEach(m => add('MED', area, m));
}

function checkState(area, s) {
  if (!s) return;
  const bad = [];
  const walk = (o, p, d) => { if (d > 4 || o == null) return; if (typeof o === 'number' && !Number.isFinite(o)) bad.push(p); else if (typeof o === 'object') for (const k in o) walk(o[k], p + '.' + k, d + 1); };
  walk(s, 'state', 0);
  if (bad.length) add('HIGH', area, 'NaN/Infinity in ' + bad.slice(0, 5).join(', '));
  const m = s.me;
  if (m) {
    if (m.hp < -0.01 || m.hp > m.maxHp + 0.01) add('HIGH', area, `hp out of range ${m.hp}/${m.maxHp}`);
    if (m.sp < -0.01 || m.sp > m.maxSp + 0.01) add('MED', area, `sp out of range ${m.sp}/${m.maxSp}`);
    if (m.energy < -0.01 || m.energy > (m.maxEnergy || 100) + 0.01) add('MED', area, `energy out of range ${m.energy}`);
  }
  for (const [k, v] of Object.entries(s.counts || {})) if (v > 3000) add('MED', area, `${k} count is ${v} (possible leak)`);
}

async function visitScreen(page, area, re, mobile) {
  if (!(await clickText(page, re, mobile))) { add('LOW', area, 'button for this screen not found on home'); return; }
  await sleep(700);
  await layoutChecks(page, area, mobile);
  if (/settings/.test(area)) {                                   // poke every settings button once
    const btns = page.locator('button:visible, [role=switch]:visible, .btn:visible');
    const n = Math.min(await btns.count(), 20);
    for (let i = 0; i < n; i++) {
      try { const b = btns.nth(i); const t = (await b.innerText()).trim(); if (CFG.flow.back.test(t)) continue; if (mobile) await b.tap({ timeout: 800 }); else await b.click({ timeout: 800 }); } catch { }
      await sleep(100);
    }
  }
  if (!(await clickText(page, CFG.flow.back, mobile))) await page.goto(CFG.server.url);
  await sleep(500);
}

async function teamSizeUiCheck(page, area, mobile) {
  await clickText(page, CFG.flow.play, mobile); await sleep(500);
  await clickText(page, CFG.flow.ffa, mobile); await sleep(400);
  if (await seen(page, CFG.flow.teamSizes, 600)) add('MED', area, 'team-size buttons (2v2/3v3/4v4) are visible in Free For All');
  await clickText(page, CFG.flow.team, mobile); await sleep(400);
  if (!(await seen(page, CFG.flow.teamSizes, 1200))) add('MED', area, 'team-size buttons not shown after choosing Team Battle');
  await layoutChecks(page, area + ':mode-select', mobile);
  await page.goto(CFG.server.url); await sleep(800);
}

async function enterMatch(page, area, { team, cls, mobile }) {
  const fl = CFG.flow;
  if (!(await clickText(page, fl.play, mobile))) { add('HIGH', area, 'cannot find/click PLAY on the home screen'); return false; }
  if (!(await seen(page, team ? fl.team : fl.ffa))) add('HIGH', area, (mobile ? 'tap on PLAY did nothing, or ' : '') + 'mode screen did not appear');
  await clickText(page, team ? fl.team : fl.ffa, mobile); await sleep(300);
  await clickText(page, fl.length, mobile); await sleep(300);
  for (let i = 0; i < 4; i++) {                                  // class select / roster / begin: screens vary, so retry
    if (i === 0) await layoutChecks(page, area + ':class-select', mobile);
    await clickText(page, new RegExp(cls, 'i'), mobile); await sleep(300);
    await clickText(page, fl.begin, mobile); await sleep(900);
    const s = await S(page);
    if (s && s.me) return true;
  }
  const s = await S(page);
  if (s === null) return true;                                   // no debug hook: assume we are in
  add('HIGH', area, 'could not enter a match (flow texts in CFG.flow may need adjusting)');
  return false;
}

async function quitToMenu(page, mobile) {
  if (mobile) await clickText(page, /pause/i, true, 800);
  else await page.keyboard.press('Escape').catch(() => { });
  await sleep(400);
  if (!(await clickText(page, CFG.flow.quit, mobile))) { add('LOW', 'harness', 'no quit button found, reloaded the page (leak checks are weaker)'); await page.goto(CFG.server.url); }
  await sleep(800);
}

async function classChecks(page, area, cls, ffa) {
  const s = await S(page), m = s && s.me; if (!m) return;
  const eSp = CFG.expect.maxSp[cls], eHp = CFG.expect.maxHp[cls];
  if (m.maxSp !== undefined && Math.abs(m.maxSp - eSp) > 0.01) add('HIGH', area, `${cls} maxSp ${m.maxSp}, expected ${eSp}`);
  if (m.maxHp !== undefined && Math.abs(m.maxHp - eHp) > 0.5) add('HIGH', area, `${cls} maxHp ${m.maxHp}, expected ${eHp}`);
  if (ffa && m.sp !== undefined && m.maxSp && m.sp > 0.2 * m.maxSp + 4) add('MED', area, `${cls} starting SP ${m.sp.toFixed(1)} is above 20% of max`);
  if (m.class && !new RegExp(cls, 'i').test(m.class)) add('HIGH', area, `picked ${cls} but the game spawned ${m.class}`);
}

async function controlsTest(page, area) {
  const s0 = await S(page); if (!s0 || !s0.me) { add('LOW', 'harness', 'no window.__debug.getState hook: state, dash and class checks skipped'); return; }
  await page.mouse.up(); await sleep(300);
  const get = async () => ((await S(page)) || {}).me || {};
  await page.keyboard.press('Shift'); await sleep(150);
  let m = await get();
  if (m.dashCd > 0.3) add('MED', area, 'Shift still triggers a dash');
  const e0 = m.energy;
  await page.keyboard.press('Space'); await sleep(120);
  m = await get();
  if (m.dashCd === undefined) { add('LOW', 'harness', 'hook is missing me.dashCd: dash checks skipped'); return; }
  if (!(m.dashCd > 1.2 && m.dashCd <= CFG.expect.dashCooldown + 0.05)) add('HIGH', area, `dash cooldown right after Space is ${Number(m.dashCd).toFixed(2)} s (expected about ${CFG.expect.dashCooldown})`);
  if (m.energy < e0 - 1.5) add('MED', area, `dash seems to use energy (${e0.toFixed(1)} -> ${m.energy.toFixed(1)})`);
  await sleep((CFG.expect.dashCooldown + 0.2) * 1000);
  m = await get();
  if (m.dashCd > 0.05) add('HIGH', area, 'dash still on cooldown 1.7 s after use');
}

async function ruleChecks(page, area) {
  await page.keyboard.press('F3'); await sleep(300);
  const btn = page.getByText(/run rule checks/i).first();
  if (!(await btn.count())) { add('LOW', area, 'no "Run rule checks" button found in the F3 panel'); return; }
  await btn.click().catch(() => { }); await sleep(2500);
  const lines = await page.evaluate(() => document.body.innerText.split('\n').filter(l => /\bFAIL\b/.test(l)).slice(0, 25));
  lines.forEach(l => add('HIGH', area, 'rule check: ' + l.trim()));
  await page.keyboard.press('F3');
}

async function botPlay(page, area, seconds) {
  const vp = page.viewportSize(), keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'], t0 = Date.now();
  let n = 0, deadSince = 0;
  await page.mouse.move(vp.width / 2, vp.height / 2); await page.mouse.down();
  while (Date.now() - t0 < seconds * 1000) {
    n++; const k = keys[n % 4];
    await page.keyboard.down(k);
    await page.mouse.move(vp.width / 2 + Math.cos(n) * 250, vp.height / 2 + Math.sin(n) * 250);
    if (n % 4 === 0) await page.keyboard.press('Space');
    if (n % 3 === 0) await page.keyboard.press('KeyQ');
    await sleep(350); await page.keyboard.up(k);
    const s = await S(page); checkState(area, s);
    const vis = await page.evaluate(() => {
      const v = (re) => [...document.querySelectorAll('body *')].some(e => e.childElementCount === 0 && re.test(e.textContent || '') && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0');
      return { resp: v(/respawning/i), banner: v(/double kill|triple kill|rampage|killing spree/i) };
    });
    const m = s && s.me;
    if (m) {
      if (m.alive && vis.resp) add('HIGH', area, 'RESPAWNING text visible while the local player is alive');
      if (vis.banner && (m.streak ?? m.kills ?? 99) < 2) add('HIGH', area, 'kill-streak banner shown without the local player having that streak');
      if (!m.alive) { deadSince = deadSince || Date.now(); if (Date.now() - deadSince > 10000) add('HIGH', area, 'local player stays dead for more than 10 s (no respawn?)'); } else deadSince = 0;
    }
  }
  await page.mouse.up();
}

async function desktopRun(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage(); watch(page, 'desktop');
  await page.goto(CFG.server.url); await sleep(1500);
  await layoutChecks(page, 'desktop:home', false);
  for (const [name, re] of Object.entries(CFG.screens)) await visitScreen(page, 'desktop:' + name, re, false);
  await teamSizeUiCheck(page, 'desktop', false);
  const L = [], R = [];
  for (let k = 0; k < CFG.classes.length; k++) {
    const cls = CFG.classes[k], team = k >= 2, area = `desktop:${cls}${team ? '(team)' : '(ffa)'}`;
    if (!(await enterMatch(page, area, { team, cls, mobile: false }))) { await page.goto(CFG.server.url); await sleep(800); continue; }
    await sleep(1200);
    await classChecks(page, area, cls, !team);
    if (L.length === 0) { await controlsTest(page, area); await ruleChecks(page, area); }
    L.push(await page.evaluate(() => ({ ...window.__qa.listeners })));
    R.push(await rafRate(page));
    const h0 = await heapMB(page);
    await botPlay(page, area, CFG.playSeconds);
    const h1 = await heapMB(page);
    if (h0 && h1 && h1 > h0 * 1.6 && h1 - h0 > 15) add('MED', area, `JS heap grew ${h0.toFixed(0)} -> ${h1.toFixed(0)} MB during play (possible leak)`);
    M['heapMB_' + cls] = h1 ? +h1.toFixed(0) : null;
    await quitToMenu(page, false);
  }
  M.rafPerSec = R.map(x => +x.toFixed(0));
  R.forEach((r, i) => { if (r > 90 || (i > 0 && r > R[0] * 1.5)) add('HIGH', 'desktop', `requestAnimationFrame runs ${r.toFixed(0)}x per second in match ${i + 1} (expected about 60): duplicated game/render loop?`); });
  for (let i = 1; i < L.length; i++) for (const t of Object.keys(L[i])) if ((L[i][t] || 0) > (L[i - 1][t] || 0)) { add('MED', 'desktop', `'${t}' listeners on window/document grew ${L[i - 1][t] || 0} -> ${L[i][t]} between matches (handlers added every match start)`); }
  await ctx.close();
}

async function mobileRun(browser) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage(); watch(page, 'mobile');
  await page.goto(CFG.server.url); await sleep(1500);
  await layoutChecks(page, 'mobile:home-landscape', true);
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(500);
  await layoutChecks(page, 'mobile:home-portrait', true);
  for (const [name, re] of Object.entries(CFG.screens)) await visitScreen(page, 'mobile:' + name, re, true);
  await page.setViewportSize({ width: 844, height: 390 }); await sleep(500);
  const area = 'mobile:Specter(ffa)';
  if (!(await enterMatch(page, area, { team: false, cls: CFG.classes[0], mobile: true }))) { await ctx.close(); return; }
  await sleep(1500);
  const s0 = await S(page);
  if (!s0 || !s0.me) { add('LOW', 'harness', 'no hook: mobile touch-control checks skipped'); await ctx.close(); return; }
  const cdp = await ctx.newCDPSession(page), vp = page.viewportSize();
  const Lp = { x: vp.width * CFG.touch.move[0], y: vp.height * CFG.touch.move[1] }, Rp = { x: vp.width * CFG.touch.aim[0], y: vp.height * CFG.touch.aim[1] };
  const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  M.elementAtMoveStick = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? e.tagName + '.' + (e.className || '') + '#' + (e.id || '') : null; }, [Lp.x, Lp.y]);
  let maxBullets = 0;
  await send('touchStart', [{ x: Lp.x, y: Lp.y, id: 1 }, { x: Rp.x, y: Rp.y, id: 2 }]);
  for (let i = 0; i < 24; i++) {
    const a = i / 3;
    await send('touchMove', [{ x: Lp.x + 40, y: Lp.y, id: 1 }, { x: Rp.x + Math.cos(a) * 40, y: Rp.y + Math.sin(a) * 40, id: 2 }]);
    await sleep(50);
    if (i % 6 === 5) { const st = await S(page); checkState(area, st); maxBullets = Math.max(maxBullets, (st && st.counts && st.counts.bullets) || 0); }
  }
  const s1 = await S(page);
  await send('touchEnd', []);
  if (Math.hypot(s1.me.x - s0.me.x, s1.me.y - s0.me.y) < 15) add('HIGH', area, 'dragging the left joystick does not move the ship (check pointer events, overlays, CFG.touch positions)');
  if (maxBullets === 0) add('MED', area, 'holding the right stick spawned no bullets (auto-fire off, or the stick is not working)');
  await sleep(1800);
  const tap = async () => { await send('touchStart', [{ x: Lp.x, y: Lp.y, id: 3 }]); await sleep(40); await send('touchEnd', []); };
  await tap(); await sleep(90); await tap(); await sleep(150);
  const s2 = await S(page);
  if (s2 && s2.me && s2.me.dashCd !== undefined && !(s2.me.dashCd > 0.8)) add('HIGH', area, 'double-tap on the move stick did not dash');
  const scale = await page.evaluate(() => window.visualViewport ? window.visualViewport.scale : 1);
  if (Math.abs(scale - 1) > 0.01) add('MED', area, 'page zoomed after double-tap (scale ' + scale + ')');
  await ctx.close();
}

// ---------- network ----------
const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

async function netLoad() {
  const n = CFG.net;
  const cl = [];
  let roomCode = null;
  for (let i = 0; i < n.clients; i++) {
    const st = { msgs: 0, bytes: 0, gaps: [], last: 0, err: null, closed: false, timer: null, id: null };
    const ws = new WebSocket(n.wsUrl);
    ws.on('open', () => {
      if (i === 0) {
        ws.send(JSON.stringify({
          type: 'create', name: 'QA_HOST',
          color: '#32dcff',
          config: { mode: 'ffa', kind: 'deathmatch', length: '5', teamSize: 4, botsEnabled: false, energyEnabled: true, shipScale: 1.7 }
        }));
      } else {
        const joinWhenReady = () => {
          if (!roomCode) { setTimeout(joinWhenReady, 50); return; }
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ type: 'join', name: `QA_${i + 1}`, code: roomCode, color: '#32dcff' }));
          }
        };
        joinWhenReady();
      }
    });
    ws.on('message', (d) => {
      const now = performance.now();
      st.msgs++; st.bytes += d.length;
      if (st.last) st.gaps.push(now - st.last);
      st.last = now;
      let packet = null;
      try { packet = JSON.parse(d.toString()); } catch { return; }
      if (packet.type === 'joined') {
        st.id = packet.id;
        if (i === 0) roomCode = packet.code;
        else if (ws.readyState === 1) ws.send(JSON.stringify({ type: 'ready', ready: true }));
      }
      if (packet.type === 'lobby' && i === 0 && roomCode && packet.players.length >= n.clients) {
        ws.send(JSON.stringify({ type: 'ready', ready: true }));
        ws.send(JSON.stringify({ type: 'start' }));
      }
      if (packet.type === 'start' || packet.type === 'snapshot') {
        if (!st.timer) st.timer = setInterval(() => {
          const m = n.input(i, Date.now());
          if (m && ws.readyState === 1) ws.send(typeof m === 'string' ? m : JSON.stringify(m));
        }, 33);
      }
    });
    ws.on('error', (e) => { st.err = e.message; });
    ws.on('close', () => { st.closed = true; });
    cl.push({ ws, st });
  }
  await sleep(n.seconds * 1000);
  const all = cl.map(c => c.st), gaps = all.flatMap(s => s.gaps);
  const mps = avg(all.map(s => s.msgs / n.seconds)), bytes = avg(all.map(s => s.bytes / Math.max(1, s.msgs)));
  M.net = { msgsPerSec: +mps.toFixed(1), avgBytes: Math.round(bytes), kbPerSecPerClient: +(mps * bytes / 1024).toFixed(1), gapP50ms: Math.round(pct(gaps, .5)), gapP95ms: Math.round(pct(gaps, .95)), gapMaxMs: Math.round(gaps.reduce((a, b) => Math.max(a, b), 0)) };
  if (all.every(s => s.msgs === 0)) add('HIGH', 'net', 'clients received no messages (CFG.net.join is probably wrong)');
  if (all.some(s => s.err)) add('HIGH', 'net', 'socket error: ' + all.find(s => s.err).err);
  if (all.some(s => s.closed)) add('HIGH', 'net', 'server closed a client connection during the load test');
  if (M.net.avgBytes > 3000) add('MED', 'net', `snapshots are large (avg ${M.net.avgBytes} bytes)`);
  if (M.net.kbPerSecPerClient > 60) add('MED', 'net', `${M.net.kbPerSecPerClient} KB/s per client is a lot (aim for under about 30)`);
  if (M.net.msgsPerSec > 40) add('MED', 'net', `${M.net.msgsPerSec} messages/s per client (target 20 to 30)`);
  if (M.net.gapP95ms > 120) add('HIGH', 'net', `snapshot gaps p95 ${M.net.gapP95ms} ms: server tick/broadcast is jittery or overloaded`);
  const half = cl.slice(0, Math.floor(cl.length / 2)), rest = cl.slice(half.length);
  const before = rest.map(c => c.st.msgs);
  half.forEach(c => c.ws.terminate());
  await sleep(2500);
  if (rest.some((c, i) => c.st.msgs <= before[i])) add('HIGH', 'net', 'remaining clients stopped receiving after others disconnected abruptly');
  cl.forEach(c => { clearInterval(c.st.timer); c.ws.terminate(); });
}

async function netFuzz() {
  const bad = ['', 'not json', '{', '[]', 'null', '123', '{"type":null}', '{"type":"input","x":"abc","y":1e999,"a":"NaN"}', '{"__proto__":{"x":1}}', '{"type":"join","name":"' + 'A'.repeat(200000) + '"}', '{"type":"' + 'x'.repeat(5000) + '"}', Buffer.from([0, 255, 1, 2, 3])];
  const ws = new WebSocket(CFG.net.wsUrl);
  await new Promise(r => { ws.on('open', r); ws.on('error', r); setTimeout(r, 3000); });
  for (const b of bad) { try { ws.send(b); } catch { } await sleep(30); }
  await sleep(500); ws.terminate();
  if (!serverAlive()) { add('HIGH', 'net', 'server crashed on malformed messages'); return; }
  const ok = await new Promise(res => { const w = new WebSocket(CFG.net.wsUrl); w.on('open', () => { w.terminate(); res(true); }); w.on('error', () => res(false)); setTimeout(() => res(false), 3000); });
  if (!ok) add('HIGH', 'net', 'server stopped accepting connections after malformed messages');
}

// ---------- report ----------
function report() {
  const ord = { HIGH: 0, MED: 1, LOW: 2 };
  F.sort((a, b) => ord[a.sev] - ord[b.sev]);
  console.log('\n===== QA REPORT =====');
  console.log(F.slice(0, 45).map(f => `[${f.sev}] ${f.area}: ${f.msg}`).join('\n') || 'No findings.');
  if (F.length > 45) console.log(`... plus ${F.length - 45} more in qa-report.json`);
  console.log(`\nTotals: HIGH ${F.filter(f => f.sev === 'HIGH').length}, MED ${F.filter(f => f.sev === 'MED').length}, LOW ${F.filter(f => f.sev === 'LOW').length}`);
  console.log('Metrics: ' + JSON.stringify(M));
  writeFileSync('qa-report.json', JSON.stringify({ F, M }, null, 1));
}

(async () => {
  const guard = setTimeout(() => { add('HIGH', 'harness', 'global timeout hit'); report(); stopServer(); process.exit(1); }, FAST ? 170000 : 330000);
  let browser = null;
  try {
    if (!(await startServer())) throw new Error('server did not start');
    browser = await chromium.launch({ headless: true, args: ['--js-flags=--expose-gc', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
    await desktopRun(browser);
    await mobileRun(browser);
    await netLoad();
    await netFuzz();
    if (!serverAlive()) add('HIGH', 'server', 'server is not running at the end of the test');
  } catch (e) { add('HIGH', 'harness', 'harness stopped: ' + String(e.message).slice(0, 180)); }
  finally { clearTimeout(guard); if (browser) await browser.close().catch(() => { }); stopServer(); report(); process.exit(0); }
})();