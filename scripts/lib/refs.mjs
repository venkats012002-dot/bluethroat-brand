// Find (and rewrite) the local files an HTML page pulls in: HTML src / href / srcset / poster / style url(),
// CSS @import and url(), and path-like strings in JS. Used by new.mjs (copy what a template needs) and
// bundle.mjs (inline it). Regex based, tuned for hand-written HTML like the templates; no npm packages.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.bmp': 'image/bmp',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
  '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg', '.pdf': 'application/pdf', '.txt': 'text/plain',
};
export const mimeOf = file => MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
export const isImage = file => /^image\//.test(mimeOf(file));
export const isFont = file => /^font\//.test(mimeOf(file));

/** A URL worth following: not external, not a fragment, not data:, not a placeholder. */
export function isLocalUrl(u) {
  if (!u) return false;
  const s = u.trim();
  if (!s || s.startsWith('#') || s.startsWith('data:') || s.startsWith('blob:') || s.startsWith('//')) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^file:/i.test(s)) return false;   // http:, mailto:, tel:, javascript: …
  if (/^[…\s.]+$/.test(s)) return false;                                     // "…" placeholders
  return true;
}

/** Split "path?query#hash" → { file path (decoded), suffix }. */
export function splitUrl(u) {
  const s = u.trim();
  const i = s.search(/[?#]/);
  const p = i < 0 ? s : s.slice(0, i);
  let decoded = p; try { decoded = decodeURIComponent(p); } catch { /* keep */ }
  return { pathPart: decoded, suffix: i < 0 ? '' : s.slice(i) };
}

/** Resolve a reference found in `fromFile` to an absolute path (or null when not local). */
export function resolveRef(u, fromFile) {
  if (!isLocalUrl(u)) return null;
  if (/^file:/i.test(u.trim())) { try { return fileURLToPath(u.trim().replace(/[?#].*$/, '')); } catch { return null; } }
  const { pathPart } = splitUrl(u);
  if (!pathPart) return null;
  return path.resolve(path.dirname(fromFile), pathPart);
}

/** Relative URL from one file to another (posix separators, encoded where needed). */
export function relUrl(fromFile, toFile) {
  let r = path.relative(path.dirname(fromFile), toFile).split(path.sep).join('/');
  if (!r) r = path.basename(toFile);
  return r.split('/').map(seg => encodeURIComponent(seg).replace(/%40/g, '@')).join('/');
}

// ------------------------------------------------------------------ HTML
const TAG_RE = /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/y;
const ATTR_RE = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

/** Parse the attributes of one tag. Each attr has absolute value positions in the HTML string. */
export function parseAttrs(attrText, offset) {
  const attrs = [];
  ATTR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_RE.exec(attrText))) {
    const name = m[1].toLowerCase();
    let value = null, vStart = -1, vEnd = -1;
    const raw = m[2] ?? m[3] ?? m[4];
    if (raw !== undefined) {
      let k = m[0].indexOf('=') + 1;
      while (/\s/.test(m[0][k])) k++;
      if (m[0][k] === '"' || m[0][k] === "'") k++;
      value = raw; vStart = offset + m.index + k; vEnd = vStart + raw.length;
    }
    attrs.push({ name, value, vStart, vEnd, start: offset + m.index, end: offset + m.index + m[0].length });
  }
  return attrs;
}

/**
 * Walk an HTML string. Calls:
 *   onTag({ tag, start, end, attrs, selfClosing })
 *   onRaw({ tag: 'style'|'script', start, end, open })   content range of <style> / <script>
 *   onComment({ start, end })                            the whole <!-- … -->
 */
export function scanHtml(html, { onTag, onRaw, onComment } = {}) {
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt < 0) break;
    if (html.startsWith('<!--', lt)) {
      const e = html.indexOf('-->', lt + 4);
      const end = e < 0 ? html.length : e + 3;
      onComment?.({ start: lt, end });
      i = end; continue;
    }
    TAG_RE.lastIndex = lt;
    const m = TAG_RE.exec(html);
    if (!m) { i = lt + 1; continue; }
    const tag = m[1].toLowerCase();
    const attrsStart = lt + 1 + m[1].length;
    const open = { tag, start: lt, end: lt + m[0].length, attrs: parseAttrs(m[2] || '', attrsStart), selfClosing: !!m[3] };
    onTag?.(open);
    i = open.end;
    if (tag === 'script' || tag === 'style' || tag === 'textarea' || tag === 'title') {
      const close = new RegExp(`</${tag}\\s*>`, 'ig');
      close.lastIndex = i;
      const c = close.exec(html);
      const endContent = c ? c.index : html.length;
      if (tag === 'script' || tag === 'style') onRaw?.({ tag, start: i, end: endContent, open, closeEnd: c ? c.index + c[0].length : html.length });
      i = c ? c.index + c[0].length : html.length;
    }
  }
}

export const attr = (tagInfo, name) => tagInfo.attrs.find(a => a.name === name);

/** srcset → [{ url, start, end }] with absolute positions. */
export function parseSrcset(value, vStart) {
  const out = [];
  const re = /\s*([^\s,]+)(\s+[^,]*)?(,|$)/g;
  let m;
  while ((m = re.exec(value)) && m[0]) {
    const u = m[1];
    const s = vStart + m.index + m[0].indexOf(u);
    out.push({ url: u, start: s, end: s + u.length });
    if (re.lastIndex >= value.length) break;
  }
  return out;
}

/**
 * Every reference in an HTML string, with positions:
 *   { url, start, end, ctx, tag, inComment }
 * ctx: 'stylesheet' | 'script' | 'img' | 'icon' | 'srcset' | 'media' | 'link' | 'anchor' | 'css-url' | 'css-import' | 'other'
 * CSS inside <style> and style="" is scanned too (ctx css-url / css-import).
 */
export function htmlRefs(html) {
  const refs = [];
  const add = r => { if (r.url && isLocalUrl(r.url)) refs.push(r); };
  scanHtml(html, {
    onComment: ({ start, end }) => {
      // Paths mentioned in comments (docs like "fix the ../../assets/ paths"); rewritten, never copied.
      const text = html.slice(start, end);
      const re = /(?:\.\.?\/)+[\w@%.\/-]+\.[a-z0-9]{2,5}\b|(?:\.\.?\/)+assets\/[\w@%.\/-]*/gi;
      let m;
      while ((m = re.exec(text))) add({ url: m[0], start: start + m.index, end: start + m.index + m[0].length, ctx: 'comment', tag: '', inComment: true });
    },
    onTag: t => {
      const rel = (attr(t, 'rel')?.value || '').toLowerCase();
      for (const a of t.attrs) {
        if (a.value === null || a.vStart < 0) continue;
        let ctx = null;
        if (a.name === 'style') {
          for (const r of cssRefs(a.value)) add({ ...r, start: a.vStart + r.start, end: a.vStart + r.end, tag: t.tag, attr: 'style' });
          continue;
        }
        if (a.name === 'srcset' || a.name === 'imagesrcset') {
          for (const r of parseSrcset(a.value, a.vStart)) add({ ...r, ctx: 'srcset', tag: t.tag });
          continue;
        }
        if (a.name === 'src') ctx = t.tag === 'script' ? 'script' : (t.tag === 'img' || t.tag === 'input' || t.tag === 'image') ? 'img'
          : (t.tag === 'video' || t.tag === 'audio' || t.tag === 'source' || t.tag === 'track' || t.tag === 'iframe' || t.tag === 'embed') ? 'media' : 'other';
        else if (a.name === 'href' || a.name === 'xlink:href') {
          if (t.tag === 'link') ctx = /stylesheet/.test(rel) ? 'stylesheet' : /icon|apple-touch/.test(rel) ? 'icon' : /preload|prefetch|modulepreload/.test(rel) ? 'preload' : 'link';
          else if (t.tag === 'a' || t.tag === 'area' || t.tag === 'base') ctx = 'anchor';
          else if (t.tag === 'image' || t.tag === 'use' || t.tag === 'feimage') ctx = 'img';
          else ctx = 'other';
        }
        else if (a.name === 'poster') ctx = 'img';
        else if (a.name === 'data' && t.tag === 'object') ctx = 'media';
        if (ctx) add({ url: a.value, start: a.vStart, end: a.vEnd, ctx, tag: t.tag, attr: a.name });
      }
    },
    onRaw: r => {
      if (r.tag === 'style') for (const c of cssRefs(html.slice(r.start, r.end))) add({ ...c, start: r.start + c.start, end: r.start + c.end, tag: 'style' });
    },
  });
  return refs.sort((a, b) => a.start - b.start);
}

// ------------------------------------------------------------------ CSS
/** Comment ranges in CSS, so refs inside them are skipped. */
function cssCommentRanges(css) {
  const out = []; const re = /\/\*[\s\S]*?(\*\/|$)/g; let m;
  while ((m = re.exec(css))) { out.push([m.index, m.index + m[0].length]); if (!m[0]) re.lastIndex++; }
  return out;
}
const inRanges = (i, ranges) => ranges.some(([a, b]) => i >= a && i < b);

/**
 * url() and @import references in CSS: { url, start, end, ctx: 'css-url'|'css-import', whole: [s, e], media }
 * start/end cover just the URL text (without quotes); `whole` covers the full url(...) or @import …; statement.
 */
export function cssRefs(css) {
  const refs = [];
  const comments = cssCommentRanges(css);
  const importRe = /@import\s+(?:url\(\s*(["']?)([^"')]*)\1\s*\)|(["'])([^"']*)\3)\s*([^;]*);?/gi;
  let m;
  const importSpans = [];
  while ((m = importRe.exec(css))) {
    if (inRanges(m.index, comments)) continue;
    const url = m[2] ?? m[4];
    const from = m[2] !== undefined ? m[0].toLowerCase().indexOf('url(') + 4 : m[0].indexOf(m[3]) + 1;
    const urlStart = m.index + m[0].indexOf(url, from);
    refs.push({ url, start: urlStart, end: urlStart + url.length, ctx: 'css-import', whole: [m.index, m.index + m[0].length], media: (m[5] || '').trim() });
    importSpans.push([m.index, m.index + m[0].length]);
  }
  const urlRe = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi;
  while ((m = urlRe.exec(css))) {
    if (inRanges(m.index, comments) || inRanges(m.index, importSpans)) continue;
    const url = m[1] ?? m[2] ?? m[3] ?? '';
    const inner = m[0].indexOf(url, 4);
    const s = m.index + (url ? inner : 4);
    refs.push({ url, start: s, end: s + url.length, ctx: 'css-url', whole: [m.index, m.index + m[0].length] });
  }
  return refs.filter(r => isLocalUrl(r.url)).sort((a, b) => a.start - b.start);
}

/** Is position `i` inside an @font-face block? (custom properties don't work there, so fonts are inlined directly) */
export function inFontFace(css, i) {
  const before = css.lastIndexOf('@font-face', i);
  if (before < 0) return false;
  const open = css.indexOf('{', before);
  if (open < 0 || open > i) return false;
  let depth = 0;
  for (let k = open; k < css.length; k++) {
    if (css[k] === '{') depth++;
    else if (css[k] === '}') { depth--; if (depth === 0) return i < k; }
  }
  return true;
}

// ------------------------------------------------------------------ JS
/** Path-like string literals in JS ("../images/x.png"). Only used to find files to copy. */
export function jsRefs(js) {
  const out = [];
  const re = /(["'`])((?:\.{1,2}\/|\/)?[\w@%.\/-]+\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|css|m?js|json|mp4|webm|mp3))\1/gi;
  let m;
  while ((m = re.exec(js))) out.push({ url: m[2], start: m.index + 1, end: m.index + 1 + m[2].length, ctx: 'js' });
  return out;
}

/** Apply [{start, end, text}] edits to a string (non-overlapping). */
export function applyEdits(src, edits) {
  const sorted = [...edits].sort((a, b) => a.start - b.start);
  let out = '', pos = 0;
  for (const e of sorted) {
    if (e.start < pos) continue;            // overlapping: keep the first
    out += src.slice(pos, e.start) + e.text;
    pos = e.end;
  }
  return out + src.slice(pos);
}

export const exists = p => { try { return fs.statSync(p).isFile(); } catch { return false; } };
export const fmtBytes = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + ' MB' : n >= 1e3 ? Math.round(n / 1e3) + ' KB' : n + ' B';
