import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { extractArticle } from './rules.js';

const questions = JSON.parse(readFileSync(resolve(__dirname, '../public/questions.json'), 'utf8'));
const rules = {
    t: readFileSync(resolve(__dirname, '../docs/rules/Technical_rules.md'), 'utf8'),
    o: readFileSync(resolve(__dirname, '../docs/rules/Organisation_rules.md'), 'utf8'),
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
// Same shape as the article refs rendered as popup buttons in src/rules.js
const ARTICLE_REF_RE = /\b([ot]\.\d+(?:\.\d+)*(?:\.[a-z])?)\b/g;

const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

describe('public/questions.json', () => {
    it('is a non-empty array', () => {
        expect(Array.isArray(questions)).toBe(true);
        expect(questions.length).toBeGreaterThan(0);
    });

    it('gives every question a unique UUID id', () => {
        const ids = questions.map(q => q.id);
        for (const id of ids) expect(id).toMatch(UUID_RE);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('has no duplicated question texts', () => {
        const seen = new Map();
        for (const q of questions) {
            const key = normalize(q.question);
            expect(seen.has(key), `duplicate question: "${q.question}"`).toBe(false);
            seen.set(key, q.id);
        }
    });

    it.each(questions.map(q => [q.question, q]))('is well-formed: %s', (_, q) => {
        expect(typeof q.question).toBe('string');
        expect(q.question.trim()).not.toBe('');
        expect(Array.isArray(q.answers)).toBe(true);
        expect(q.answers.length).toBeGreaterThanOrEqual(3);
        expect(q.answers.filter(a => a.isCorrect === true)).toHaveLength(1);
        for (const a of q.answers) {
            expect(typeof a.isCorrect).toBe('boolean');
            expect(a.text.trim()).not.toBe('');
            expect(a.explanation.trim()).not.toBe('');
        }
        const texts = q.answers.map(a => a.text.trim().toLowerCase());
        expect(new Set(texts).size).toBe(texts.length);
    });

    it('only references rule articles that exist in docs/rules', () => {
        const missing = [];
        for (const q of questions) {
            for (const a of q.answers) {
                for (const [, ref] of a.explanation.matchAll(ARTICLE_REF_RE)) {
                    if (!extractArticle(rules[ref[0]], ref)) missing.push(`${ref} (${q.id})`);
                }
            }
        }
        expect(missing).toEqual([]);
    });
});
