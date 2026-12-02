#!/usr/bin/env node
// Take control: put the reviewer's own running local stack on one side of a change (Before or Now) and
// open the app there. A PRtifact's "Take control" buttons link to this little server. No packages needed.
//
//   node control.mjs control.json
//
// It assumes the reviewer already runs the apps the usual way, with file watchers (nodemon, next dev,
// tsc --watch), on their usual ports. Switching a side is then only: undo the change's migrations if
// leaving Now, fetch, check out the other commit in each checkout, install packages if the lock file
// changed, run that side's commands (migrate), wait until the apps answer again, and send the browser to
// the page. It does not start an app that is not running: it says which one it is waiting for.
//
// control.json:
// {
//   "name": "Tutor CRM",                    shown on the switching page
//   "port": 4747,                            this server, on 127.0.0.1 only
//   "key": "any-random-string",             must come back as ?k= on every link that changes anything
//   "serve": ".",                            optional: a folder (relative to this file) whose page.html is
//                                            served at /, so the PRtifact also opens from this server
//   "repos": [
//     { "name": "API", "dir": "C:/code/api",
//       "before": "origin/dev", "now": "origin/my-branch",       commits; checked out detached
//       "generated": ["tsconfig.tsbuildinfo"],                    tracked files a dev server rewrites; reset before a switch
//       "install": "npm install",                                 optional: run after a switch (or putting it back) that changed "lock"
//       "lock": "package-lock.json",                              the file that says packages changed (this is the default)
//       "leaveNow":    ["npx knex migrate:down 20260101_add_x.ts"],   run on Now's code before leaving it
//       "enterBefore": ["npx knex migrate:latest"],                   run after checking out Before
//       "enterNow":    ["npx knex migrate:latest"] }                  run after checking out Now
//   ],
//   "wait": ["http://localhost:3000/health", "http://localhost:3001/"],   must answer before the browser is sent on
//   "allow": ["http://localhost:3001", "http://localhost:3002"],          the only places "to" may point
//   "fetch": true,                           fetch each checkout's origin before a switch, so a branch this machine
//                                            has never seen is there to check out (the default; false to skip)
//   "signIn": { "url": "http://localhost:3000/api/auth/login",            optional: after a switch, sign the browser in to the local app
//               "body": { "username": "test.admin@example.com", "password": "the-shared-test-password" } },
//                                            as a test account, so the page opens signed in. Only an app on this machine
//                                            (localhost), only a test account of the local copy, never a real password.
//   "merge": [                               optional: the merge requests, in the order they must go in (GitLab, via glab)
//     { "name": "API", "dir": "C:/code/api", "mr": 323, "into": "dev", "sha": "<the commit this page reviewed>",
//       "then": { "from": "dev", "to": "main", "title": "Tutor CRM API" } }   the next request to open, never merged here
//   ]
// }
//
// Links:
//   /take?side=now&to=http://localhost:3001/some/page&k=KEY     switch if needed, then open the page
//   /signin?to=http://localhost:3001/some/page&k=KEY            sign in as the file's test account, then open the page (/take ends here)
//   /restore?k=KEY                                              undo Now's migrations, go back to the branches found at the start
//   /merge?k=KEY                                                show the merge requests as they are right now, with one button
//   /status                                                     which side each checkout is on, and which walkthrough holds the machine
//
// One machine, several walkthroughs: only one of them holds the checkouts and the database at a time. Who holds
// them is written in one file for the whole machine (~/.prtifact/holder.json, or PRTIFACT_HOLDER), with the
// branches that were checked out before any walkthrough took over. Taking over from another walkthrough first
// undoes that one's change (its leaveNow commands, read from its own control file, run on its own code), then
// goes on as usual. Put it back undoes whichever walkthrough holds the machine and returns to those first branches.
//
// Rules it keeps: it never commits, pushes or stashes, and it discards nothing except the files a repo lists
// as "generated". If a checkout has other changes that block the switch, git refuses and the page shows
// git's message. Only commits named in the file are
// ever checked out (fetching brings them in; it changes no checkout). Run it only against a local copy of the database: leaveNow drops what Now added.
// Merging: only a merge request that already exists and is open, only into the branch the file names, only
// if its head is still the reviewed commit, and never into main, master or a production branch. The button
// is on this server's own page (a POST), so a link alone cannot merge anything. After the last merge it
// opens the "then" requests (dev into main) and links to them; merging those stays in GitLab.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, statSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname, join, extname, normalize, basename } from 'node:path';
import { homedir } from 'node:os';

const configPath = resolve(process.argv[2] || 'control.json');
if (!existsSync(configPath)) { console.error('usage: node control.mjs control.json'); process.exit(2); }
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const base = dirname(configPath), statePath = join(base, '.control-state.json');
const port = config.port || 4747, repos = config.repos || [];
const allow = config.allow || [];

// ---- who holds this machine: one record for every walkthrough on it ----
const holderPath = resolve(process.env.PRTIFACT_HOLDER || join(homedir(), '.prtifact', 'holder.json'));
const key = (dir) => { const d = resolve(dir).replace(/\\/g, '/'); return process.platform === 'win32' ? d.toLowerCase() : d; };
const mine = (holder) => !!holder && key(holder.config) === key(configPath);
function writeHolder(holder) { mkdirSync(dirname(holderPath), { recursive: true }); writeFileSync(holderPath, JSON.stringify(holder, null, 1)); }
function clearHolder() { rmSync(holderPath, { force: true }); }
// read fresh every time: another walkthrough's helper may have taken over since the last click
function readHolder() {
  if (existsSync(holderPath)) { try { return JSON.parse(readFileSync(holderPath, 'utf8')); } catch { return null; } }
  // a helper from before v3.5.0 kept its own record beside the control file: carry it over once
  if (existsSync(statePath)) {
    let old = null;
    try { old = JSON.parse(readFileSync(statePath, 'utf8')); } catch { /* unreadable: nothing to carry */ }
    if (old && old.side) {
      const original = {};
      for (const repo of repos) { if (old.original && old.original[repo.name]) { original[key(repo.dir)] = old.original[repo.name]; } }
      const holder = { config: configPath, name: config.name || basename(base), port, side: old.side, original };
      writeHolder(holder); rmSync(statePath, { force: true });
      return holder;
    }
  }
  return null;
}

function run(command, cwd) {
  return new Promise((done) => {
    const child = spawn(command, { cwd, shell: true, windowsHide: true });
    let out = '', stdout = '';
    child.stdout.on('data', (c) => { out += c; stdout += c; }); child.stderr.on('data', (c) => { out += c; });
    child.on('close', (code) => done({ code, out: out.trim(), stdout }));
    child.on('error', (error) => done({ code: 1, out: String(error) }));
  });
}
const git = (repo, args) => run(`git ${args}`, repo.dir);
async function head(repo) { return (await git(repo, 'rev-parse HEAD')).out; }
async function shaOf(repo, ref) { return (await git(repo, `rev-parse --verify --quiet "${ref}^{commit}"`)).out; }
async function branchOf(repo) {
  const b = await git(repo, 'symbolic-ref --quiet --short HEAD');
  return b.code === 0 ? b.out : await head(repo);
}
// which side the checkouts are on right now, read from git, not remembered
async function sideNow() {
  let before = 0, now = 0;
  for (const repo of repos) {
    const at = await head(repo);
    if (!at) { continue; } // git could not answer: neither side
    if (at === await shaOf(repo, repo.now)) { now++; } else if (at === await shaOf(repo, repo.before)) { before++; }
  }
  return now === repos.length ? 'now' : before === repos.length ? 'before' : 'mixed';
}
async function answers(url) {
  try { const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(4000) }); return r.status < 500; } catch { return false; }
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const allowed = (to) => allow.some((a) => to === a || to.startsWith(a + '/'));
// Sign in to the local app as the file's test account and hand back the cookies it set. The helper and the app are
// both on localhost, and a cookie belongs to the host whatever the port, so the browser can take them from here.
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
async function signInCookies() {
  const at = new URL(config.signIn.url);
  if (!LOCAL.test(at.hostname)) { throw new Error(`signIn only signs in to an app on this machine (localhost). ${at.hostname} is somewhere else.`); }
  let r;
  try { r = await fetch(at, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config.signIn.body || {}), redirect: 'manual', signal: AbortSignal.timeout(15000) }); }
  catch { throw new Error(`Nothing answered at ${at.origin}${at.pathname}.`); }
  const cookies = r.headers.getSetCookie();
  if (r.status >= 400) { throw new Error(`The app refused the test account (it answered ${r.status}).`); }
  if (!cookies.length) { throw new Error(`The app answered ${r.status} but set no cookie, so there is nothing to sign the browser in with.`); }
  return cookies;
}

let busy = Promise.resolve();
// one switch at a time; `say` writes a line to the page as it happens
function locked(work) { const next = busy.then(work, work); busy = next.catch(() => {}); return next; }

async function runAll(repo, commands, say) {
  for (const command of commands || []) {
    say(`${repo.name}: ${command}`);
    const r = await run(command, repo.dir);
    if (r.code !== 0) { throw new Error(`${repo.name}: "${command}" failed\n${r.out.slice(-1500)}`); }
  }
}
// a dev server keeps rewriting some tracked build files; those, and only those, are reset so git can switch
async function resetGenerated(repo) {
  for (const file of repo.generated || []) { await git(repo, `checkout -- "${file}"`); }
}
// packages: only when the lock file differs between where the checkout was and where it is now
async function installIfChanged(repo, was, say) {
  if (!repo.install || !was) { return; }
  const r = await git(repo, `diff --quiet ${was} HEAD -- "${repo.lock || 'package-lock.json'}"`);
  if (r.code === 1) { await runAll(repo, [repo.install], say); }
}
// bring in what the remote has, so "origin/some-branch" is there (and current) on a machine that never saw it
async function fetchAll(say) {
  if (config.fetch === false) { return; }
  for (const repo of repos) {
    say(`${repo.name}: fetch`);
    const r = await git(repo, 'fetch --quiet origin');
    if (r.code !== 0) { say(`${repo.name}: could not fetch, going on with what is here (${r.out.split('\n')[0].slice(0, 160)})`); }
  }
}
// undo another walkthrough's change, so this one starts from a database and checkouts nothing else has touched
async function release(holder, say) {
  say(`${holder.name || 'Another walkthrough'} holds this machine. Undoing it first.`);
  if (holder.side !== 'now') { return; }
  let other;
  try { other = JSON.parse(readFileSync(holder.config, 'utf8')); }
  catch { throw new Error(`${holder.name} holds this machine, but its control file is gone (${holder.config}), so what it added cannot be undone from here. Put the checkouts and the database back by hand, then delete ${holderPath}.`); }
  for (const repo of other.repos || []) {
    if (!(repo.leaveNow || []).length) { continue; }
    // its commands only work on its own code
    if (await head(repo) !== await shaOf(repo, repo.now)) {
      throw new Error(`${holder.name} added things to the database, and ${repo.name} is no longer on its commit (${repo.now}), so they cannot be undone from here. Check out ${repo.now} in ${repo.dir} and open this link again.`);
    }
    await runAll(repo, repo.leaveNow, say);
  }
}
async function switchTo(side, say) {
  await fetchAll(say);
  let holder = readHolder();
  const original = holder ? { ...holder.original } : {};
  if (holder && !mine(holder)) {
    await release(holder, say);
    // its change is undone; the first branches stay on record under this walkthrough from here on
    holder = { config: configPath, name: config.name || basename(base), port, side: null, original };
    writeHolder(holder);
  }
  // the branch each checkout was on before any walkthrough touched it; kept until Put it back
  for (const repo of repos) { if (!(key(repo.dir) in original)) { original[key(repo.dir)] = await branchOf(repo); } }
  holder = { config: configPath, name: config.name || basename(base), port, side: holder ? holder.side : null, original };
  writeHolder(holder);
  const from = await sideNow();
  if (from === side && holder.side === side) { say(`Already on ${side === 'now' ? 'Now' : 'Before'}.`); }
  else {
    if (from === side) { say(`The checkouts are on ${side === 'now' ? 'Now' : 'Before'} already. Running its setup, which has not finished here yet.`); }
    else {
      // only Now's code knows how to undo Now's migrations, so that happens before any checkout
      if (holder.side === 'now' || from === 'now') { for (const repo of repos) { await runAll(repo, repo.leaveNow, say); } }
      holder.side = null; writeHolder(holder);
      for (const repo of repos) {
        const ref = side === 'now' ? repo.now : repo.before;
        say(`${repo.name}: check out ${ref}`);
        await resetGenerated(repo);
        const was = await head(repo);
        const r = await git(repo, `switch --detach "${ref}"`);
        if (r.code !== 0) { throw new Error(`${repo.name}: git would not switch to ${ref}\n${r.out.slice(-1500)}`); }
        await installIfChanged(repo, was, say);
      }
    }
    for (const repo of repos) { await runAll(repo, side === 'now' ? repo.enterNow : repo.enterBefore, say); }
    holder.side = side; writeHolder(holder);
    await sleep(2500); // give the file watchers a moment to notice and restart
  }
  for (const url of config.wait || []) {
    say(`Waiting for ${url}`);
    let up = false, told = false;
    for (const start = Date.now(), end = start + 120000; Date.now() < end && !up; ) {
      up = await answers(url);
      if (!up && !told && Date.now() - start > 12000) { told = true; say(`Still nothing at ${url}. If that app is not running, start it now the way you usually do; this goes on when it answers.`); }
      if (!up) { await sleep(1500); }
    }
    if (!up) { throw new Error(`${url} did not answer in 2 minutes. Is that app running?`); }
  }
}
async function restore(say) {
  const holder = readHolder();
  if (!holder) { say('No walkthrough holds this machine. Nothing to put back.'); return; }
  let theirs = [];
  if (mine(holder)) {
    if (holder.side === 'now' || await sideNow() === 'now') { for (const repo of repos) { await runAll(repo, repo.leaveNow, say); } }
  } else {
    await release(holder, say);
    try { theirs = JSON.parse(readFileSync(holder.config, 'utf8')).repos || []; } catch { /* release already coped with a missing file */ }
  }
  holder.side = null; writeHolder(holder);
  for (const [dir, to] of Object.entries(holder.original || {})) {
    const repo = [...repos, ...theirs].find((r) => key(r.dir) === dir) || { name: basename(dir), dir };
    say(`${repo.name}: back to ${to}`);
    await resetGenerated(repo);
    const was = await head(repo);
    const r = await git(repo, /^[0-9a-f]{40}$/.test(to) ? `switch --detach ${to}` : `switch "${to}"`);
    if (r.code !== 0) { throw new Error(`${repo.name}: git would not switch back to ${to}\n${r.out.slice(-1500)}`); }
    await installIfChanged(repo, was, say);
    await runAll(repo, repo.afterRestore, say);
  }
  clearHolder();
}

// ---- merging: only what the file lists, only into the branch it names, never into a main branch ----
const steps = config.merge || [];
const NEVER = /^(main|master|prod|production|release)([-_/].*)?$/i;
async function glabJson(step, args) {
  const r = await run(`glab ${args} -F json`, step.dir);
  if (r.code !== 0) { throw new Error(`${step.name}: glab ${args} failed\n${r.out.slice(-800)}`); }
  return firstJson(r.stdout || r.out, `${step.name}: glab ${args}`);
}
// glab sometimes prints a notice (a new version, a warning) before or after its JSON: read only the JSON value
function firstJson(text, what) {
  const start = text.search(/[[{]/);
  if (start < 0) { throw new Error(`${what} printed no JSON\n${text.slice(0, 400)}`); }
  let depth = 0, inString = false, escaped = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) { if (escaped) { escaped = false; } else if (c === '\\') { escaped = true; } else if (c === '"') { inString = false; } continue; }
    if (c === '"') { inString = true; } else if (c === '{' || c === '[') { depth++; } else if (c === '}' || c === ']') { depth--; if (depth === 0) { return JSON.parse(text.slice(start, i + 1)); } }
  }
  throw new Error(`${what} printed JSON that does not end\n${text.slice(start, start + 400)}`);
}
const viewMr = (step) => glabJson(step, `mr view ${Number(step.mr)}`);
// why this request must not be merged from here, or null
function blocked(step, mr) {
  if (mr.state === 'merged') { return null; }
  if (mr.state !== 'opened') { return `!${step.mr} is ${mr.state}, not open.`; }
  if (mr.target_branch !== step.into) { return `!${step.mr} targets ${mr.target_branch}, but this page reviewed a merge into ${step.into}.`; }
  if (NEVER.test(mr.target_branch) || NEVER.test(step.into)) { return `!${step.mr} targets ${mr.target_branch}. Merging into a main branch is done in GitLab, not here.`; }
  if (step.sha && mr.sha !== step.sha) { return `!${step.mr} has new commits since this page was made (${String(mr.sha).slice(0, 8)}, reviewed ${step.sha.slice(0, 8)}).`; }
  if (mr.draft || mr.work_in_progress) { return `!${step.mr} is still a draft.`; }
  if (mr.has_conflicts) { return `!${step.mr} has conflicts.`; }
  return null;
}
async function mergeAll(say) {
  for (const step of steps) {
    let mr = await viewMr(step);
    if (mr.state === 'merged') { say(`${step.name} !${step.mr}: already merged into ${mr.target_branch}`); continue; }
    const why = blocked(step, mr);
    if (why) { throw new Error(why); }
    say(`${step.name} !${step.mr}: merging ${mr.source_branch} into ${mr.target_branch}`);
    const r = await run(`glab mr merge ${Number(step.mr)} --yes${step.sha ? ` --sha ${step.sha}` : ''}`, step.dir);
    if (r.code !== 0) { throw new Error(`${step.name}: the merge of !${step.mr} failed\n${r.out.slice(-800)}`); }
    for (const end = Date.now() + 45000; Date.now() < end && mr.state !== 'merged'; ) { await sleep(3000); mr = await viewMr(step); }
    if (mr.state !== 'merged') { throw new Error(`${step.name} !${step.mr} is not merged yet (GitLab says: ${mr.detailed_merge_status}). It may be waiting for its pipeline. The later ones were not touched; open this page again when it is in.`); }
    say(`${step.name} !${step.mr}: merged`);
  }
  const opened = [];
  for (const step of steps) {
    const then = step.then;
    if (!then) { continue; }
    const have = await glabJson(step, `mr list --source-branch "${then.from}" --target-branch "${then.to}"`);
    if (have.length) { say(`${step.name}: ${then.from} into ${then.to} is already open as !${have[0].iid}`); opened.push({ name: step.name, url: have[0].web_url }); continue; }
    say(`${step.name}: opening ${then.from} into ${then.to} (not merging it)`);
    const body = (then.description || `${then.title || step.name}. Reviewed on dev; see !${step.mr}.`).replace(/"/g, "'");
    const r = await run(`glab mr create --source-branch "${then.from}" --target-branch "${then.to}" --title "${(then.title || step.name).replace(/"/g, "'")}" --description "${body}" --yes`, step.dir);
    if (r.code !== 0) { throw new Error(`${step.name}: could not open ${then.from} into ${then.to}\n${r.out.slice(-800)}`); }
    const link = (r.out.match(/https?:\/\/\S+merge_requests\/\d+/) || [''])[0];
    opened.push({ name: step.name, url: link || `${then.from} into ${then.to}` });
  }
  return opened;
}

const STYLE ='<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font:16px/1.5 system-ui,sans-serif;margin:32px auto;max-width:720px;padding:0 16px;color:#17181a;background:#fdfdfb}h1{font-size:22px}li{margin:2px 0}pre{white-space:pre-wrap;background:#f3f3ee;padding:10px;border:1px solid #d6d6cf}.bad{color:#b3261e}a{color:#1c5fd6}@media(prefers-color-scheme:dark){body{background:#15181d;color:#ece8df}pre{background:#1d2128;border-color:#383d46}a{color:#74abff}.bad{color:#ff7d69}}</style>';
const TYPES = { '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  const keyed = !config.key || url.searchParams.get('k') === config.key;
  if (url.pathname === '/status') {
    const rows = [];
    for (const repo of repos) { rows.push({ name: repo.name, at: await branchOf(repo), before: repo.before, now: repo.now }); }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    const holder = readHolder();
    res.end(JSON.stringify({ name: config.name, side: await sideNow(), holder: holder ? holder.name : null, holds: mine(holder), repos: rows }, null, 1)); return;
  }
  if (url.pathname === '/take' || url.pathname === '/restore') {
    const side = url.searchParams.get('side'), to = url.searchParams.get('to') || '';
    const taking = url.pathname === '/take';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    const title = taking ? `${config.name || 'This change'}: ${side === 'now' ? 'Now' : 'Before'}` : `${config.name || 'This change'}: putting it back`;
    res.write(`<title>${esc(title)}</title>${STYLE}<h1>${esc(title)}</h1><ul>`);
    const say = (line) => { console.log(line); res.write(`<li>${esc(line)}</li>\n`); };
    try {
      if (!keyed) { throw new Error('This link has no key, or the wrong one. Open it from the PRtifact page.'); }
      if (taking && side !== 'now' && side !== 'before') { throw new Error('side must be before or now'); }
      if (taking && to && !allowed(to)) { throw new Error(`Not a page this file allows: ${to}`); }
      await locked(() => (taking ? switchTo(side, say) : restore(say)));
      if (taking) {
        const names = repos.map((r) => `${r.name} on ${side === 'now' ? r.now : r.before}`).join(', ');
        // with a test account in the file, go by way of /signin so the page opens signed in
        const next = to && config.signIn ? `/signin?to=${encodeURIComponent(to)}${config.key ? '&k=' + encodeURIComponent(config.key) : ''}` : to;
        res.end(`</ul><p>Ready: ${esc(names)}.</p>` + (to ? `<p>${config.signIn ? 'Signing in as the test account and opening' : 'Opening'} <a href="${esc(next)}">${esc(to)}</a></p><script>location.replace(${JSON.stringify(next)})</script>` : ''));
      } else { res.end('</ul><p>Every checkout is back on the branch it was on before any walkthrough took over, and what the walkthrough added to the database is undone.</p>'); }
    } catch (error) {
      console.error(error.message);
      res.end(`</ul><p class="bad">Stopped. Nothing further was changed.</p><pre>${esc(error.message)}</pre>`);
    }
    return;
  }
  if (url.pathname === '/signin') {
    const to = url.searchParams.get('to') || '';
    const title = `${config.name || 'This change'}: signing in`;
    try {
      if (!keyed) { throw new Error('This link has no key, or the wrong one. Open it from the PRtifact page.'); }
      if (!config.signIn || !config.signIn.url) { throw new Error('This control file names no test account to sign in as.'); }
      if (!to || !allowed(to)) { throw new Error(`Not a page this file allows: ${to}`); }
      const cookies = await signInCookies();
      res.writeHead(302, { Location: to, 'Set-Cookie': cookies, 'Cache-Control': 'no-store' }); res.end();
    } catch (error) {
      console.error(error.message);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(`<title>${esc(title)}</title>${STYLE}<h1>${esc(title)}</h1><p class="bad">Could not sign in for you.</p><pre>${esc(error.message)}</pre>`
        + (to && allowed(to) ? `<p>The app is on the change all the same: <a href="${esc(to)}">open the page</a> and sign in there.</p>` : ''));
    }
    return;
  }
  if (url.pathname === '/merge') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    const title = `${config.name || 'This change'}: merge`;
    res.write(`<title>${esc(title)}</title>${STYLE}<h1>${esc(title)}</h1>`);
    try {
      if (!keyed) { throw new Error('This link has no key, or the wrong one. Open it from the PRtifact page.'); }
      if (!steps.length) { throw new Error('This control file lists no merge requests.'); }
      if (req.method === 'POST') {
        res.write('<ul>');
        const say = (line) => { console.log(line); res.write(`<li>${esc(line)}</li>\n`); };
        const opened = await locked(() => mergeAll(say));
        res.end('</ul><p>Done. Nothing was merged into main. The next requests, to merge in GitLab when you are ready:</p><ul>'
          + opened.map((o) => `<li>${esc(o.name)}: <a href="${esc(o.url)}">${esc(o.url)}</a></li>`).join('') + '</ul>');
        return;
      }
      const rows = [];
      for (const step of steps) { rows.push({ step, mr: await viewMr(step), why: null }); }
      rows.forEach((r) => { r.why = blocked(r.step, r.mr); });
      res.write('<ol>' + rows.map((r) => `<li><a href="${esc(r.mr.web_url)}">${esc(r.step.name)} !${r.step.mr}</a>: ${esc(r.mr.title)}<br>`
        + `${esc(r.mr.source_branch)} into <b>${esc(r.mr.target_branch)}</b>, ${esc(r.mr.state)}, ${esc(r.mr.detailed_merge_status || '')}`
        + `${r.mr.head_pipeline ? ', pipeline ' + esc(r.mr.head_pipeline.status) : ', no pipeline'}`
        + `${r.why ? `<br><span class="bad">${esc(r.why)}</span>` : ''}</li>`).join('') + '</ol>');
      const stop = rows.find((r) => r.why);
      if (stop) { res.end('<p class="bad">Not offering the merge until that is sorted out.</p>'); return; }
      const left = rows.filter((r) => r.mr.state === 'opened').length;
      res.end(`<p>${left ? `This merges the ${left} open request${left === 1 ? '' : 's'} above, in that order, each into the branch shown.` : 'All of these are already merged.'} `
        + 'Then it opens the requests into main and links to them. It never merges into main.</p>'
        + `<form method="post" action="/merge?k=${encodeURIComponent(config.key || '')}"><button style="font:inherit;padding:8px 16px">${left ? 'Merge these, in order' : 'Open the requests into main'}</button></form>`);
    } catch (error) {
      console.error(error.message);
      res.end(`<p class="bad">Stopped. Nothing further was changed.</p><pre>${esc(error.message)}</pre>`);
    }
    return;
  }
  if (config.serve) {
    const root = resolve(base, config.serve);
    const file = normalize(join(root, decodeURIComponent(url.pathname === '/' ? '/page.html' : url.pathname)));
    if (file.startsWith(root) && existsSync(file) && statSync(file).isFile()) {
      res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(readFileSync(file)); return;
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
});
readHolder(); // carries over a record from before v3.5.0, if this walkthrough held the machine
server.listen(port, '127.0.0.1', () => console.log(`Take control for "${config.name || ''}" on http://localhost:${port}/  (${repos.map((r) => r.name).join(', ')})`));
