# Changelog

## v3.6.0 (2026-12-01)
Run it locally opens the app signed in.
- A control file can name a test account (`signIn`: the local app's own sign-in address and the body it expects). After a switch, the helper signs in as that account and hands the browser the app's cookie on the way to the page, so Run it locally and Take control land on the screen and not on the sign-in form. Whoever was signed in before is replaced; signing in as someone else afterwards works as always.
- Only an app on this machine: the helper refuses a `signIn` address that is not localhost. Only a test account of the local copy, never a real password. The account lives in the control file on the reviewer's machine and is never put on the page.
- If the sign-in does not work, the page says so and links to the app, which is on the change all the same.

## v3.5.0 (2026-12-01)
One machine, several walkthroughs.
- Two pages can now take the same machine from each other. scripts/control.mjs keeps one record for the whole machine of which walkthrough holds the checkouts and the database (`~/.prtifact/holder.json`). Run it locally on a second page first undoes the first page's change, with that page's own undo commands on that page's own code, then puts the machine on its own. Before this, the second page checked out its branch on top of the first page's database changes and its migrations failed.
- Put it back works from any page: it undoes whichever walkthrough holds the machine and returns every checkout to the branch it was on before any walkthrough took over.
- A setup step that failed halfway is run again on the next click. It used to answer "Already on Now" and skip it, because the checkouts were already there.
- `/status` also says which walkthrough holds the machine.

## v3.4.0 (2026-12-01)
The site's own look.
- A page now looks like one more screen of the Schwartz Tutoring admin site (the Legacy dashboard): Open Sans everywhere, the site's colors, a white sidebar with the pencil logo and the list, the orange gradient band across the top with the name of the change and Run it locally, and each panel on a white card with the site's soft shadow, pulled up over the band. Primary buttons are orange, the rest are the site's white buttons. Light and dark themes both follow the site's palette.
- No handwriting font anywhere. A reviewer took the old one for Comic Sans. The lettering on a board is Open Sans at its condensed width, which takes no more room than the handwriting did, so drawings made for the old look still fit.
- The drawings keep their pens: the site's navy for the base, one pen color per entry, green for right, red for wrong. The pens are retuned to sit with the site's colors and stay readable in both themes; the third pen is teal (`data-pen="teal"`, and `brown` still works and draws in teal).
- On a laptop of 1366 pixels the Before and Now drawings sit side by side.

## v3.3.0 (2026-11-30)
Run it locally.
- The top bar has one more button when a helper was set up for the change: Run it locally. One click puts the reader's own running stack on the change and opens the app, so a page hands over the explanation and the thing itself.
- scripts/control.mjs now fetches each checkout before a switch (a branch this machine has never seen is there to check out), runs a repo's `install` command when its lock file changed (on a switch and on Put it back), and says which app it is waiting for and to start it, instead of waiting in silence. It still starts nothing by itself.
- Environments can end with the same steps written out (`pre.steps`) and a Copy button, for a machine where the helper is not running. A published page cannot tell which case it is in, so after a click on Run it locally a line beside it points there.

## v3.2.0 (2026-11-30)
Full screen goes down the whole list.
- In full screen the controls gain two buttons, named after the entry before and the entry after. They go there and stay in full screen, so a reviewer can read every entry without coming back to the list. The up and down keys do the same; left and right still step, Esc still comes back.
- "Next: ..." at the end of an entry keeps full screen on as well.
- Full screen is now the page's, not one entry's: the browser's real full screen is asked for once and kept while the reader moves between entries.
- An arrow key pressed while the scrubber has the focus moves the scrubber only (it used to step twice).

## v3.1.0 (2026-11-23)
The drawings come from a tutoring session.
- scripts/session.mjs rehearses the change as a full tutoring session before anything is drawn: a tutor on the strongest model, given the tutoring skill's method and whiteboard conventions and a brief of the change, teaches a student on the smallest model who knows one line about the topic. The student writes down its assumptions first and holds them until a board breaks them. It runs both sides through the Claude Code CLI, with no tools.
- The debrief (unclear.md) says which assumptions broke, what was unclear and what got it unstuck, what the student only nodded along to, and which boards the tutor would keep or drop. Stuck points become the entries, the board that fixed each one becomes the drawing, and what the student never needed comes off the page.

## v3.0.0 (2026-11-17)
The reviewer's real stack, the whole window, and one sentence.
- No thread of messages. Each entry has one sentence on top that states the scenario, then the picture. A drawing explains itself with the words on its board; a screens step has one short line (`data-do`). The two boards of a drawing sit side by side.
- Screens are the whole window, not a crop, taken from the real apps with nothing mocked. Before and Now buttons show one side at full width so the two can be flipped in the same spot. A page that did not exist before is shown alone at full width (a shot with one pane).
- scripts/control.mjs, Take control: a small local server that puts the reviewer's own running stack on Before or Now (undoes the change's migrations by name, checks out each commit, runs that side's migrations, waits for the apps) and opens the page there. The capture uses it to do one side and then the other; the page's Take control buttons use it afterwards. It records the branches it found and puts them back.
- Merge, from the same server: only merge requests that exist, in the listed order, only into the branch named, only at the reviewed commit, never into a main branch. Then it opens the next requests (dev into main) and links to them. The button is on the server's own page, so a link alone merges nothing.
- An overview panel opens the page: the description of the change, shortened, one row per pull request, with the deploy order.
- scripts/screens.mjs: click a button by its words (`clickText`), wait for words (`waitText`), scroll to a heading (`scroll`, `scrollText`), a whole-page picture (`full`), and shots.json with the address of each picture. A click scrolls to a button whose middle is off the window.
- One scrubber per entry, for drawings as well as screens.
- Screens can replay One after the other: all of Before, then all of Now, each at full width. Full screen on every entry fills the screen with it (the browser's real full screen where allowed).
- An Environments panel at the end of the list: each app's commit for Before and for Now, and the Run Before, Run Now, Merge and Put it back buttons with what each does.

## v2.11.0 (2026-11-15)
Drawings, and no decision buttons.
- Now is drawn fresh: the same picture as Before, in the same layout, showing what happens now, with the new piece in the pen color. What went away is simply not drawn (a short pen note marks an absence that matters). Before can show a wrong result in red where it happens. This follows his most common board habit, the same picture redrawn per case (457 drawings), instead of marking up the old picture.
- scripts/check-drawings.mjs opens every entry with all steps showing and lists overlapping words, words off the board and lines through words, and saves a picture of each entry.
- board-habits.md has three new drawings: swimlanes (one event reaching several systems over time), what counts as one (a join that turns one session into several rows), and the boundary of a range (midnight, time zones, a week cut short).
- Rules for saying a result was worked out rather than seen, for numbers moved by two fixes at once, for reports checked with read-only queries, and for keeping Before to four or five messages. Wider character widths, formulas for curved arrowheads, and fewer, larger tick labels on time lines.
- Decisions are gone. A PRtifact is for an open pull request; anything still open is an open row in the case chart and is taken up on the pull request. The last section is Limits.
- The template declares its character set, so it reads right when opened from disk, and #change-N-all shows every message.

## v2.10.0 (2026-11-15)
Screens. An entry can now show the real page instead of a drawing, for changes a reviewer understands by watching someone use the page.
- A screens entry puts the page before and after side by side, one action per step (open it, type, click), with one scrubber moving both sides, a ring in the entry's color on the one thing to look at, and the step's message in the thread. Tapping the pictures steps on; Bigger fills the window with them. A page can mix drawings and screens.
- scripts/screens.mjs takes the pictures: it drives a headless Chrome or Edge through a short plan (go, type, click, hover, select, wait, shot), clicks with a real mouse and logs what each click landed on, answers chosen requests itself (`mocks`), sets the page's clock (`now`) and prints ring positions (`rect`). Node 22 or newer; nothing to install.
- SKILL.md says when to pick screens, how to run the old and the new commit safely on a local copy (switch off timers and outside services first, never a production site, test sign-ins only), and the rules for the pictures: real screenshots only, the same plan on both sides, cropped to about 500 pixels, one message per picture pair.
- A decision option that needs no work (leave it as it is) is marked `data-nothing`: picking it shows Done right away, lowers the open count and still tells Claude so the choice is noted on the pull request. Other options still say the choice was sent and wait for Claude.
- Tried on three merged changes before release (a sign-in alert fix, an admin page-size fix, a payroll window with a pay-period drawing); their notes shaped the Bigger view, the box crops and the safety rules.

## v2.9.0 (2026-11-15)
First version. `/schwartz:prtifact` turns a pull request, merge request or diff into a one-screen review app drawn the way Jacob drew on his whiteboard.
- Built from a study of all his saved boards: 4,726 drawings on 2,000 pages, 970 of them from 99 recorded sessions where the order things went on the board is known. references/board-habits.md has the habits ranked by count and says which drawing fits which kind of code change.
- The page is one screen: the name of the change and an arrow that opens it across the top, the changes that matter down the left (or one entry per pull request for a stack), and for each one a Before and a Now whiteboard drawing that start blank and build step by step. The page shows the idea only; the code stays on the pull request.
- Before is the steps to recreate: a question, then each thing that has to happen for the bug, numbered. Now appears only when its first step starts.
- Each step lands as a message beside its drawing, like a chat. Play runs typing, message, drawing, pause, at 1x, 1.5x or 2x, and stops at the end of the entry. On a phone it shows one drawing at a time.
- Pending decisions are buttons. On a page published as a Claude artifact, picking one sends it to Claude, which records it on the pull request and updates the page. A decision that becomes its own follow-up links to that follow-up's page.
- assets/template.html is the design. It draws the marks, runs the steps of each drawing, and builds the app around what you write. references/page.md explains how to fill it.
