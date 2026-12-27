import test from "node:test";
import assert from "node:assert/strict";
import analysis from "../js/analysis-change.js";

const {calendarComparisons, contribution} = analysis;

test("完整日历补缺日，日环比和同比只比较对应自然日", () => {
  const result = calendarComparisons([
    {date:"2025-01-03",value:50}, {date:"2026-01-01",value:80},
    {date:"2026-01-03",value:100}, {date:"2026-01-04",value:120}
  ], "2026-01-01", "2026-01-04");
  assert.deepEqual(result.map(x => [x.date,x.value]), [["2026-01-01",80],["2026-01-02",null],["2026-01-03",100],["2026-01-04",120]]);
  assert.equal(result[2].previousDay.difference,null);
  assert.equal(result[2].previousYear.difference,50);
  assert.equal(result[2].previousYear.percent,100);
  assert.equal(result[3].previousDay.difference,20);
  assert.equal(result[3].previousDay.percent,20);
});

test("零基准保留差额但不报比例，负基准采用绝对值分母", () => {
  const rows=calendarComparisons([{date:"2026-01-01",value:0},{date:"2026-01-02",value:-10},{date:"2026-01-03",value:0}],"2026-01-02","2026-01-03");
  assert.equal(rows[0].previousDay.difference,-10);
  assert.equal(rows[0].previousDay.percent,null);
  assert.equal(rows[1].previousDay.percent,100);
});

test("闰日无对应去年日期，缺失观测与无效日期不伪造数值", () => {
  const result=calendarComparisons([{date:"2024-02-29",value:10}],"2024-02-29","2024-02-29");
  assert.equal(result[0].previousYear.date,null);
  assert.equal(result[0].previousYear.percent,null);
  assert.throws(()=>calendarComparisons([],"2026-02-30","2026-03-01"),/日期/);
  assert.throws(()=>calendarComparisons([{date:"2026-01-01",value:1},{date:"2026-01-01",value:2}],"2026-01-01","2026-01-01"),/一条/);
  assert.throws(()=>calendarComparisons([{date:"2026-01-01",value:"0"}],"2026-01-01","2026-01-01"),/数值/);
});

test("分组差额贡献支持相反方向并与两期总体核对", () => {
  const result=contribution([{key:"线上",before:100,after:160},{key:"门店",before:200,after:180}],300,340);
  assert.equal(result.difference,40);
  assert.deepEqual(result.groups.map(x=>[x.difference,x.percent]),[[60,150],[-20,-50]]);
  assert.equal(result.groups.reduce((sum,x)=>sum+x.difference,0),result.difference);
});

test("总体变化为零不报贡献比例，缺值、重复及不对账均拒绝", () => {
  const result=contribution([{key:"a",before:10,after:20},{key:"b",before:20,after:10}],30,30);
  assert.deepEqual(result.groups.map(x=>x.percent),[null,null]);
  assert.throws(()=>contribution([{key:"a",before:1,after:null}],1,0),/有限数值/);
  assert.throws(()=>contribution([{key:"a",before:1,after:2},{key:"a",before:2,after:3}],3,5),/重复/);
  assert.throws(()=>contribution([{key:"a",before:10,after:20}],11,21),/不一致/);
});
