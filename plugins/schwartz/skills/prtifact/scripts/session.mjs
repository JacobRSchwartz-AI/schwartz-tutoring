#!/usr/bin/env node
// Rehearse a change as a tutoring session before drawing anything: a tutor who knows the change teaches it
// to a student who starts out confused, one exchange at a time, and what the student got stuck on (and the
// picture that got them unstuck) is what the PRtifact's drawings are then made from.
//
//   node session.mjs session.json
//
// It runs the two sides as separate `claude -p` conversations (the Claude Code CLI, already installed where
// this skill runs; nothing else to install). Neither side has tools. The tutor is given the tutoring
// skill's method and your brief; the student is given one line about the topic and nothing else, so it
// knows only what the tutor tells it.
//
// session.json:
// {
//   "out": "session",                       folder for session.md, unclear.md and log.json (made if missing)
//   "topic": "Tutor check-ins: when the next one is due",    the one line the student is told
//   "brief": "brief.md",                    what the tutor knows: the change in plain words, the real case and
//                                           its real numbers, the rules, what surprised you. The student never sees it.
//   "student": "You review code for a tutoring company. You know the business ...",   optional: who the student is
//   "turns": 12,                            exchanges at most; the tutor is told when two are left
//   "tutorModel": "opus", "studentModel": "haiku",
//   "method": ["../../tutoring/SKILL.md", "../../tutoring/references/visuals.md"]   optional: how to tutor,
//                                           relative to this script; these are the defaults
// }
//
// What it writes:
//   session.md   what the student assumed beforehand, then the whole session, in order
//   unclear.md   afterwards, out of character: the student says which of its assumptions broke and what was
//                unclear, with what made each thing click; the tutor lists where the student got stuck and the boards worth keeping
//   log.json     models, turns and cost
//
// The brief is sent to the model provider, like anything else you ask Claude. Put no secrets in it, and use
// the same names you would put on the page.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const planPath = resolve(process.argv[2] || 'session.json');
if (!existsSync(planPath)) { console.error('usage: node session.mjs session.json'); process.exit(2); }
const plan = JSON.parse(readFileSync(planPath, 'utf8'));
const base = dirname(planPath), here = dirname(fileURLToPath(import.meta.url));
const out = resolve(base, plan.out || 'session');
mkdirSync(out, { recursive: true });
const turns = plan.turns || 12;
const brief = readFileSync(resolve(base, plan.brief || 'brief.md'), 'utf8');
const method = (plan.method || ['../../tutoring/SKILL.md', '../../tutoring/references/visuals.md'])
  .map((f) => resolve(here, f)).filter((f) => existsSync(f)).map((f) => readFileSync(f, 'utf8')).join('\n\n');
if (!method) { console.error('No tutoring method found; set "method" to the files that say how to tutor.'); process.exit(2); }

// one conversation with one model; each call adds one message and returns the reply
function side(model) {
  const id = randomUUID();
  let started = false, cost = 0, calls = 0;
  const say = (text) => new Promise((done, fail) => {
    const args = `-p --model ${model} --system-prompt "You are taking part in a written tutoring session. Follow the instructions in the first message. Plain text only." --tools "" --strict-mcp-config --output-format json ${started ? `--resume ${id}` : `--session-id ${id}`}`;
    const child = spawn(`claude ${args}`, { cwd: out, shell: true, windowsHide: true });
    let stdout = '', stderr = '';
    const timer = setTimeout(() => { child.kill(); fail(new Error(`${model} did not answer in 6 minutes`)); }, 360000);
    child.stdout.on('data', (c) => { stdout += c; }); child.stderr.on('data', (c) => { stderr += c; });
    child.on('error', (error) => { clearTimeout(timer); fail(error); });
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const r = JSON.parse(stdout.slice(stdout.indexOf('{'), stdout.lastIndexOf('}') + 1));
        if (r.is_error) { throw new Error(r.result || 'the model call failed'); }
        started = true; cost += r.total_cost_usd || 0; calls++;
        done(String(r.result || '').trim());
      } catch (error) { fail(new Error(`${model}: ${error.message}\n${(stderr || stdout).slice(-600)}`)); }
    });
    child.stdin.end(text);
  });
  return { say, model, get cost() { return cost; }, get calls() { return calls; } };
}

const tutor = side(plan.tutorModel || 'opus'), student = side(plan.studentModel || 'haiku');
const WHO = 'You review changes for a small tutoring company. You know the business from the outside: tutors, students, parents, sessions, semesters, the admins who manage tutors. You have never seen the code or this feature, and you were handed this change to approve.';
const OVER = 'SESSION OVER';

const tutorOpening = `You are the tutor in a one-to-one tutoring session, held in writing. Below are three things: how to tutor (the method), what you are teaching (the brief), and the rules of this session.

<method>
${method}
</method>

<brief>
${brief}
</brief>

<rules>
- Your student is a reviewer who has to understand this change well enough to approve it. They know the business and have never seen this code. They know nothing in the brief until you tell them. Topic they were told: "${plan.topic}".
- Tutor the way the method says: start from a real case with its real numbers, one idea at a time, ask before you tell, let the student guess and be wrong, and check understanding by having them work a case, not by asking "does that make sense?".
- You have a whiteboard. Whenever you would draw, write a block that starts with a line "BOARD:" and says exactly what goes on the board in this step: what is already there, what you add now, where, and in which color (black for what is there, one color for the new thing, green for right, red for wrong). One step per message. Keep the same picture growing across messages where you can.
- Never show code and never use a name from the code. Say what things do.
- Do not explain everything at once. One message is one move: a question, a step on the board, or a case for the student to work. One new thing per board.
- Ask the student to predict before each rule, and build on what they actually say. A wrong guess is the most useful thing they can give you: draw the case that breaks it.
- Cover every idea in the brief that a reviewer must hold to approve the change, the surprising ones above all. If the student stays confused, change the picture, not the volume.
- You have about ${turns} exchanges. Finish by having the student explain the whole thing back in their own words and correcting what is off. Then write a last message that ends with the line "${OVER}".
- Messages from the organizer appear in [square brackets]. Follow them; do not answer them.
</rules>

Open the session now with your first message to the student.`;

// before anything is taught, the student commits to what it assumes; those guesses are what the session has to move
const studentPriors = `You are about to be the student in a one-to-one tutoring session, held in writing.

Who you are: ${plan.student || WHO}
The topic you were told: "${plan.topic}". That one line is all you know about it.

Before the session starts, write down what you assume. Seven short numbered guesses about how this must work, the way a sensible newcomer would fill in the blanks: who does what, when, what counts, what the numbers mean, what could go wrong. Be specific enough to be wrong (say a number, a rule, an order). Do not hedge and do not list questions; these are your working assumptions.`;

const studentOpening = (first) => `The session starts now. You are the student.

How to be this student, for the whole session:
- You start out confused, honestly. The assumptions you just wrote down are what you believe. Hold each one until a board or a number from the tutor contradicts it, and when that happens say which assumption just broke.
- You only know your assumptions and what the tutor has told you so far in this conversation. Never use a fact, a rule or a term the tutor has not given you.
- When the tutor asks you to guess or predict, answer from your assumptions, not from where the tutor seems to be heading, and commit to it. You will often be wrong. You are not trying to impress anyone.
- Each time the tutor names a thing in the system that has not been explained (a page, a list, a status, a word in quotes), stop and ask what it is before going on.
- You can take in one new thing per message. If a board or a message has more than one, work with the first and say which part you lost.
- Do not say you understand unless you can prove it. When something clicks, say what made it click, then show it by working the case with the numbers.
- When something is vague, uses a word you were not given, skips a step, or two things the tutor said seem to disagree, say so plainly and ask. If a board is hard to picture, say which part.
- Stay stuck when you are stuck. A second explanation in the same words does not help you; say that.
- Keep each reply short, the way a person writes in a chat: one to four sentences, or your working when asked to work something.
- Stay in character until a message in [square brackets] from the organizer tells you the session is over.

The tutor's first message:

${first}`;

const lines = [`# Session: ${plan.topic}`, '', `Tutor: ${tutor.model}. Student: ${student.model}. ${new Date().toISOString().slice(0, 10)}. Up to ${turns} exchanges.`, ''];
const save = () => writeFileSync(join(out, 'session.md'), lines.join('\n'));
const add = (who, n, text) => { lines.push(`## ${n}. ${who}`, '', text, ''); save(); console.log(`${n}. ${who}: ${text.replace(/\s+/g, ' ').slice(0, 110)}`); };

const priors = await student.say(studentPriors);
lines.push('## Before the session: what the student assumed', '', priors, ''); save();
console.log('The student wrote down its assumptions.');
let t = await tutor.say(tutorOpening), n = 1, over = false;
add('Tutor', n, t);
while (n <= turns && !over) {
  const s = await student.say(n === 1 ? studentOpening(t) : t);
  add('Student', n, s);
  const left = turns - n;
  const note = left === 2 ? '\n\n[Organizer: two exchanges left. Ask for the explain-back now and close on the next one.]'
    : left <= 0 ? `\n\n[Organizer: this is the last message. Correct anything still off, then end with ${OVER}.]` : '';
  t = await tutor.say(s + note); n++;
  over = t.includes(OVER) || left <= 0;
  add('Tutor', n, t);
}

// afterwards, out of character: what was unclear, and what got it unstuck
const studentAfter = await student.say(`${t}

[Organizer: the session is over. Step out of character and answer as plainly as you can, from what actually happened in this conversation.
First, go through the assumptions you wrote before the session: for each, was it right, wrong, or never settled, and what settled it.
Then list every thing that was unclear to you, in the order it came up. For each one:
1. What was unclear, in one sentence.
2. The wrong picture you had, or the wrong guess you made.
3. What exactly got you unstuck: quote or describe the board or the sentence. If nothing did, say "still unclear".
Then, last: the one board from the session you would show someone else first, and anything the tutor said that you nodded along to without really following.]`);
const tutorAfter = await tutor.say(`[Organizer: the session is over. Step out of the session and answer for the person who will now draw this change for other reviewers.
1. Where did the student get stuck? For each place: what they thought, why that was a natural thing to think, and what you drew or asked that moved them.
2. What did you draw that did not help, or had to be redrawn?
3. The boards worth keeping, six at most, most needed first. For each: a name of two to four words; one sentence that states the scenario it answers; and the board step by step, as it should be drawn for someone who was not in the session (what is in black, the one new thing in one color, the conclusion in green or red). Say for each which stuck point it is for.
4. Anything in the brief the student never needed, so it can be left off the page.]`);
writeFileSync(join(out, 'unclear.md'), `# What was unclear: ${plan.topic}\n\nFrom the session in session.md. First the student, out of character; then the tutor.\n\n## The student\n\n${studentAfter}\n\n## The tutor\n\n${tutorAfter}\n`);
writeFileSync(join(out, 'log.json'), JSON.stringify({ topic: plan.topic, exchanges: n, tutor: { model: tutor.model, calls: tutor.calls, usd: +tutor.cost.toFixed(4) }, student: { model: student.model, calls: student.calls, usd: +student.cost.toFixed(4) } }, null, 1));
console.log(`\nWrote ${join(out, 'session.md')} and ${join(out, 'unclear.md')}. Cost: tutor $${tutor.cost.toFixed(2)}, student $${student.cost.toFixed(2)}.`);
