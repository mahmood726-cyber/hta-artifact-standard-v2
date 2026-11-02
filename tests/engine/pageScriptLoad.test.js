/**
 * The page loads its engines as classic <script> tags that share one global lexical scope. A top-level `let`/`const`/
 * `class` name declared in two scripts makes the second script throw a SyntaxError and never run, so its engine is
 * missing from the page even though each file passes its own unit tests (which `require` files separately).
 * Requirement: every local script referenced by index.html loads, and the PSA / EVPI engines are defined.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadIndex(appDir) {
    const html = fs.readFileSync(path.join(appDir, 'index.html'), 'utf8');
    const srcs = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1])
        .filter(s => !/^https?:/.test(s) && !s.includes('shared/vendor'));
    const noop = () => {};
    const element = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : element), set: (t, k, v) => { t[k] = v; return true; } });
    const sandbox = {
        console: { log: noop, info: noop, warn: noop, error: noop, debug: noop },
        performance: require('perf_hooks').performance, setTimeout, clearTimeout, setInterval: () => 0, clearInterval: noop,
        document: { readyState: 'loading', getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
            createElement: element, addEventListener: noop, body: element(), head: element(), documentElement: element() },
        navigator: { userAgent: 'node', hardwareConcurrency: 1 },
        localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
        addEventListener: noop, location: { href: 'file:///', search: '' }
    };
    sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
    const ctx = vm.createContext(sandbox);
    const failures = [];
    for (const src of srcs) {
        const file = path.join(appDir, src);
        if (!fs.existsSync(file)) continue;   // scripts outside this repository (none for this page)
        try {
            vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: src });
        } catch (e) {
            if (e instanceof SyntaxError || e.name === 'SyntaxError') failures.push(`${src}: ${e.message}`);
        }
    }
    return { ctx, failures };
}

describe('index.html script loading', () => {
    test('no page script fails to parse because of a redeclared top-level name', () => {
        const { failures } = loadIndex(path.join(__dirname, '..', '..'));
        expect(failures).toEqual([]);
    });

    test('PSA and EVPI engines are defined in the page', () => {
        const { ctx } = loadIndex(path.join(__dirname, '..', '..'));
        const kind = (n) => vm.runInContext(`typeof ${n}`, ctx);
        expect(kind('MarkovEngine')).toBe('function');
        expect(kind('PSAEngine')).toBe('function');
        expect(kind('EVPICalculator')).toBe('function');
    });
});
