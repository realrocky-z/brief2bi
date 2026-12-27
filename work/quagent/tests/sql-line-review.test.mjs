import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../js/forge.js', import.meta.url), 'utf8');
const start = source.indexOf('function explainSqlModules(sql) {');
const end = source.indexOf('\nfunction mountSqlModuleReview()', start);
assert.ok(start >= 0 && end > start);
const explain = runInNewContext('('+source.slice(start, end)+')');
const titles = sql => Array.from(explain(sql), m=>m.title);

test('换行、缩进不改变模块，ON 和 AND 跟随 JOIN', () => {
  const sql = 'SELECT a.id, SUM(b.qty) FROM a LEFT JOIN b ON a.id=b.id AND b.ok=1 WHERE a.x>0 GROUP BY a.id HAVING SUM(b.qty)>1 ORDER BY a.id LIMIT 5';
  assert.deepEqual(titles(sql), ['指标与输出','数据来源','关联关系','明细筛选','汇总粒度','汇总后筛选','排序与取数']);
  assert.deepEqual(titles(sql.replaceAll(' ','\n  ')), titles(sql));
  assert.equal(explain(sql)[2].source,'LEFT JOIN b ON a.id=b.id AND b.ok=1');
});

test('嵌套子查询、CTE、窗口、注释及引用不拆开', () => {
  const sql = "WITH c AS (SELECT * FROM t WHERE a=1) SELECT 'FROM', [where], sum(x) OVER (ORDER BY day) -- JOIN\nFROM c /* WHERE\n JOIN */ WHERE id IN (SELECT id FROM z)";
  assert.deepEqual(titles(sql), ['中间结果','指标与输出','数据来源','明细筛选']);
});

test('保留集合运算左右两支及不可信文本', () => {
  const sql = "SELECT '<img>' UNION ALL SELECT 2";
  assert.deepEqual(titles(sql), ['指标与输出','集合运算','指标与输出']);
  assert.equal(explain(sql)[0].source,"SELECT '<img>'");
  assert.match(explain(sql)[1].explanation,/保留重复/);
  assert.match(explain('SELECT AVG(price) FROM a JOIN b')[0].explanation,/加权/);
  assert.match(explain('SELECT AVG(price) FROM a JOIN b')[2].explanation,/笛卡尔积/);
  assert.doesNotMatch(explain("SELECT 'AVG' FROM a")[0].explanation,/加权/);
});
