import test from "node:test";
import assert from "node:assert/strict";
import B from "../js/board-core.js";
const rows=[["2026-01-01",0],["2026-01-02",100],["2026-01-03",150]];
test("profile",()=>assert.deepEqual(B.profile(["day","sales"],rows),{dates:[0],nums:[1]}));
test("zero baseline and threshold",()=>{
  const changes=B.changes(rows,0,1,"sum",50);
  assert.equal(changes[0].pct,null);
  assert.equal(changes[1].pct,50);
  assert.equal(changes[1].flag,true);
});
test("group ignores missing, counts zero",()=>assert.deepEqual(B.groups([["a",null],["a",0],["a","4"]],0,1,"avg"),[{key:"a",value:2,n:3}]));
test("quote and NULL filters",()=>assert.ok(B.filteredSql("select 1;",['a"b','c'],[[0,"O'Neil"],[1,null]]).includes('"a""b" IS \'O\'\'Neil\' COLLATE BINARY\n  AND "c" IS NULL')));
test("not metric ids or invalid dates",()=>assert.deepEqual(B.profile(["id","date"],[[1,"2026-02-30"]]),{nums:[],dates:[]}));
test("analysis suggestion selects requested metric and time",()=>{
  const cols=["day","channel","revenue","order_id"],data=[["2026-01-01","线上",20,123]];
  assert.deepEqual(B.suggestAnalysis("revenue 每日趋势",cols,data),{dimension:0,metric:2,aggregation:"sum",kind:"line",reason:"按字段名匹配指标；汇总方式与业务粒度必须由你核对。"});
  assert.equal(B.suggestAnalysis("按 channel 统计记录数",cols,data).metric,-1);
});
test("analysis suggestion refuses unsafe and ambiguous inference",()=>{
  assert.match(B.suggestAnalysis("查看转化率",["channel","转化率"],[["线上",0.5]]).error,/比例/);
  assert.match(B.suggestAnalysis("查看 id",["id","name"],[[123,"a"]]).error,/指标/);
  assert.match(B.suggestAnalysis("revenue 趋势",["channel","revenue"],[["线上",20]]).error,/日期/);
  assert.match(B.suggestAnalysis("revenue cost",["channel","revenue","cost"],[["线上",20,10]]).error,/多个/);
});
