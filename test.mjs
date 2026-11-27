// test.mjs — drives Gobble Run in headless Chromium over CDP with Node's
// built-in fetch + WebSocket only (no extra packages).
//   node test.mjs play   — autopilot play-test with assertions
//   node test.mjs shots  — captures the 4 real screenshots
// Chromium is launched separately with --remote-debugging-port=9223.
// The game is served separately: (cd repo && node serve.ts --port 8321)

import { writeFileSync, mkdirSync } from 'node:fs';

const DEBUG_PORT = 9223;
const BASE = 'http://127.0.0.1:8321';
const REPO = '/home/hatch/workspace/makefun/work/turkey-run-game-01';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let msgId = 0;
const pending = new Map();
let ws;
let pageErrors = [];

async function connect() {
  const list = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json();
  const page = list.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    } else if (msg.method === 'Runtime.exceptionThrown') {
      pageErrors.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 500));
      console.log('PAGE EXCEPTION:', pageErrors[pageErrors.length - 1]);
    } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      console.log('CONSOLE error:', msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
      pageErrors.push('console.error');
    }
  };
}

function send(method, params = {}) {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expression) {
  const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (res.exceptionDetails) throw new Error('eval failed: ' + JSON.stringify(res.exceptionDetails).slice(0, 400));
  return res.result.value;
}

async function navigate(url) {
  await send('Page.navigate', { url });
  await sleep(1500);
}

async function snapshot() {
  return evalJs('window.__gobbleRun ? window.__gobbleRun.snapshot() : null');
}

const KEYMAP = {
  ' ': ['Space', 32], w: ['KeyW', 87], s: ['KeyS', 83], h: ['KeyH', 72],
  m: ['KeyM', 77], p: ['KeyP', 80], r: ['KeyR', 82],
  ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], Escape: ['Escape', 27],
};

async function keyEvent(type, key) {
  const [code, vk] = KEYMAP[key] || [key, 0];
  await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
}

async function press(key) {
  await keyEvent('keyDown', key);
  await sleep(60);
  await keyEvent('keyUp', key);
  await sleep(100);
}

let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`);
  if (!cond) failures++;
}

const JUMP_KINDS = new Set(['fence', 'pumpkin', 'oven']);
const SLIDE_KINDS = new Set(['line', 'pot', 'knife']);

async function playTest() {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');

  console.log('== load title ==');
  await navigate(`${BASE}/index.html?seed=7`);
  let snap = await snapshot();
  check('boots to title', snap && snap.phase === 'title', JSON.stringify(snap?.phase));

  console.log('== start with Space ==');
  await press(' ');
  await sleep(400);
  snap = await snapshot();
  check('game starts', snap.phase === 'play', JSON.stringify(snap?.phase));
  check('3 hearts', snap.hearts === 3, `hearts=${snap.hearts}`);
  check('farmer starts behind', snap.farmerGap > 100, `gap=${snap.farmerGap}`);

  console.log('== autopilot: 75s of running ==');
  const t0 = Date.now();
  let jumps = 0, slides = 0, hides = 0, lastDist = 0, maxDist = 0;
  let lastLog = 0;
  while (Date.now() - t0 < 75000) {
    snap = await snapshot();
    if (!snap || snap.phase !== 'play') break;
    maxDist = Math.max(maxDist, snap.distance);
    // React to the next obstacle.
    const n = snap.next;
    if (n && n.dist < 210 && n.dist > 0) {
      if (JUMP_KINDS.has(n.kind) && snap.grounded) { await press(' '); jumps++; }
      else if (SLIDE_KINDS.has(n.kind) && snap.grounded && n.dist < 190) { await press('s'); slides++; }
      else if (n.kind === 'hay' && snap.farmerGap < 70 && snap.grounded) { await press('h'); hides++; }
      else if (n.kind === 'hay' && snap.grounded) { await press(' '); jumps++; }
    }
    if (Date.now() - lastLog > 5000) {
      lastLog = Date.now();
      console.log(`  ... ${Math.round((Date.now() - t0) / 1000)}s dist=${snap.distance}m score=${snap.score} hearts=${snap.hearts} gap=${snap.farmerGap} stage=${snap.stage} jumps=${jumps} slides=${slides} hides=${hides} lastHit=${JSON.stringify(snap.lastHit)}`);
    }
    if (snap.distance > lastDist) lastDist = snap.distance;
    await sleep(50);
  }
  snap = await snapshot();
  console.log(`  end: phase=${snap.phase} dist=${snap.distance}m score=${snap.score} hearts=${snap.hearts} jumps=${jumps} slides=${slides} hides=${hides}`);
  check('distance grew past 300m', maxDist > 300, `maxDist=${maxDist}`);
  check('score grew', snap.score > 300, `score=${snap.score}`);
  check('reached stage 2 (barn) or further', snap.stage >= 1 || maxDist >= 500, `stage=${snap.stage} maxDist=${maxDist}`);
  check('no page exceptions', pageErrors.length === 0, pageErrors.join(' | '));

  if (snap.phase === 'play') {
    console.log('== pause / resume / restart ==');
    await press('p');
    await sleep(300);
    snap = await snapshot();
    check('P pauses', snap.phase === 'paused', snap.phase);
    await press('p');
    await sleep(300);
    snap = await snapshot();
    check('P resumes', snap.phase === 'play', snap.phase);
    await press('r');
    await sleep(400);
    snap = await snapshot();
    check('R restarts', snap.phase === 'play' && snap.score < 50 && snap.distance < 50, JSON.stringify({ phase: snap.phase, score: snap.score, dist: snap.distance }));
    console.log('== mute toggle ==');
    await press('m');
    await sleep(200);
    snap = await snapshot();
    check('M mutes', snap.muted === true, `muted=${snap.muted}`);
    await press('m');
    console.log('== back to title ==');
    await press('Escape');
    await sleep(300);
    snap = await snapshot();
    check('Esc returns to title', snap.phase === 'title', snap.phase);
  }

  console.log(failures === 0 ? 'PLAY-TEST ALL PASS' : `PLAY-TEST ${failures} FAILURES`);
  process.exitCode = failures === 0 ? 0 : 1;
}

async function shots() {
  await connect();
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  mkdirSync(`${REPO}/screenshots`, { recursive: true });
  const shots = JSON.parse(await import('node:fs').then((fs) => fs.readFileSync(`${REPO}/shots.json`, 'utf8')));
  for (const s of shots) {
    await navigate(`${BASE}/index.html${s.query}`);
    await sleep(900);
    const snap = await snapshot();
    console.log(`${s.name}: phase=${snap?.phase} score=${snap?.score} dist=${snap?.distance}`);
    const res = await send('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
    const buf = Buffer.from(res.data, 'base64');
    writeFileSync(`${REPO}/screenshots/${s.name}`, buf);
    console.log(`  wrote screenshots/${s.name} ${buf.length} bytes`);
    if (buf.length > 262144) console.log(`  WARNING: ${s.name} over the 256 KiB cap`);
  }
  check('no page exceptions during shots', pageErrors.length === 0, pageErrors.join(' | '));
  console.log(failures === 0 ? 'SHOTS ALL PASS' : `SHOTS ${failures} FAILURES`);
  process.exitCode = failures === 0 ? 0 : 1;
}

const mode = process.argv[2];
if (mode === 'play') await playTest();
else if (mode === 'shots') await shots();
else {
  console.log('usage: node test.mjs play|shots');
  process.exit(2);
}
process.exit(process.exitCode ?? 0);
