import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const questions = JSON.parse(
  readFileSync(resolve(__dirname, '../public/questions.json'), 'utf-8')
);

const FIRST_GROUP = /\b(1st|first) group\b|\bgroup 1\b/i;

describe('questions.json penalty wording', () => {
  // A 1st group offence is only a yellow card for the first offence in the bout;
  // after a yellow or red card it is penalised with a red card (t.170), so correct
  // answers must not present "yellow card" as the penalty for a 1st group offence.
  it('does not equate a 1st group offence with a yellow card in correct answers', () => {
    const offending = [];
    for (const q of questions) {
      for (const a of q.answers) {
        if (!a.isCorrect) continue;
        for (const field of ['text', 'explanation']) {
          const value = a[field] ?? '';
          const isFirstGroupContext = FIRST_GROUP.test(value) || FIRST_GROUP.test(q.question);
          if (isFirstGroupContext && /yellow card/i.test(value) && !/red card/i.test(value)) {
            offending.push(`${q.id} (${field}): ${value}`);
          }
        }
      }
    }
    expect(offending).toEqual([]);
  });
});
