import test from "node:test";
import assert from "node:assert/strict";
import B from "../js/board-core.js";
const cols=["part","outstanding","rate","day","order_id"];
const rows=[["电机",40,0.4,"2026-01-01",100],["电池",50,1,"2026-01-02",200]];
const plan={dimension:"part",metric:"outstanding",aggregation:"sum",kind:"rank",reason:"比较欠交"};
test("欠交数量不是结果行数",()=>assert.equal(B.suggestAnalysis("按 part 比较欠交数量",cols,rows).metric,1));
test("AI 字段映射和本地重算",()=>{
 const p=B.checkPlan(plan,cols,rows);
 assert.equal(p.metric,1);
 assert.match(B.describe(p,cols,rows),/电池.*50/);
});
for(const bad of [{dimension:"missing"},{metric:"order_id"},{metric:"rate"},{kind:"line"},{aggregation:"sql"},{kind:"eval"},{metric:"part"},{aggregation:"count"}]){
 test("拒绝 "+JSON.stringify(bad),()=>assert.throws(()=>B.checkPlan({...plan,...bad},cols,rows)));
}
test("分组初读绑定真实值，不接受额外数字",()=>{
 const groups=[{key:"电池",value:50}];
 const reply={group:1,value:50,reading:"优先核对",verify:"核对到货日期"};
 assert.equal(B.readInsight(reply,groups).key,"电池");
 for(const bad of [{value:60},{group:0},{group:2},{reading:"损失100元"}])assert.throws(()=>B.readInsight({...reply,...bad},groups));
});
test("日期按时间排序，不能用排名代替趋势",()=>{
 const p=B.checkPlan({...plan,dimension:"day",kind:"line"},cols,rows);
 assert.match(B.describe(p,cols,rows.slice().reverse()),/40.*50/);
});
test("缺失组、负数不能生成环形图",()=>{
 for(const v of [null,-1])assert.throws(()=>B.checkPlan({...plan,kind:"pie"},cols,[...rows,["其他",v,1,"2026-01-03",300]]));
});
