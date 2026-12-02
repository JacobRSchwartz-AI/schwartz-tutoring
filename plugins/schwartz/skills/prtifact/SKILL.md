---
name: prtifact
description: Turn a pull request, merge request, a stack of them, a branch or a diff into a PRtifact, a one-screen review app that explains the idea of each change the way Jacob Schwartz drew on his whiteboard, with the changes that matter down the left, for each one a single sentence and then either a drawing that builds step by step or the real screens before and after, the whole window side by side with a scrubber, taken from the reviewer's own running stack, plus Take control buttons that put that stack on either side, and a chart of what changes case by case. Use when asked to review, explain, walk through or visualize a PR, MR, diff or code change, or to make a PRtifact. The skill carries its own page design and template, so use it in place of any general page-design guidance.
---

# PRtifact: a code change explained on a whiteboard

Jacob Schwartz tutored for about 3,000 hours on a shared whiteboard. A PRtifact explains a code change to a reviewer the way he explained a problem to a student: start from a real case, keep what was already there in black, draw the one new thing in one color, and write the conclusion in words at the end.

The picture is the whole point. A PRtifact shows the idea of each change and nothing else. The code is already on the pull request, so the page does not show it. A reviewer takes in one idea at a time, so the page shows one thing at a time: one sentence that sets the scene, then one step, then the next.

A PRtifact is made for a pull request that is still open: the reviewer reads it before approving, and takes anything open up on the pull request itself. On a merged one it only explains what changed.

An idea is shown one of two ways. A **drawing** shows what happens: the rule, the order, the count that the code gets wrong. **Screens** show what a person sees: the real page before the change and after it, the whole window, side by side, one action at a time, with a scrubber to move through them. Pick per entry. A change to a page wants screens; the reason behind it, if it is not obvious from the screens, wants a drawing as its own entry. A change with both gets both.

The drawing rules here are measured, not remembered. They come from a study of 4,726 of his drawings on 2,000 board pages, 970 of them from recorded sessions where the order things went on the board is known. [references/board-habits.md](references/board-habits.md) has the counts.

**How to use this skill**

- **This file (always):** what goes on the page, the steps, the rules.
- **Before you decide what to draw,** rehearse the change as a tutoring session with [scripts/session.mjs](scripts/session.mjs): a tutor who knows the change teaches it to a student who starts out confused, and what the student got stuck on decides the drawings (step 3). It uses the `tutoring` skill in this same plugin and the Claude Code CLI; nothing to install.
- **Before you draw anything,** read [references/board-habits.md](references/board-habits.md): his habits ranked by how often he used them, and which drawing fits which kind of code change.
- **Before you write the page,** read [references/page.md](references/page.md): how to fill the template and how to write a drawing in SVG.
- **The page itself** starts from [assets/template.html](assets/template.html). Copy it and replace the content. The style and the script in it are the design.
- **To put the reviewer's running stack on Before or Now,** [scripts/control.mjs](scripts/control.mjs) (Node 22 or newer, nothing to install). You use it to capture both sides; the page's Take control buttons use it afterwards.
- **For a screens entry,** [scripts/screens.mjs](scripts/screens.mjs) takes the pictures (Node 22 or newer, and Chrome or Edge; nothing to install).
- **Before you hand over a page with drawings,** run [scripts/check-drawings.mjs](scripts/check-drawings.mjs) on it: it lists overlapping words, words off the board and lines through words, and saves a picture of each entry.

## 1. What a PRtifact is

One screen that works like an app. Nothing to scroll through from top to bottom; the reviewer clicks around.

- **Top bar** (the orange band): the name of the change and one arrow button that opens it. When a helper was set up for the change (step 7), one more button on the right, **Run it locally**: one click puts the reader's own running stack on the change and opens the app there, so the page hands over the explanation and the thing itself. Nothing else.
- **Down the left,** in a white sidebar under the Schwartz Tutoring logo: first **Overview**, the description of the change, shortened; the page opens on it. Then the ideas to understand, numbered, six at most. For one pull request, that is one entry per change that matters. For a stack of pull requests, it is one entry per pull request or per thing a person does, each with its own arrow to open its request. Then Cases and Limits. Last, **Environments**: a panel that says which commit each app is on for Before and for Now, with Run Before, Run Now, Merge and Put it back, which act on the reviewer's own running stack, and the same steps written out to copy, for a machine where the helper is not running. The list folds away.
- **In the panel:** the entry you picked. On top, **one sentence** that says the scenario the picture answers. Under it the controls: Play, one step back or forward, a scrubber, the speed, and Full screen, which fills the screen with this one entry (left and right step, Esc comes back). In full screen the list on the left is covered, so two more buttons name the entry before and the entry after and go there, still in full screen (the up and down keys do the same): the reader can go down the whole list without leaving it. Then the board. There is no other text: no thread of messages, no captions under the picture, no conclusion paragraph.
- **A drawing entry** has two boards, Before on the left and Now on the right (stacked on a narrow screen). The left board starts blank and builds one step at a time; then the right one builds. What a step means is written on the board itself.
- **A screens entry** has one board: Before and Now side by side, each the whole window, each step one action on the real page (open it, type, click) with the result on both sides. A short line over the pictures says what the person does at this step. A page that did not exist before is shown alone, at full width. The reader picks how the two sides show: Side by side; One after the other, which replays all of Before and then all of Now, each at full width, on the same scrubber; or Before or Now alone, so the two can be flipped in the same spot. **Take control: Before** and **Take control: Now** put the reviewer's running stack on that side and open the same page there, so they can use it themselves.
- **On a phone:** one drawing at a time; when the Now drawing starts, the Before drawing steps aside.

Under the entries, two panels for the whole change:

- **Cases:** a chart with a row per case and the columns Before and After.
- **Limits:** what is tested, what was worked out rather than run, and what was never run against the real thing.

## 2. Steps

1. **Read the whole change first.** The description (every merge request's, in full), the diff against its target branch, the tests, the ticket or bug report behind it. Fetch first: branches move, and a request may have been merged since you last looked. Run the tests if that is safe and read-only. Do not merge, push or change the branch.
2. **Find the real case.** The customer, the order, the number from the bug report. The drawings use real numbers, never placeholders. If the page will leave the team, ask before putting a real person's name on it.
3. **Rehearse it as a tutoring session, and let the student's confusion pick the drawings.** You have read the change, so you can no longer tell what is hard about it. A student can.
   - **Write the brief** (`.prtifact/<change>/session/brief.md`): what the tutor knows. The change in plain words, the real case and its real numbers, each rule, and the places it can surprise. No code and no names from the code. Mark anything worked out rather than seen.
   - **Run** `node scripts/session.mjs session.json`. The tutor (the strongest model) gets the `tutoring` skill's method and whiteboard conventions and your brief. The student (the smallest model) gets one line about the topic and nothing else. It first writes down what it assumes, then holds those assumptions until a board breaks them, asks about every word nobody explained, and takes in one new thing at a time. They run a full session, about a dozen exchanges, ending with the student explaining it back.
   - **Read both files it writes.** `session.md` is the session. `unclear.md` is the debrief, out of character: the student says which assumptions broke, what was unclear and what exactly got it unstuck, and what it only nodded along to; the tutor says where the student got stuck, which boards did nothing, and the boards worth keeping.
   - **Use it like this.** A place the student got stuck is an entry. The board that got it unstuck is the drawing, redrawn by the rules in section 3; the question that set it up is the sentence on top. An assumption that broke is a row in the case chart. Something the student nodded along to without following needs a picture it did not get, often a screen. Something the student never needed comes off the page. A board the tutor says did nothing is not drawn.
   - **It is evidence, not a script.** The session's numbers are only as real as your brief; the page still shows only what you ran or marked as worked out. If the student sailed through, it was not confused enough or the brief told too much: say so in the limits instead of pretending it was a test. One session is one student; run a second when the first was thin. Keep the brief, both files and the cost in `.prtifact/<change>/session/`, and say in the limits that the drawings were chosen this way.
4. **Pick the entries, six at most.** Start from the session: the stuck points first. For a stack, one per pull request, or one per thing a person does when the requests are three halves of one feature. For one pull request, the changes that matter: for each candidate ask what goes back to wrong if this statement were wrong or missing. If the answer is nothing, leave it out. A change with no idea to draw (a rename, a config value) is not an entry. For each entry, decide drawing or screens: screens when the reviewer would understand it by watching someone use the page, a drawing when the reason is a rule, an order or a count that no screen shows (when a check-in is due, which payment goes first).
5. **Write each entry** in this order: a name of two to four words; the one sentence; then the steps. The sentence is a complete statement of the scenario, the way a bug report's steps to reproduce would read if squeezed into one line: who does what, on which real case, and the question the picture answers ("A $60 cart with a $15 coupon: is it over the $50 free-shipping line, or under it?"). One sentence; two only if one cannot hold it. Each step is one thing that happens, in order. Keep a board to four or five steps. The real case will not reach every change (a race, a retry, an outage). For those, use the numbers from the test that covers the change, or a small concrete setup, and say so on the board. Never invent a number and present it as real.
6. **Make every drawing stand alone.** There is no text beside it, so the words on the board carry it. A reviewer who has never seen this code has to follow it. Name each thing on the board before it does anything. Name things by what they do, never by what the code calls them: "came back", not `back_with_schwartz`. Draw the reason, not only the result: if the change works because of an order or a timing window, the window goes on the board, and an arrow connects the new piece to what it changes. End each board with a check or an X and a few words. A board that is mostly words is not done.
7. **Get the real numbers by running the real case.** Use the reviewer's own running stack, the real apps against the local copy of the database, one side and then the other:

   - **Find the stack.** Look at what is listening and how it was started (the API, the front end, any other app the change touches). If the reviewer runs the apps with file watchers (nodemon, next dev, tsc --watch), a checkout is all a switch needs. If one of the apps is not running, start it the way the reviewer would, after making it safe (below).
   - **Write `control.json`** for [scripts/control.mjs](scripts/control.mjs): each checkout with its Before commit (the target branch) and its Now commit (the change), the commands that run the change's migrations on entering Now and undo exactly those on leaving it, the addresses that must answer before a switch counts as done, and, if the reviewer wants it, the merge requests in the order they go in. Start it and switch with its `/take` link. It records the branch each checkout was on and `/restore` puts everything back.
   - **Do one side, then the other.** Switch to Before, run every plan, switch to Now, run every plan. Now's data is dropped each time Now is left, so run Now's plans in the order a day would go (the tutor acts, then the manager sees it), and re-enter Now to start clean.
   - **No mocks.** The pictures come from the real apps talking to each other. Answer a request from the plan's `mocks` only when it cannot be served at all (a payment page, an outside sign-in), and say so in the limits.
   - **Make a server safe before starting it.** Search all of its code for timers (`setInterval`, `setTimeout`, cron), work started at boot, and every outside service it can call (email, chat, payments, accounting, cloud storage). Switch the timers off (uncommitted, clearly marked, and undone at the end) and point every outside service's setting at nothing. If you cannot tell that something is off, do not start it; say so.
   - **Only a local copy.** Never point a plan or the control file at production. Leaving Now drops what its migrations added.
   - **Sign in** only with a test account or the local copy's shared test password. Never a real person's password.
   - **Take the whole window,** at a size the page lays out well in (1440 by 900 for an admin page), not a crop. One picture per step.
   - **The same actions on both sides.** Where the page does not exist Before, Before has one picture of what the address shows, and the rest of the entry is Now alone.
   - **Look at every picture.** Anything that looks off (a chart drawn wrong once, a tip that does not open, a button the click missed) is either a finding or a mistake in the plan. Find out which before it goes on the page, and say how many times you saw it.
   - Keep the control file, the plans, the pictures and the logs in `.prtifact/<change>/` beside the code, and say in the limits where they are.

   **When the change is a report or a count,** running the code may not be safe or possible. Then write read-only queries that copy the old logic and the new logic, run both on the same real data, and say in the limits that the numbers come from those queries, not from the code itself.
8. **List the cases.** Every situation where the code behaves differently after the change, and the nearby ones a reviewer will worry about that must stay the same. One row each. Write the case so it is understood without clicking anything, and say what happened before and what happens now in four words or fewer each.
9. **Write the limits:** what is tested, what is not, what was worked out from the code rather than run, and what was never run against the real thing. There are no decision buttons. Something you found that is still open (the code and the description disagree, a case nobody decided) is an open row in the case chart, with a question mark in its After cell; the reviewer takes it up on the pull request.
10. **Write the overview** from the description: what the change is, one line per pull request, the deploy order, and what the author says is still to do. Shortened, not rewritten; if the description is wrong about something you ran, say so in the limits.
11. **Fill the template** following [references/page.md](references/page.md), check it against section 6, look at it once if you can render it, and hand it over the way the person asked. If they did not say, publish it when your environment can publish a page and give the link; otherwise save the .html file and give its path. Leave the control server running if the reviewer will use Take control, and tell them what is running and how to put everything back.

## 3. The drawing rules

These hold on nearly every board. Follow them on every page.

1. **Black is the base and the working. Color means a link or a change, nothing else.** No color for decoration.
2. **The old state is not grayed out.** Before is drawn in black, at full strength. In 4,726 drawings he made the old state quieter 13 times. Gray is only for helper lines, such as a guide or a "now" marker.
3. **One new thing, one color.** Each entry gets one pen color. Everything that change adds to the drawing is that color: the new arrow, the label, the underline on the sentence.
4. **One color follows one thing** from where it first appears to everywhere it lands. This is his most common habit (42% of drawings).
5. **Green is right, red is wrong.** Those two never mean anything else. In Before, a wrong result can be red right where it happens (the second Slack post, the 40 sessions). A red slash is for a removal the reader would otherwise miss.
6. **Draw the situation, not the code.** Sessions, hours, invoices, a timer, two runs at once: the things the code acts on, with their real values. A word from the code goes on the board only after the board has said what it is. A quantity is drawn as one: hours left as a meter with the threshold line on it, a session as a bar, an hour as a block that moves. A label that only names the quantity ("balance: 0 hours") is not a drawing.
7. **The conclusion is written in words, on the board, and it goes on last.**
8. **No legend.** A color explains itself by repeating.
9. **Nothing moves until the reader asks.** A drawing starts blank. Play runs the steps of the one entry on screen, each drawn in, with a pause long enough to look. It stops at the end and offers the next entry. The small arrows and the scrubber go one step at a time.
10. **Now is drawn fresh, not edited.** His most common habit (457 drawings) is the same picture redrawn once per case with one thing changed, not the old picture marked up. So Now is a clean drawing of what happens now, in the same layout as Before (same time line, same lanes, same places), so the eye can jump between the two. What the change adds is in the pen color. What it took away is simply not there; Before, right beside it, still shows it. If the absence is the point, a short pen note sits in the empty spot ("nothing sent"). Slashes and struck values on Now are the exception, not the method.
11. **Say when an outcome was worked out, not seen.** If a result on the board comes from reading the code or from made-up times rather than from real data or a run, its words on the board say so ("worked out", "made-up times").

How a drawing is built, from the recorded sessions:

- The starting state goes on first, in black: the parts, each named.
- Then the change, in its color.
- Then the conclusion, with a check or an X.
- "Now" is the same picture drawn again for the new code: the parts that did not change on the board from the start, in black, in the same places as in Before; then, step by step, what happens now, with the new piece in the pen color; then the conclusion.
- When the code under review is new and there is no old behavior, the two boards are two cases of the new rule (a real come-back, and one it gets wrong), named with `data-labels`.

### Screens

The same habits, applied to pictures of the real page.

- **Real pictures only.** Every picture is a screenshot of the app running at that commit on the reviewer's stack. Never rebuild a screen in HTML or draw one to look like the app.
- **The whole window.** A crop hides where the thing sits on the page, and the reviewer wants to see the page they will use. Legibility comes from One after the other, one side at full width, Full screen and Take control, not from cropping.
- **One action per step, the same action on both sides.** Step 1 is the page as the person finds it. Each later step is one thing they do (type a wrong password, press Sign in, pick 50) and what each side shows right after. If one side has nothing to show for a step, say so in its place instead of leaving it blank.
- **One short line per step** (`data-do`): the action, and in a few more words what to look at ("Press Save check-in. The page now says Next Dec 1."). It is the only text besides the sentence on top.
- **At most one ring per picture,** and only where the eye would not find the thing: the pen color for what the change made, red for what is wrong, green for what already worked. Place it from the log (where a click landed, or a `rect` step), never by eye.
- **Time is a step.** If the change is about something that happens later (an alert that goes away after 10 seconds), take a picture after the wait and say how long it was.
- **Each entry says where Take control should land** (`data-open`): the address of the page it shows.

## 4. Words

- **Few.** One sentence on top of each entry. A step line is one short sentence, two at most. A Before or After cell is four words or fewer. If a paragraph is needed, the picture is wrong.
- **Plain.** Write what a person on the team would say out loud. Name things by what they do, not by what the code calls them.
- **Never** the phrase "load-bearing". No em dashes. No "robust", "seamless", "leverage", "comprehensive".
- **Say what is not tested as plainly as what is.**
- **If you, or an AI, wrote the code under review, say so on the page.** A walkthrough by the author is not a second opinion.
- **Options are listed neutrally.** Do not mark one as recommended.

## 5. The design is decided here

The template is the design: an app shell around a whiteboard, in the look of the Schwartz Tutoring admin site (the Legacy dashboard). Open Sans everywhere, the site's colors, a white sidebar with the logo and the list, the orange gradient band across the top with the name of the change and its buttons, and the panel on a white card with the site's soft shadow, pulled up over the band. Inside the panel it is his board: the site's navy stands in for his black, each entry has one pen color (blue, purple or teal), green is right and red is wrong. The lettering on a board is Open Sans at its condensed width, which takes no more room than his handwriting did; there is no handwriting font, because a reviewer took the old one for Comic Sans. It came from his boards, from the site's own design, and from his reviews of the earlier versions.

- Do not restyle it, and do not apply a general page-design skill or a house style on top of it.
- If your environment has rules for published pages, take only the technical ones (what must be in the file, what is blocked from loading). [references/page.md](references/page.md) lists the ones the template already meets.

## 6. Before you publish

- [ ] The top bar has the name of the change, one arrow that opens it, Run it locally when a helper was set up (and you pressed it once), and nothing else.
- [ ] The overview comes from the description, shortened, and names every pull request and the deploy order.
- [ ] A tutoring session was run on the change, its files are kept, and each drawing answers a place the student got stuck (or the limits say why not).
- [ ] Six entries at most, each with one sentence on top and either two boards or one screens board. No other prose in an entry.
- [ ] Every screen picture is the whole window, taken from the real apps at that commit on a local copy, with the same actions on both sides and nothing mocked that could be served. Every step has its short line.
- [ ] Each screens entry names the page Take control opens, the Environments panel lists each app's Before and Now commit, and the control file was used for the capture, so the buttons are known to work.
- [ ] Each entry has one pen color, and nothing else in its panel uses that color.
- [ ] Every drawing can be followed by someone who has never seen the code, from the board alone: each thing in it is named before it acts, and no code name appears unexplained.
- [ ] No drawing grays out the old state. Every board ends with a check or an X and a few words.
- [ ] "Now" is a clean drawing of what happens now, in Before's layout, with the new piece in the pen color, not Before covered in slashes.
- [ ] `scripts/check-drawings.mjs` reports no problems, and you looked at the pictures it saved.
- [ ] No number is presented as real unless it is. Anything worked out says so where it appears.
- [ ] Anything still open is an open row in the case chart, not a separate section.
- [ ] Every Before and After cell in the case chart has a mark and at most four words.
- [ ] The merge list, if there is one, names only requests that exist, each with the commit that was reviewed, and no branch a release is cut from.
- [ ] Every checkout is back where it was or the reviewer has been told what is still switched, what is still running and how to put it back.
- [ ] No em dashes, no "load-bearing".

## 7. What not to make

- A long page to scroll. It is one screen.
- A code view, a diff or code excerpts. The code is on the pull request.
- A thread of messages, captions or a paragraph beside the picture. One sentence on top, one short line per screen step, words on the board.
- A cropped corner of a page where the whole window would show it.
- A screen made up in HTML, a mocked API where the real one runs, or a picture of anything other than the app running on a local copy.
- Anything that moves before the reader asks for it, or that runs on into the next idea by itself.
- A drawing of what you found interesting instead of what the student could not follow.
- A drawing that uses a word it never explained.
- Boxes and arrows in six colors with a legend.
- A button that merges into main. That is done in the repository's own site.
