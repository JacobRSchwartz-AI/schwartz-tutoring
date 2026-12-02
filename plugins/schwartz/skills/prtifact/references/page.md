# Writing the page

Start from a copy of [../assets/template.html](../assets/template.html). It is one file with three parts:

1. A `<title>`, a font link and a `<style>` block. Leave them alone, except to change the title.
2. The content, between `<!-- PRTIFACT CONTENT START -->` and `<!-- PRTIFACT CONTENT END -->`. Replace all of it.
3. A `<script>` at the bottom. Leave it alone. It builds the app from what you wrote: the top bar, the list down the left, the controls, the steps of each board and Play.

You write plain sections in order. The script turns them into one screen. The page opens on the overview.

The example content in the template is a made-up change, kept small so every part is visible. Read it once before you write your own.

## 1. Title, top bar and overview

- `<title>`: two to four words that name this page, such as "Shipping PRtifact". Not a sentence.
- `<header>`: an `<h1>` with what the change does, as a short phrase, and one `<a>` to the change. The script shows the link as an arrow button beside the name; write its text as what it opens ("Open pull request #214"), which becomes the button's label for screen readers.
- For a stack of pull requests, add `data-list="The stack"` to `<header>` to rename the list on the left, and give each entry its own link with `data-href` (section 2).
- **Take control.** When a control server was set up for this change ([../scripts/control.mjs](../scripts/control.mjs)), put its address on the header: `data-control="http://localhost:4747"`, `data-key="<the key in control.json>"`, and `data-home="<the app's address to open>"`. The list on the left then ends with Environments, whose panel has Run Before, Run Now and Put it back, and every screens entry that has `data-open` gets its two Take control buttons. Add `data-merge` (no value) only when control.json lists merge requests; it adds the Merge button to that panel. The top bar also gets **Run it locally** on the right: one link that puts the stack on Now and opens `data-home`. A published page cannot tell whether the helper is running on the reader's machine, so after a click a small line beside the button points to Environments. Without `data-control` none of this shows, and the page is a plain explanation.

```html
<header data-control="http://localhost:4747" data-key="854f20f5" data-home="http://localhost:3001/dashboard" data-merge>
  <h1>Tutor Relationship Management (TRM)</h1>
  <a href="https://gitlab.com/.../merge_requests/180">Open Client merge request !180</a>
</header>
```

- **Environments** is `<section id="env" data-name="Environments">`, written last: an `<h2>`, a `<p class="sub">` saying which apps and ports this is, and a chart with the columns Piece, Before and Now and one row per app (branch and short commit) plus one for the database (what Now's migrations add). The script adds the buttons under it, each with a line saying what it does. End the section with a `<pre class="steps">`: the same thing by hand, in plain words, for a machine where the helper is not running (each app's branch, the migrations to run, the page to open, and anything that must be safe before an app is started). It is written so it can be pasted to an assistant as it stands; the script puts a Copy button under it. If you leave the section out and the header has `data-control`, the panel still appears with the buttons alone.
- **The overview** is `<section id="about" data-name="Overview">`: an `<h2>`, a `<dl>` of short rows, and a `<p class="from">` saying where it comes from. It is the description of the change, shortened: what the idea is, one row per pull request (the `<dt>` may link to it), the deploy order, what the author says is still to do. It is the first thing in the list and the panel the page opens on. Keep it to what fits without scrolling.

```html
<section id="about" data-name="Overview">
  <h2>What this change is</h2>
  <dl>
    <dt>The idea</dt><dd>Free shipping is decided on what the customer pays after the coupon.</dd>
    <dt>Deploy</dt><dd>One service, no migration.</dd>
  </dl>
  <p class="from">From the pull request's description, shortened.</p>
</section>
```

## 2. One entry

Each entry is a `<section class="change">`. For one pull request, an entry is one change that matters. For a stack, an entry is one pull request, or one thing a person does.

```html
<section class="change" data-name="Compare what they pay" data-pen="blue">
  <p class="line">A $60 cart with a $15 coupon: is it over the $50 free-shipping line, or under it?</p>
  <svg class="board" data-view="before" viewBox="0 0 640 190" role="img" aria-label="..."> ... </svg>
  <svg class="board" data-view="now" viewBox="0 0 640 190" role="img" aria-label="..."> ... </svg>
</section>
```

| Attribute | Meaning |
|---|---|
| `data-name` | The label in the list on the left, two to four words. |
| `data-pen` | This entry's color: `blue`, `purple` or `teal` (`brown`, from older pages, also draws in teal). Give neighbors different pens. Red and green are never a pen. |
| `data-labels` | The names of the two boards, as `Without it\|With it`. Leave it out to get `Before\|Now`. Use Before and Now when the old code handled this situation and got it wrong. Use other names when the code is new and the two boards are two cases of one rule ("A real come-back\|Already with another tutor"). |
| `data-href` | A link to this entry's own pull request. Use it in a stack. It shows as an arrow at the end of the controls. |

Use only the parts listed here: the sentence, and either the two boards or one screens board. There is no code on the page and no other prose in an entry.

The `p.line` is the one sentence. It heads the entry's card from the start, under the entry's name, with a bar in the entry's color beside it. It is a complete statement of the scenario the picture answers (who does what, on which real case, and the question), not a title and not the conclusion.

### The drawing, in SVG

Each drawing entry has two boards, `data-view="before"` and `data-view="now"`. They sit side by side on a wide screen and stack on a narrow one, and the steps run through the first board and then the second. The second board stays faint until its first step. Both start blank. Play draws one step, waits long enough to look, and goes on; it stops at the end of this entry and offers the next one. The two small arrows and the scrubber go one step at a time. Each new step is drawn in.

- Wrap what appears together in `<g data-step="1">`, `<g data-step="2">` and so on. Anything outside a step group is on the board from the start.
- In the "before" board put everything in steps, so it starts blank. In the "now" board, write outside any group the parts that are the same as in Before (the time line, the lanes, the names), at the same coordinates. Then draw what happens now in steps: the new piece in the pen color, nothing from Before's wrong result. Do not copy Before's ink and slash it; leave out what no longer happens, and put a short pen note where its absence matters.
- **There are no messages beside the board,** so each step's meaning is written on the board as part of that step: a few words next to the mark it adds ("quick check-in", "still due Dec 1", "worked out"). Do not write an `<ol class="says">`; the page ignores it.
- Draw the things the code acts on (sessions, hours, invoices, a timer), not the code. Name every thing before it acts. If the drawing has "A" and "B", the step that brings them in says who they are.
- The last step of each board is its conclusion: a check or an X and a few words, bottom left.
- Give each board a `role="img"` and an `aria-label` that says what the finished drawing shows.

**The canvas.** Use `viewBox="0 0 640 H"` with H between 180 and 260. The board is at most 640 px wide on the page. On a phone it is about 360 px wide, so everything is drawn at a little over half size: the 18 px lettering comes out near 10 px. Keep a drawing readable at that size: few, large words, no tables of more than three columns, and nothing in the small class that the reader has to read to follow the step.

**Classes.**

| Class | On | Result |
|---|---|---|
| (none) | `<text>` | Open Sans at its condensed width, semibold, 18 px, in the base ink (the site's navy; light in the dark theme). About 6.8 units per character on average, up to 7.8 for words with wide letters (m, w, capitals). |
| `s` | `<text>` | The same lettering, smaller, 15 px. About 5.7 units per character, up to 6.4. |
| `k` | `<path>`, `<rect>`, `<line>` | A pen stroke in the base ink, no fill. |
| `pen` | text or stroke | This entry's color. Use it for everything the change adds. |
| `red`, `green` | text or stroke | Wrong or removed, and right. |
| `gray` | text or stroke | A helper line only: a guide, a reference line, a "now" marker. Never the old state. |
| `dash` | stroke | Dashed. |

**Arrows** are a line with two short strokes for the head, as on a whiteboard. End the path with the head:

| Pointing | Path |
|---|---|
| Right | `M170 38 L468 38 m-10 -6 l10 6 l-10 6` |
| Left | `M468 38 L170 38 m10 -6 l-10 6 l10 6` |
| Down | `M100 40 L100 120 m-6 -10 l6 10 l6 -10` |
| Up | `M100 120 L100 40 m-6 10 l6 -10 l6 10` |

For a slanted or curved arrow, draw the two head strokes about 11 units long, each turned about 28 degrees from the line's direction at its end. Label what the arrow points at, so a head that is slightly off does no harm.

**Marks.**

- Check: `<path class="k green" d="M20 190 l6 9 l13 -19"/>`
- X: `<path class="k red" d="M20 170 l14 14 m0 -14 l-14 14"/>`
- Red slash through a word or an arrow: a `k red` line from just below its left end to just above its right end. Size it from the character widths above, so it does not run past the word. Use it in Now only when the reader would otherwise miss that something went away; normally Now just does not draw it.
- The conclusion of a board sits at the bottom left: the mark at x 20, its words at x 46.

**Keep it to words and lines.** Names joined by arrows, a ruled table, a time line with ticks, a bar cut in parts, two columns split by a rule. No rounded boxes around every word, no icons, no fills, no gradients.

**Check the layout.** Estimate where each text ends from the character widths above, and keep 12 units clear between any two pieces. Then run `node scripts/check-drawings.mjs page.html`: it opens every entry with all steps showing, lists words that overlap, words off the board and lines that run through words (red slashes excepted), and saves a picture of each entry. Fix, run it again, and look at the pictures.

**Curved and slanted arrows.** For a head at the end point (x, y), take the direction the line arrives from: for a curve, from its last control point to (x, y). With that angle a, the two head strokes go from (x, y) to (x − 11·cos(a − 28°), y − 11·sin(a − 28°)) and (x − 11·cos(a + 28°), y − 11·sin(a + 28°)). A slash across a curve goes at the point halfway along it: in a browser, `path.getPointAtLength(path.getTotalLength() / 2)`.

**Time lines with many labels.** Every tick label on a time line is something the reader must read, so use few ticks and the large lettering for them: only the times the steps talk about. If the dates do not fit at 18 px, the board is too wide in time; cut it to the part the change is about. To see every step at once, open the page with `#change-2-all` at the end of the address (the 2 is the number of the entry). `#about`, `#cases` and `#limits` open the whole-change panels.

### Screens, in place of the two drawings

A screens entry has one `div.screens` instead of the two boards.

```html
<section class="change" data-name="One check-in call" data-pen="teal">
  <p class="line">Before the call the campus manager opens that tutor's page and logs the check-in.</p>
  <div class="screens" data-caption="Admin, a tutor's page, signed in as the test admin" data-open="http://localhost:3001/dashboard/admin/tutors/3091/">
    <div class="shot" data-step="1" data-do="Open Tutors Analytics. Now the table has a Reconnect column.">
      <div class="pane"><img src="screens/analytics/before/1-table.png" alt="Before: the leaderboard without a Reconnect column"></div>
      <div class="pane"><img src="screens/analytics/now/1-table.png" alt="Now: the same leaderboard with a Reconnect column"></div>
    </div>
    <div class="shot" data-step="2" data-do="Press Save check-in. The page now says Next Dec 1." data-before="no such page">
      <div class="pane"><img src="screens/checkin/now/5-saved.png" alt="Now: the top of the page reads Next Dec 1, Last Nov 17">
        <span class="ring" style="left:77%; top:26%; width:7%; height:5%"></span></div>
    </div>
    <div class="shot" data-step="3" data-do="Press Copy message. Now the row says Reached out today.">
      <div class="pane"><div class="gone">the message is copied and nothing is recorded</div></div>
      <div class="pane"><img src="screens/dashboard/now/3-copied.png" alt="Now: Reached out today, in green"></div>
    </div>
  </div>
</section>
```

- One `div.shot` per step, `data-step` from 1. The entry opens on step 1, the page as found. The page shows only the current step, with the scrubber in the controls moving it. Tapping the pictures goes one step on. `#change-N-all` shows every step, one under the other, with its line.
- `data-do` on each shot is its one short line: the action, then what to look at. It shows over the pictures, numbered.
- A shot with two `div.pane` is Before on the left and Now on the right. **A shot with one `div.pane` is Now alone, at full width**; use it when the page or the control did not exist before, and say why in `data-before` ("no such page"), which shows beside the Now tag.
- `div.gone` stands in for a picture when one side has nothing to show at that step. Say in a few words why, and say if that side was not run.
- Every picture is the whole window (no `clip` in the plan). Side by side, each is half the panel, so the page offers three other ways: One after the other (every two-sided step on Before, then every step on Now, each at full width, on the same scrubber, with the side named in the step line), and Before or Now alone. Full screen, in the controls of every entry, fills the screen with the entry; the left and right keys step and Esc comes back. While it is on, two buttons in the controls go to the entry before and the entry after (as do the up and down keys), and the next entry opens in full screen too. A picture shown alone is sized to fit the window, so nothing scrolls. Write each `data-do` so it still reads when only one side is showing.
- `data-open` on `div.screens` is the address Take control opens for this entry, on the reviewer's own stack. A shot may carry its own `data-open` when it shows a different page. It only shows buttons when the header has `data-control`.
- `data-caption` on `div.screens` names the page shown and who is signed in. `data-labels="Before|Now"` renames the two sides; it defaults to the entry's labels.
- A `span.ring` marks the one thing to look at, placed in percent of the picture: `left` and `top` of its corner, `width` and `height`. It takes the entry's pen color; add `red` for what is wrong or `green` for what is right. Use one only where the eye would not find the thing. Never place it by eye: use the point the log says a click landed on, or a `{ "rect": "<the element>" }` step, which prints the `style`.
- Every `<img>` has an `alt` that says what it shows.
- Pictures are files next to the page. When publishing as a Claude artifact, send them as the artifact's supporting files at the same relative paths (`screens/desk/now/1-open.png`). Where the page must be a single file, embed each picture as a data URI instead; keep the whole page under 16 MB.

**Taking the pictures.** The screens come from [../scripts/screens.mjs](../scripts/screens.mjs), run against the reviewer's real stack, switched between the two sides by [../scripts/control.mjs](../scripts/control.mjs). Both files list everything they take in their headers. A plan for a page with no ids to click:

```json
{ "out": "checkin/now", "width": 1440, "height": 900,
  "steps": [
    { "go": "http://localhost:3001/auth/sign-in" },
    { "type": ["input[type=email]", "test.admin@example.com"] }, { "type": ["input[type=password]", "the-shared-test-password"] }, { "key": "Enter" }, { "wait": 4000 },
    { "go": "http://localhost:3001/dashboard/admin/tutors/3091/" }, { "waitText": "Students to reconnect" }, { "wait": 3000 }, { "shot": "1-top" },
    { "clickText": "Log check-in" }, { "wait": 1500 }, { "shot": "2-form" },
    { "clickText": "Save check-in" }, { "wait": 4000 }, { "shot": "3-saved" } ] }
```

Write one plan per entry and side, the same actions on both, and run Before's plans, switch, then Now's. Read every `log.txt`: it says what each click landed on, which is often the whole story, and it gives you ring positions. `shots.json` records the address each picture was taken at, for `data-open`.

**The control file.** One per change, in `.prtifact/<change>/control.json`:

```json
{ "name": "Tutor CRM", "port": 4747, "key": "854f20f53ef00bec", "serve": ".",
  "repos": [
    { "name": "API", "dir": "C:/code/api", "before": "origin/dev", "now": "origin/tutor-crm-api",
      "leaveNow": ["npx knex migrate:down 20261118000000_add_tutor_check_ins.ts --knexfile src/knexfile.ts"],
      "enterBefore": ["npx knex migrate:latest --knexfile src/knexfile.ts"],
      "enterNow": ["npx knex migrate:latest --knexfile src/knexfile.ts"] },
    { "name": "Client", "dir": "C:/code/client", "before": "origin/dev", "now": "origin/tutor-crm-client", "generated": ["tsconfig.tsbuildinfo"] }
  ],
  "wait": ["http://localhost:3000/api/", "http://localhost:3001/"],
  "allow": ["http://localhost:3001"],
  "merge": [ { "name": "API", "dir": "C:/code/api", "mr": 323, "into": "dev", "sha": "<the Now commit>", "then": { "from": "dev", "to": "main", "title": "Tutor CRM API" } } ] }
```

- `leaveNow` undoes exactly the migrations the change adds, newest first, by name. It runs on Now's code, before any checkout, because only Now's code knows how. Name them; do not roll back "the last batch".
- `generated` lists tracked files a dev server keeps rewriting (a build cache). Those, and nothing else, are reset so git can switch. If git still refuses, the reviewer has real changes there: stop and tell them.
- `merge` is optional and only for requests that already exist. Each names the branch it goes into and the commit that was reviewed; the server refuses if the request has moved on, is a draft, has conflicts, or targets a main branch. `then` is the next request to open (dev into main); the server opens it and links to it and never merges it.
- Start it with `node control.mjs control.json` and leave it running if the reviewer will use Take control. `/restore` puts every checkout back on the branch it was on.
- `signIn` is optional: `{ "url": "http://localhost:3000/api/auth/login", "body": { "username": "...", "password": "..." } }`, the local app's own sign-in request for a test account of the local copy (the seed's admin, or the reviewer's own development account with the shared test password). With it, every `/take` that opens a page signs the browser in as that account first, so the reviewer lands on the screen. Use the same host name the app's pages use (`localhost`, not `127.0.0.1`), because the cookie belongs to the host. The helper refuses any address that is not on this machine. Never a real password, and never put the account on the page: it stays in `control.json`.
- Several walkthroughs can share one machine. Only one holds it at a time, written in `~/.prtifact/holder.json`. Taking over from another page runs that page's `leaveNow` first (read from its control file, so do not move or delete a walkthrough's folder while it holds the machine), then this page's own steps. So write `leaveNow` to undo everything `enterNow` added, and expect local test data in the change's own tables to be gone after a switch away and back.

## 3. The case chart

This goes in `<section id="cases" data-name="Cases">`. In the template the order is: the header, the overview, the cases, then `<section id="changes">` holding the entries, then the limits. The list on the left always shows the entries first and the cases and limits under them, whatever the order in the file.

```html
<table class="chart">
  <thead><tr><th>Case</th><th>Before</th><th>After</th></tr></thead>
  <tbody>
    <tr class="changed"><td>$60 cart with a $15 coupon (order 88213)</td><td class="no">free shipping</td><td class="yes">pays $5.99</td></tr>
    <tr class="same"><td>$60 cart, no coupon</td><td class="yes">free shipping</td><td class="yes">free shipping</td></tr>
  </tbody>
</table>
```

- Row class: `changed` when the behavior differs after the change, `same` when it does not. Changed rows show their marks in red and green. Same rows stay gray-black, because black means unchanged.
- Cell class: `yes` (right, a check), `no` (wrong, an X), `ask` (open, a question mark), `none` (does not apply, a dash). The script draws the mark. Write only the words, four or fewer.
- Write the case itself in full, including the real numbers, so the row is understood by reading it. Nothing in the chart is clickable.
- Put changed rows first, then the rows that stay the same, then the open ones. An open row is a `changed` row whose After cell is `ask`.

## 4. Limits

This goes in `<section id="limits" data-name="Limits">`, last.

```html
<section id="limits" data-name="Limits">
  <h2>Limits</h2>
  <div class="cols">
    <div class="scroll"><table class="chart"> ... columns Piece and Tested ... </table></div>
    <ul class="limits"><li>Never run against the live checkout.</li></ul>
  </div>
</section>
```

- A chart of each piece and how it was checked: `yes` with the number of tests, or with "run by hand", "seen in real data" or "worked out from the code" when that is what happened; `no` with "not checked". Mark its rows `changed` so the marks show in color.
- Then a short list: what the change was never run against, what was mocked or made up, and what is still to do by hand. If the author of the code made the page, say so here.
- There are no decision buttons. What is still open is an open row in the case chart.

## 5. The technical rules the template already meets

These are requirements for a page published as a Claude artifact. The template meets them. Keep it that way when you edit the content.

- The file has no `<!doctype>`, `<html>`, `<head>` or `<body>` tags. It starts with `<title>`.
- Fonts load from Google Fonts only. Nothing else loads from another site: no script, no image, no stylesheet. Screen pictures are the page's own supporting files or data URIs, never links to another site.
- A published page cannot load or frame anything on the reviewer's machine, so the running app is never embedded in it. Take control is a plain link that opens a new tab on `localhost`; the switching happens there.
- Every color is a variable defined on `:root`, with a dark set under `prefers-color-scheme: dark` and `[data-theme="dark"]`. Do not write a literal color in the content.
- The page is one screen high. The list on the left and the panel each scroll by themselves if they need to; the page does not, and nothing scrolls sideways.
- Nothing moves until the reader presses Play or an arrow.

Outside Claude, the file opens in any browser as it is. With `"serve": "."` in the control file, the control server also serves the page at its own address.
