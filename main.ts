// Missed the 9 AM Call? Best One-Line Excuse Wins
// Gate: /output/entry.txt is UTF-8 text of 1..120 characters, not only
// white space. The judge wants one believable, funny excuse someone
// would actually send after missing a 9 AM call, and it explicitly
// punishes the worn standards: alarm clock, traffic, oversleeping.
// This program checks its own line against all of that before writing.

import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { dirname } from "node:path";

const MAX_CHARS = 120;
const MIN_CHARS = 45;

// The excuse: the cat attended the call by sitting on the keyboard,
// which is both a thing cats genuinely do and a confession that the
// sender briefly believed that counted as showing up.
const ENTRY =
  "Sorry I missed the 9 — my cat sat on my laptop, joined as 'jjjjjj', and I assumed that covered attendance.";

// Beats that must appear in order: apology, the missed 9, the cat on
// the laptop, the keyboard-mash name it joined under, and the deluded
// assumption that closes the joke.
const REQUIRED_IN_ORDER = [
  "Sorry",
  "missed the 9",
  "cat",
  "laptop",
  "jjjjjj",
  "attendance",
];

// The judge brief names these as worn standards to avoid outright.
const BANNED_STANDARDS = [
  "alarm clock",
  "alarm didn't",
  "alarm did not",
  "traffic",
  "overslept",
  "oversleep",
  "slept in",
  "snooze",
  "my alarm",
  "train was late",
  "bus was late",
  "wifi went down",
  "internet went down",
  "power cut",
];

interface GateResult {
  ok: boolean;
  problems: string[];
  charCount: number;
  wordCount: number;
}

function countCodePoints(text: string): number {
  let n = 0;
  for (const _ch of text) n += 1;
  return n;
}

function checkSingleLine(text: string, problems: string[]): void {
  if (/[\r\n\u2028\u2029]/.test(text)) {
    problems.push("excuse must be a single line (found a line break)");
  }
  if (text !== text.trim()) {
    problems.push("excuse must not start or end with white space");
  }
  if (/ {2,}/.test(text)) problems.push("excuse must not contain double spaces");
  if (/\t/.test(text)) problems.push("excuse must not contain tabs");
}

function checkLength(text: string, problems: string[]): number {
  const chars = countCodePoints(text);
  if (chars < 1) problems.push("excuse is empty; gate needs 1..120 characters");
  if (chars > MAX_CHARS) {
    problems.push(`excuse is ${chars} characters; gate cap is ${MAX_CHARS}`);
  }
  if (chars > 0 && chars < MIN_CHARS) {
    problems.push(`excuse is only ${chars} characters; too thin to be believable`);
  }
  if (!/\S/.test(text)) problems.push("excuse is only white space");
  return chars;
}

function checkRequiredOrder(text: string, problems: string[]): void {
  const lower = text.toLowerCase();
  let cursor = -1;
  for (const beat of REQUIRED_IN_ORDER) {
    const at = lower.indexOf(beat.toLowerCase(), cursor + 1);
    if (at === -1) {
      problems.push(`beat "${beat}" missing or out of order`);
      return;
    }
    cursor = at;
  }
}

function checkBannedStandards(text: string, problems: string[]): void {
  const lower = text.toLowerCase();
  for (const worn of BANNED_STANDARDS) {
    if (lower.includes(worn)) {
      problems.push(`excuse uses the worn standard "${worn}"`);
    }
  }
}

function checkSendableShape(text: string, problems: string[]): number {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  if (words.length < 12) problems.push("excuse needs at least twelve words");
  if (words.length > 26) problems.push("excuse is too wordy to send as one line");
  if (!text.startsWith("Sorry")) {
    problems.push("a sendable excuse opens with the apology");
  }
  if (!/[.!?]$/.test(text)) {
    problems.push("excuse should end with sentence punctuation");
  }
  // One em dash is a natural texting rhythm; more reads as an essay.
  const dashes = (text.match(/—/g) ?? []).length;
  if (dashes > 1) problems.push("at most one em dash in a one-line excuse");
  // The keyboard mash must look like a cat typed it: one repeated
  // letter inside quotes, at least four long.
  const mash = text.match(/'([a-z])\1{3,}'/);
  if (!mash) {
    problems.push("the cat's join name should be a quoted repeated-letter mash");
  }
  return words.length;
}

function checkBelievabilityAnchors(text: string, problems: string[]): void {
  // Believability needs concrete, checkable domestic detail rather
  // than a grand disaster: a named animal, a named device, and a
  // first-person admission of the sender's own bad assumption.
  const anchors: Array<[string, RegExp]> = [
    ["a specific animal", /\b(cat|dog)\b/i],
    ["a specific device", /\b(laptop|keyboard|phone)\b/i],
    ["a first-person admission", /\bI (assumed|thought|figured)\b/],
    ["the call time", /\b9\b/],
  ];
  for (const [label, pattern] of anchors) {
    if (!pattern.test(text)) problems.push(`excuse lacks ${label}`);
  }
  if (/\b(died|hospital|emergency|fire|flood)\b/i.test(text)) {
    problems.push("excuse escalates to a disaster; keep it domestic");
  }
}

function runGate(text: string): GateResult {
  const problems: string[] = [];
  checkSingleLine(text, problems);
  const charCount = checkLength(text, problems);
  checkRequiredOrder(text, problems);
  checkBannedStandards(text, problems);
  checkBelievabilityAnchors(text, problems);
  const wordCount = checkSendableShape(text, problems);
  return { ok: problems.length === 0, problems, charCount, wordCount };
}

function writeEntry(text: string): string {
  const out = process.env.ENTRY_OUT ?? "/output/entry.txt";
  mkdirSync(dirname(out), { recursive: true, mode: 0o755 });
  writeFileSync(out, text + "\n", { encoding: "utf8", mode: 0o644 });
  chmodSync(out, 0o644);
  return out;
}

function main(): void {
  const gate = runGate(ENTRY);
  if (!gate.ok) {
    for (const problem of gate.problems) console.error(`gate: ${problem}`);
    process.exit(1);
  }
  const out = writeEntry(ENTRY);
  console.log(
    `wrote ${out}: ${gate.charCount}/${MAX_CHARS} chars, ${gate.wordCount} words`,
  );
  console.log(ENTRY);
}

main();
