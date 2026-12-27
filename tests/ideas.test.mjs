import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { CATEGORIES, parseIdeas, restoreState, pendingIdeas, savedIdeas, exportMarkdown } from '../ideas.mjs';
import { illustration } from '../art.mjs';

const source = await readFile(new URL('../ideas.md', import.meta.url), 'utf8');
const ideas = parseIdeas(source);

test('the actual Markdown contains 150 complete, unique ideas across ten categories', () => {
  assert.equal(ideas.length, 150);
  assert.equal(new Set(ideas.map(idea => idea.id)).size, 150);
  assert.ok(ideas.some(idea => idea.title === 'Learn to surf'));
  assert.ok(ideas.some(idea => idea.title === 'Learn pickleball'));
  for (const category of CATEGORIES) assert.equal(ideas.filter(idea => idea.category === category).length, 15);
  assert.deepEqual(ideas.slice(0, 10).map(idea => idea.category), CATEGORIES);
  for (const idea of ideas) {
    for (const field of ['title', 'description', 'time', 'cost', 'step']) assert.ok(idea[field].length > 0);
    assert.ok(!idea.step.startsWith(':'));
  }
});

test('Markdown edits work without a generated data file and CRLF is supported', () => {
  const changed = source.replace('### Learn to surf', '### Take a surf lesson');
  assert.equal(parseIdeas(changed)[0].title, 'Take a surf lesson');
  assert.equal(parseIdeas(source.replaceAll('\n', '\r\n')).length, 150);
});

test('malformed records fail with actionable messages rather than silently losing ideas', () => {
  assert.throws(() => parseIdeas('Nothing here'), /No ideas found/);
  assert.throws(() => parseIdeas(source.replace('- ID: learn-to-surf', '- ID: bad ID')), /lowercase ID/);
  assert.throws(() => parseIdeas(source.replace('- ID: learn-pickleball', '- ID: learn-to-surf')), /Duplicate/);
  assert.throws(() => parseIdeas(source.replace('- Category: Adventure', '- Category: Flying')), /Unknown category/);
  assert.throws(() => parseIdeas(source.replace('- Time: A few weekends', '')), /missing a field/);
});

test('untrusted idea text remains plain data', () => {
  const edited = parseIdeas(source.replace('### Learn to surf', '### <img src=x onerror=alert(1)>'));
  assert.equal(edited[0].title, '<img src=x onerror=alert(1)>');
});

test('corrupt, obsolete, duplicate, and invalid saved decisions are discarded', () => {
  for (const raw of [null, 'invalid JSON', '{}', '42', 'null']) assert.deepEqual(restoreState(raw, ideas), []);
  const raw = JSON.stringify([{ id: ideas[0].id, choice: 'yes' }, null, { id: 'removed-idea', choice: 'yes' }, { id: ideas[1].id, choice: 'maybe' }, { id: ideas[0].id, choice: 'no' }, { id: ideas[2].id, choice: 'no', extra: 'discard' }]);
  assert.deepEqual(restoreState(raw, ideas), [{ id: ideas[0].id, choice: 'yes' }, { id: ideas[2].id, choice: 'no' }]);
});

test('yes and no both advance the deck; category filters and saved order stay correct', () => {
  const history = [{ id: ideas[0].id, choice: 'yes' }, { id: ideas[1].id, choice: 'no' }];
  assert.equal(pendingIdeas(ideas, history).length, 148);
  assert.equal(pendingIdeas(ideas, history, 'Adventure').length, 14);
  assert.equal(pendingIdeas(ideas, history, 'Movement').length, 14);
  assert.equal(pendingIdeas(ideas, history, 'Food').length, 15);
  assert.deepEqual(savedIdeas(ideas, history), [ideas[0]]);
  history.pop();
  assert.equal(pendingIdeas(ideas, history)[0].id, ideas[1].id);
});

test('completion and reset work for the complete collection', () => {
  const history = ideas.map(idea => ({ id: idea.id, choice: 'no' }));
  assert.equal(pendingIdeas(ideas, history).length, 0);
  assert.equal(savedIdeas(ideas, history).length, 0);
  assert.equal(pendingIdeas(ideas, []).length, 150);
});

test('exports include only chosen ideas with useful first steps', () => {
  const exported = exportMarkdown([ideas[0], ideas[1]]);
  assert.match(exported, /^# My 2027/);
  assert.equal((exported.match(/- \[ \]/g) || []).length, 2);
  assert.ok(exported.includes(ideas[0].step));
  assert.ok(!exported.includes(ideas[2].title));
});

test('each category has a local illustration without external resources', () => {
  for (const category of CATEGORIES) {
    const svg = illustration(category);
    assert.ok(svg.startsWith('<svg'));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(!/href=|<image|<script/.test(svg));
  }
});
