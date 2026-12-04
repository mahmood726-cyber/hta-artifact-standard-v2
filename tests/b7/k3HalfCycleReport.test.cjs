// B7 K3: the NICE report must state the within-cycle convention the engine actually used.
// MarkovEngine.getSettings() runs `half_cycle_correction || 'trapezoidal'` (src/engine/markov.js); only 'trapezoidal'
// is a half-cycle correction. Before the fix, string truthiness printed "APPLIED" for 'none', 'start' and 'end',
// and "NOT APPLIED"/"None" when the setting was absent although the engine ran the trapezoidal rule.
// Same fix as allmeta 0635b70f (HTA copy of this page). Run: node --test tests/b7/
const {test} = require('node:test'); const assert = require('node:assert/strict');
global.window = global; global.document = {addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; }};
global.HTAValidator = class { _validateProjectObject() { return {valid: true, errors: [], warnings: [], infos: []}; } };
global.MarkovEngine = class { runAllStrategies() { return {strategies: {}, incremental: null}; } };
global.PSAEngine = class { onProgress() {} async run() { return {}; } };
global.Chart = function () { return {destroy() {}, update() {}}; }; Chart.defaults = {color: '', borderColor: ''}; Chart.instances = {};
const {HTAApp} = require('../../src/ui/app');
function hcLines(setting) {
  const app = Object.create(HTAApp.prototype);
  const settings = {time_horizon: 10, cycle_length: 1, discount_rate_costs: 0.035, discount_rate_qalys: 0.035};
  if (setting !== undefined) settings.half_cycle_correction = setting;
  Object.assign(app, {project: {metadata: {}, settings, states: {}, parameters: {}}, validationResults: null, results: null, psaResults: null, evpiResults: null});
  return app.generateNICEReport().split('\n').filter(l => l.startsWith('Half-Cycle Correction:'));
}
for (const s of ['none', 'start', 'end']) {
  test(`'${s}' is reported as not applied on every report line`, () => {
    const ls = hcLines(s); assert.ok(ls.length >= 2, 'report has its two half-cycle lines');
    for (const l of ls) assert.match(l, /NOT APPLIED/, l);
  });
}
test("'trapezoidal' and an absent setting are reported as applied (the engine's default)", () => {
  for (const s of ['trapezoidal', undefined]) for (const l of hcLines(s)) assert.match(l, /: APPLIED \(trapezoidal\)/, `${s}: ${l}`);
});
