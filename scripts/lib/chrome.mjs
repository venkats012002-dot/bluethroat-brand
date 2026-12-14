// Shared headless-Chrome helper for the Bluethroat scripts. Plain Node, no npm packages.
// It finds a browser, launches it headless on a free port with a throwaway profile, talks to it over the
// DevTools protocol (built-in WebSocket), and always kills it and deletes the profile on exit, errors and Ctrl-C.
//
//   import { launch } from './lib/chrome.mjs';
//   const browser = await launch();
//   const page = await browser.newPage({ width: 1440, height: 900 });
//   await page.setTheme('light');            // localStorage.theme before load (theme.js reads it)
//   await page.goto('file:///…/page.html');
//   await page.waitForAssets();               // fonts, images, flowchart connectors
//   const png = await page.screenshot({ fullPage: true });
//   const pdf = await page.pdf();
//   await browser.close();
//
// Browser: $CHROME, else Google Chrome, Chromium, Brave, Edge, the Playwright cache, then google-chrome / chromium on PATH.
// Port: a free one (bound on port 0 first); CDP_PORT=9xxx pins it, and the launch fails if that port is busy.

import { spawn, spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

// Node 20/21 have WebSocket behind a flag: re-run this process with it rather than fail.
if (typeof WebSocket === 'undefined') {
  const major = Number(process.versions.node.split('.')[0]);
  if (major >= 20 && !process.execArgv.includes('--experimental-websocket')) {
    const r = spawnSync(process.execPath, ['--experimental-websocket', ...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit' });
    process.exit(r.status ?? 1);
  }
  console.error(`These scripts need Node 20 or newer (built-in fetch and WebSocket). You have ${process.version}.`);
  process.exit(1);
}

export const sleep = ms => new Promise(r => setTimeout(r, ms));

// ------------------------------------------------------------------ find a browser
export function browserCandidates() {
  const home = os.homedir();
  const list = [];
  const mac = (root, app, bin = app) => path.join(root, `${app}.app/Contents/MacOS/${bin}`);
  for (const root of ['/Applications', path.join(home, 'Applications')]) list.push(mac(root, 'Google Chrome'));
  for (const root of ['/Applications', path.join(home, 'Applications')]) {
    list.push(mac(root, 'Chromium'), mac(root, 'Brave Browser'), mac(root, 'Microsoft Edge'), mac(root, 'Google Chrome Canary'));
  }
  for (const cache of [path.join(home, 'Library/Caches/ms-playwright'), path.join(home, '.cache/ms-playwright')]) {
    let dirs = [];
    try { dirs = fs.readdirSync(cache).sort().reverse(); } catch { continue; }
    for (const d of dirs.filter(d => d.startsWith('chromium_headless_shell-'))) {
      for (const arch of ['chrome-headless-shell-mac-arm64', 'chrome-headless-shell-mac-x64', 'chrome-headless-shell-linux64', 'chrome-linux'])
        list.push(path.join(cache, d, arch, 'chrome-headless-shell'), path.join(cache, d, arch, 'headless_shell'));
    }
    for (const d of dirs.filter(d => /^chromium-\d/.test(d))) {
      for (const arch of ['chrome-mac-arm64', 'chrome-mac-x64', 'chrome-mac']) {
        list.push(mac(path.join(cache, d, arch), 'Google Chrome for Testing'), mac(path.join(cache, d, arch), 'Chromium'));
      }
      list.push(path.join(cache, d, 'chrome-linux64', 'chrome'), path.join(cache, d, 'chrome-linux', 'chrome'));
    }
  }
  return list;
}

export function findBrowser() {
  if (process.env.CHROME) {
    if (!isExecutable(process.env.CHROME)) throw new Error(`CHROME points to a file that is missing or not executable: ${process.env.CHROME}`);
    return process.env.CHROME;
  }
  const list = browserCandidates();
  const hit = list.find(isExecutable);
  if (hit) return hit;
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']) {
    try { const p = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); if (p) return p; } catch { /* next */ }
  }
  throw new Error('No Chrome or Chromium found. Install Google Chrome, or run with CHROME=/path/to/chrome.\n'
    + 'Looked in:\n  ' + list.filter(p => !p.includes('ms-playwright')).join('\n  ') + '\n  ~/Library/Caches/ms-playwright (Playwright), and google-chrome / chromium on PATH');
}
function isExecutable(p) { try { fs.accessSync(p, fs.constants.X_OK); return fs.statSync(p).isFile(); } catch { return false; } }

// ------------------------------------------------------------------ ports
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
  });
}
function portInUse(port) {
  return new Promise(resolve => {
    const sock = net.connect({ port, host: '127.0.0.1' });
    sock.once('connect', () => { sock.destroy(); resolve(true); });
    sock.once('error', () => resolve(false));
    sock.setTimeout(500, () => { sock.destroy(); resolve(false); });
  });
}

// ------------------------------------------------------------------ cleanup on every way out
const live = new Set();
/** state.interrupted is true after Ctrl-C / SIGTERM: scripts then exit 130 quietly instead of reporting errors. */
export const state = { interrupted: false };
let hooked = false;
function hookExit() {
  if (hooked) return; hooked = true;
  // Last resort, synchronous: kill and delete whatever is still around.
  process.on('exit', () => { for (const b of live) b._killSync(); });
  const bail = (code, msg) => async (err) => {
    if (!msg) { if (state.interrupted) return; state.interrupted = true; console.error('\nInterrupted: closing the browser.'); }
    else if (err) console.error(`${msg}: ${err?.message || err}`);
    await Promise.allSettled([...live].map(b => b.close()));
    process.exit(code);
  };
  process.on('SIGINT', bail(130));
  process.on('SIGTERM', bail(143));
  process.on('SIGHUP', bail(129));
  process.on('uncaughtException', bail(1, 'Error'));
  process.on('unhandledRejection', bail(1, 'Error'));
}

// ------------------------------------------------------------------ launch
export async function launch({ quiet = false } = {}) {
  hookExit();
  const bin = findBrowser();
  const pinned = process.env.CDP_PORT ? Number(process.env.CDP_PORT) : 0;
  if (process.env.CDP_PORT && !(pinned > 0 && pinned < 65536)) throw new Error(`CDP_PORT must be a port number, got "${process.env.CDP_PORT}"`);
  if (pinned && await portInUse(pinned)) throw new Error(`CDP_PORT=${pinned} is already in use (another browser or tool). Unset CDP_PORT to use a free port, or pick another.`);

  let lastErr;
  for (let attempt = 0; attempt < (pinned ? 1 : 3); attempt++) {
    const port = pinned || await freePort();
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'bt-chrome-'));
    const headless = /headless[_-]shell/i.test(bin) ? '--headless' : '--headless=new';
    const args = [
      headless, `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`,
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
      '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
      '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows',
      '--mute-audio', '--hide-scrollbars', '--use-mock-keychain', '--password-store=basic',
      '--force-color-profile=srgb', '--allow-file-access-from-files', 'about:blank',
    ];
    const proc = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    const browser = new Browser(proc, profile, port, bin);
    live.add(browser);
    try {
      const wsUrl = await new Promise((resolve, reject) => {
        let buf = '';
        const timer = setTimeout(() => reject(new Error('the browser did not open its DevTools port within 30 s.\n' + buf.slice(-600))), 30000);
        proc.stderr.on('data', d => {
          buf += d;
          const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
          if (m) { clearTimeout(timer); resolve(m[1]); }
        });
        proc.once('exit', code => { clearTimeout(timer); reject(new Error(`the browser exited (code ${code}) before it was ready.\n` + buf.slice(-600))); });
        proc.once('error', e => { clearTimeout(timer); reject(e); });
      });
      proc.stderr.removeAllListeners('data');
      proc.stderr.resume();
      await browser._connect(wsUrl);
      if (!quiet && process.env.BT_VERBOSE) console.error(`browser ${bin} on port ${port}`);
      return browser;
    } catch (e) {
      lastErr = e;
      await browser.close();
      if (pinned) break;
    }
  }
  throw new Error(`Could not start ${bin}: ${lastErr?.message || lastErr}`);
}

// ------------------------------------------------------------------ browser (one WebSocket, flat sessions)
class Browser {
  constructor(proc, profile, port, bin) {
    this.proc = proc; this.profile = profile; this.port = port; this.bin = bin;
    this.seq = 0; this.pending = new Map(); this.listeners = new Set(); this.closed = false;
  }
  async _connect(wsUrl) {
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('could not connect to the DevTools WebSocket')); });
    ws.onmessage = e => {
      const m = JSON.parse(typeof e.data === 'string' ? e.data : Buffer.from(e.data).toString());
      if (m.id !== undefined && this.pending.has(m.id)) {
        const p = this.pending.get(m.id); this.pending.delete(m.id);
        if (m.error) p.reject(new Error(`${p.method}: ${m.error.message}${m.error.data ? ' (' + m.error.data + ')' : ''}`)); else p.resolve(m.result);
        return;
      }
      if (m.method) for (const fn of [...this.listeners]) fn(m);
    };
    ws.onclose = () => { for (const p of this.pending.values()) p.reject(new Error('browser connection closed')); this.pending.clear(); };
    this.ws = ws;
  }
  call(method, params = {}, sessionId) {
    if (!this.ws || this.closed) return Promise.reject(new Error('browser is closed'));
    return new Promise((resolve, reject) => {
      const id = ++this.seq;
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
    });
  }
  async newPage({ width = 1280, height = 800, scale = 1, mobile = false } = {}) {
    const { targetId } = await this.call('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.call('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, targetId, sessionId);
    await page._init();
    await page.viewport({ width, height, scale, mobile });
    return page;
  }
  _killSync() {
    try { if (this.proc.exitCode === null) this.proc.kill('SIGKILL'); } catch { /* gone */ }
    try { fs.rmSync(this.profile, { recursive: true, force: true }); } catch { /* best effort */ }
    live.delete(this);
  }
  async close() {
    if (this.closed) return; this.closed = true;
    try { this.ws?.close(); } catch { /* closed */ }
    const p = this.proc;
    if (p.exitCode === null && p.signalCode === null) {
      const exited = new Promise(r => p.once('exit', r));
      try { p.kill('SIGTERM'); } catch { /* gone */ }
      const t = await Promise.race([exited.then(() => 'ok'), sleep(3000).then(() => 'slow')]);
      if (t === 'slow') { try { p.kill('SIGKILL'); } catch { /* gone */ } await Promise.race([exited, sleep(1000)]); }
    }
    for (let i = 0; i < 5; i++) {
      try { fs.rmSync(this.profile, { recursive: true, force: true }); break; } catch { await sleep(200); }
    }
    live.delete(this);
  }
}

// ------------------------------------------------------------------ page
const BLANK_THEME = '__bt_theme_none__';

class Page {
  constructor(browser, targetId, sessionId) {
    this.browser = browser; this.targetId = targetId; this.sessionId = sessionId;
    this.handlers = new Map();
    this.consoleErrors = [];   // { text, url }
    this.failed = [];          // { url, type, error }
    this.requests = [];        // every non-data URL the page asked for
    this.theme = null; this._themeScript = null; this.url = null;
    this._reqs = new Map();
    this._listener = m => {
      if (m.sessionId !== this.sessionId) return;
      const hs = this.handlers.get(m.method);
      if (hs) for (const h of [...hs]) h(m.params);
    };
    browser.listeners.add(this._listener);
  }
  send(method, params = {}) { return this.browser.call(method, params, this.sessionId); }
  on(method, fn) { if (!this.handlers.has(method)) this.handlers.set(method, new Set()); this.handlers.get(method).add(fn); return () => this.handlers.get(method)?.delete(fn); }
  once(method, ms = 30000) {
    return new Promise((resolve, reject) => {
      const off = this.on(method, p => { clearTimeout(t); off(); resolve(p); });
      const t = setTimeout(() => { off(); reject(new Error(`timed out after ${ms / 1000}s waiting for ${method}`)); }, ms);
    });
  }

  async _init() {
    this.on('Runtime.exceptionThrown', p => {
      const d = p.exceptionDetails;
      this.consoleErrors.push({ text: (d.exception?.description || d.text || 'exception').split('\n')[0], url: d.url || '' });
    });
    this.on('Runtime.consoleAPICalled', p => {
      if (p.type !== 'error' && p.type !== 'assert') return;
      this.consoleErrors.push({ text: 'console.error: ' + p.args.map(a => a.value ?? a.description ?? '').join(' '), url: '' });
    });
    this.on('Log.entryAdded', p => {
      const e = p.entry;
      if (e.level !== 'error') return;
      if (e.source === 'network') return;            // reported as a failed load instead
      this.consoleErrors.push({ text: e.text, url: e.url || '' });
    });
    this.on('Network.requestWillBeSent', p => {
      const u = p.request.url;
      if (u.startsWith('data:') || u.startsWith('blob:') || u === 'about:blank') return;
      this._reqs.set(p.requestId, { url: u, type: p.type });
      this.requests.push(u);
    });
    this.on('Network.loadingFailed', p => {
      const r = this._reqs.get(p.requestId) || {};
      if (p.canceled && !/ERR_FILE_NOT_FOUND|ERR_ACCESS_DENIED/.test(p.errorText)) return;
      this.failed.push({ url: r.url || '(unknown)', type: p.type || r.type || '', error: p.errorText });
    });
    this.on('Network.responseReceived', p => {
      const r = this._reqs.get(p.requestId);
      if (r && p.response.status >= 400) this.failed.push({ url: r.url, type: p.type, error: `HTTP ${p.response.status}` });
    });
    await Promise.all([this.send('Page.enable'), this.send('Runtime.enable'), this.send('Log.enable'), this.send('Network.enable')]);
    await this.send('Network.setCacheDisabled', { cacheDisabled: true }).catch(() => {});
  }

  /** Clear what was collected (between page loads). */
  resetLogs() { this.consoleErrors = []; this.failed = []; this.requests = []; this._reqs.clear(); }

  async viewport({ width, height, scale = 1, mobile = false }) {
    this.vp = { width: Math.round(width), height: Math.round(height), scale, mobile };
    await this.send('Emulation.setDeviceMetricsOverride', { width: this.vp.width, height: this.vp.height, deviceScaleFactor: scale, mobile });
  }
  /** 'print', 'screen' or '' (as the page asks). */
  async media(type) { await this.send('Emulation.setEmulatedMedia', { media: type || '' }); }

  /** 'dark' | 'light' | null (as authored). Sets localStorage.theme before the page's scripts run (theme.js reads it),
   *  then reloads if a page is already open. Pages without theme.js get the class / data-theme after load instead. */
  async setTheme(theme, { reload = true } = {}) {
    if (this._themeScript) { await this.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: this._themeScript }).catch(() => {}); this._themeScript = null; }
    this.theme = theme || null;
    const source = theme
      ? `try { localStorage.setItem('theme', ${JSON.stringify(theme)}); } catch (e) {}`
      : `try { localStorage.removeItem('theme'); } catch (e) {} // ${BLANK_THEME}`;
    this._themeScript = (await this.send('Page.addScriptToEvaluateOnNewDocument', { source })).identifier;
    if (reload && this.url) await this.reload();
  }

  async goto(url, { timeout = 60000 } = {}) {
    this.resetLogs();
    const loaded = this.once('Page.loadEventFired', timeout);
    const r = await this.send('Page.navigate', { url });
    if (r.errorText) { loaded.catch(() => {}); throw new Error(`could not open ${url}: ${r.errorText}`); }
    await loaded;
    this.url = url;
    await this._applyThemeFallback();
  }
  async reload({ timeout = 60000 } = {}) {
    this.resetLogs();
    const loaded = this.once('Page.loadEventFired', timeout);
    await this.send('Page.reload', { ignoreCache: true });
    await loaded;
    await this._applyThemeFallback();
  }
  async _applyThemeFallback() {
    if (!this.theme) return;
    await this.eval(`(() => { if (window.BtTheme) { if (BtTheme.get() !== ${JSON.stringify(this.theme)}) BtTheme.set(${JSON.stringify(this.theme)}); return; }
      const r = document.documentElement; r.classList.remove('dark', 'light'); r.classList.add(${JSON.stringify(this.theme)});
      r.setAttribute('data-theme', ${JSON.stringify(this.theme)}); r.style.colorScheme = ${JSON.stringify(this.theme)}; })()`);
  }

  /** Evaluate an expression (string) or a function with JSON-able args; returns the value. */
  async eval(fnOrExpr, ...args) {
    const expression = typeof fnOrExpr === 'function' ? `(${fnOrExpr.toString()})(...${JSON.stringify(args)})` : fnOrExpr;
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
    if (r.exceptionDetails) throw new Error('in page: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  }

  /** Wait for web fonts, images (lazy ones forced eager) and flowchart connectors. Returns what failed. */
  async waitForAssets({ timeout = 20000, settle = 0 } = {}) {
    const state = await this.eval(async (timeout) => {
      const until = (f, ms) => new Promise(r => { const t0 = Date.now(); (function tick() { if (f() || Date.now() - t0 > ms) r(f()); else setTimeout(tick, 50); })(); });
      for (const img of document.images) if (img.loading === 'lazy') img.loading = 'eager';
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, timeout))]);
      await until(() => [...document.images].every(i => i.complete), timeout);
      await Promise.all([...document.images].map(i => (i.complete && i.naturalWidth && i.decode) ? i.decode().catch(() => 0) : 0));
      if (document.querySelector('svg.bt-edges')) await until(() => document.documentElement.dataset.edges === 'ready', 10000);
      await Promise.race([new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), new Promise(r => setTimeout(r, 200))]);
      await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2000))]);
      return {
        brokenImages: [...document.images].filter(i => i.getAttribute('src') !== null && i.complete && !i.naturalWidth).map(i => (i.currentSrc || i.src || i.getAttribute('src')).slice(0, 300)),
        failedFonts: [...document.fonts].filter(f => f.status === 'error').map(f => `${f.family.replace(/^["']|["']$/g, '')} ${f.style} ${f.weight}`),
        fontsStatus: document.fonts.status,
      };
    }, timeout);
    if (settle) await sleep(settle);
    return state;
  }

  /** Full page height at the current width (CSS px). */
  async contentSize() {
    return this.eval(() => {
      const d = document.documentElement, b = document.body;
      return { width: Math.max(d.scrollWidth, b ? b.scrollWidth : 0), height: Math.max(d.scrollHeight, b ? b.scrollHeight : 0) };
    });
  }

  /** PNG (or jpeg) as a Buffer. clip in CSS px; fullPage captures the whole document at the viewport width. */
  async screenshot({ clip, fullPage = false, format = 'png', quality } = {}) {
    if (fullPage) { const s = await this.contentSize(); clip = { x: 0, y: 0, width: this.vp.width, height: s.height }; }
    const params = { format, fromSurface: true, captureBeyondViewport: true };
    if (quality && format === 'jpeg') params.quality = quality;
    if (clip) params.clip = { x: clip.x, y: clip.y, width: clip.width, height: clip.height, scale: 1 };
    const r = await this.send('Page.captureScreenshot', params);
    return Buffer.from(r.data, 'base64');
  }

  /** Print to PDF with the CSS page size, backgrounds on, no margins. Streams, so big decks are fine. */
  async pdf(opts = {}) {
    const r = await this.send('Page.printToPDF', {
      preferCSSPageSize: true, printBackground: true, displayHeaderFooter: false,
      marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, transferMode: 'ReturnAsStream', ...opts,
    });
    const chunks = [];
    for (;;) {
      const c = await this.send('IO.read', { handle: r.stream, size: 1 << 20 });
      chunks.push(Buffer.from(c.data, c.base64Encoded ? 'base64' : 'utf8'));
      if (c.eof) break;
    }
    await this.send('IO.close', { handle: r.stream }).catch(() => {});
    return Buffer.concat(chunks);
  }

  async close() {
    this.browser.listeners.delete(this._listener);
    await this.browser.call('Target.closeTarget', { targetId: this.targetId }).catch(() => {});
  }
}

export function pngSize(buf) { return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }; }
