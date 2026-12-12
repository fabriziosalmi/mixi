#!/usr/bin/env node
// CITATION.cff names the version in package.json and the day of its CHANGELOG
// section. GitHub's "Cite this repository" reads the file, and the tagged tree
// is what people cite, so this runs while the release is prepared, before the tag.
//
//   node scripts/sync-citation.mjs           rewrite the two lines
//   node scripts/sync-citation.mjs --check   fail if they differ
//
// Without a section for the version there is no day to compare: writing uses
// today in UTC, and --check says that it compared the version only.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => readFileSync(join(root, name), 'utf8');

const version = JSON.parse(read('package.json')).version;
const heading = `## [${version}] - `;
const section = read('CHANGELOG.md').split(/\r?\n/).find((line) => line.startsWith(heading));
const day = section?.slice(heading.length).trim();

const expected = { version, 'date-released': day ?? new Date().toISOString().slice(0, 10) };
let text = read('CITATION.cff');
const problems = [];
for (const [field, value] of Object.entries(expected)) {
  const line = new RegExp(`^${field}: "(.*)"`, 'gm');
  const found = [...text.matchAll(line)].map((match) => match[1]);
  if (found.length !== 1) {
    console.error(`CITATION.cff: ${found.length} lines like ${field}: "...", expected 1`);
    process.exit(1);
  }
  const compared = field === 'version' || day !== undefined;
  if (compared && found[0] !== value) problems.push(`${field} is ${found[0]}, expected ${value}`);
  text = text.replace(line, () => `${field}: "${value}"`);
}

if (!process.argv.includes('--check')) {
  writeFileSync(join(root, 'CITATION.cff'), text);
  console.log(`CITATION.cff names ${version}, released ${expected['date-released']}`);
} else if (problems.length > 0) {
  for (const problem of problems) console.error(`CITATION.cff: ${problem}`);
  console.error('Run: node scripts/sync-citation.mjs');
  process.exit(1);
} else {
  console.log(`CITATION.cff names ${version}${day ? `, released ${day}` : '; CHANGELOG.md has no section for it, so the day was not compared'}`);
}
