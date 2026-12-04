// B7 K4: the PSA summary's named probabilities must use their named thresholds, and the PSA card and the
// cost-effectiveness plane must say which threshold they show.
// Before the fix, prob_ce_20k / _30k / _50k all held the probability at the primary threshold (7,800 on the demo),
// the card was labelled "Prob CE @ £30k" while showing that value, and the CE-plane line was drawn at 30,000.
// Same fix as allmeta 74cff427 (PR #687) on the allmeta copy. Run: node --test tests/b7/*.test.cjs
const {test} = require('node:test'); const assert = require('node:assert/strict');
const els = {};
global.window = global;
global.document = {addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
  getElementById(id) { return (els[id] = els[id] || {textContent: '', getContext() { return {}; }, style: {}}); }};
const charts = [];
global.Chart = function (ctx, cfg) { charts.push(cfg); return {destroy() {}, update() {}}; }; Chart.defaults = {color: '', borderColor: ''}; Chart.instances = {};
global.HTAValidator = class {}; global.MarkovEngine = class {};
Object.assign(global, require('../../src/utils/pcg32'), require('../../src/utils/kahan'));
const {PSAEngine} = require('../../src/engine/psa');
global.PSAEngine = PSAEngine;
const {HTAApp} = require('../../src/ui/app');

// One iteration: incremental cost 25,000 for 1 QALY. Cost-effective at 30,000 and 50,000, not at 7,800 or 20,000.
const summary = () => new PSAEngine().computeSummary([25000], [1], [25000], {wtp_thresholds: [7800]});
test('prob_ce_20k / 30k / 50k are the probabilities at 20,000 / 30,000 / 50,000', () => {
  const s = summary();
  assert.equal(s.primary_wtp, 7800);
  assert.equal(s.prob_ce_20k, 0); assert.equal(s.prob_ce_30k, 1); assert.equal(s.prob_ce_50k, 1);
});
function app() {
  const s = summary();
  const a = Object.create(HTAApp.prototype);
  Object.assign(a, {charts: {}, project: {settings: {currency: 'GBP'}},
    psaResults: {summary: s, primary_wtp: s.primary_wtp, scatter: {incremental_qalys: [1], incremental_costs: [25000]}, ceac: [], convergence: null}});
  for (const m of ['renderCEAC', 'displayConvergenceDiagnostics', 'updateAuditSummary']) a[m] = () => {};
  return a;
}
test('the PSA card shows the probability at the primary threshold and names that threshold', () => {
  app().displayPSAResults();
  assert.equal(els['psa-prob-ce'].textContent, '0.0%');
  assert.match(els['psa-prob-ce-label'].textContent, /7,?800/);
  assert.doesNotMatch(els['psa-prob-ce-label'].textContent, /30/);
});
test('the cost-effectiveness plane draws the threshold line at the primary threshold', () => {
  charts.length = 0; app().renderCEPlane();
  const line = charts[0].data.datasets.find(d => d.type === 'line');
  assert.equal(line.data[1].y / line.data[1].x, 7800);
  assert.match(line.label, /7,?800/);
});
