// B7 K2 (KNOWN_BUGS E3): the expression language must give R's values.
// log(x) is the natural log in R and heemod; -2^2 is -4 in R (^ binds tighter than unary minus).
// Reference values: tests/b7/fixtures/b7_k2_expressions.json, written by R (tests/b7/fixtures/b7_k2_expressions.R).
// Same fix as the allmeta copy (allmeta PR "[B7] HTA expression language: log() natural, -2^2 = -4").
const {test} = require('node:test'); const assert = require('node:assert/strict');
const {ExpressionParser} = require('../../src/parser/expression');
const ref = require('./fixtures/b7_k2_expressions.json');
for (const c of ref.cases) {
  test(`${c.expr} equals R ${c.r}`, () => {
    const v = ExpressionParser.evaluate(c.expr, ref.context);
    assert.ok(Math.abs(v - c.value) <= 1e-12 * Math.max(1, Math.abs(c.value)), `${c.expr}: page ${v}, R ${c.value}`);
  });
}
test('log refuses a third argument instead of ignoring it', () => {
  assert.throws(() => ExpressionParser.evaluate('log(8, 2, 3)'));
});
test('a state cost written with log() and -k^2 equals the value R computes for it', () => {
  const mc = ref.model_case;
  assert.ok(Math.abs(ExpressionParser.evaluate(mc.expr, mc.params) - mc.value) <= 1e-12 * Math.abs(mc.value));
});
