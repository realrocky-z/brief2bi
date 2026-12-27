import test from "node:test";
import assert from "node:assert/strict";
import api from "../js/analysis-workflow.js";
const cols=["order","qty"], rows=[["PO-100",40]];
const bi={dataset:{name:"orders",grain:"order",description:"核对"},charts:[{title:"数量",purpose:"检查",chart_type:"bar",fields:cols}]};
const report={title:"核对",executive_summary:"订单",findings:[{id:"F1",claim:"40",evidence:[{row:1,field:"qty",value:40}]}]};
test("valid handoff",()=>{
  assert.equal(api.validateBiSpec(bi,cols).charts.length,1);
  assert.equal(api.validateReport(report,cols,rows).findings.length,1);
});
for(const change of [{fields:["bad"]},{chart_type:"bad"}])
  test(JSON.stringify(change),()=>assert.throws(()=>api.validateBiSpec({...bi,charts:[{...bi.charts[0],...change}]},cols)));
for(const change of [{row:2},{field:"bad"},{value:41},{value:"40"}])
  test(JSON.stringify(change),()=>{
    const r=structuredClone(report);
    Object.assign(r.findings[0].evidence[0],change);
    assert.throws(()=>api.validateReport(r,cols,rows));
  });
test("recommendation references",()=>assert.throws(()=>api.validateReport({...report,recommendations:[{text:"催交",verify:"复核",based_on:["F2"]}]},cols,rows)));
test("NULL evidence is not confused with text",()=>{
  const make=value=>({...report,findings:[{...report.findings[0],evidence:[{row:1,field:"order",value}]}]});
  assert.doesNotThrow(()=>api.validateReport(make(null),cols,[[null,0]]));
  for(const value of ["NULL","null",0,""]) assert.throws(()=>api.validateReport(make(value),cols,[[null,0]]));
  assert.throws(()=>api.validateReport(make(null),cols,[["NULL",0]]));
});
test("csv preserves negative numbers and escapes formula strings",()=>{
  assert.ok(api.resultCsv(cols,[[" =1",-2]]).includes('"\' =1","-2"'));
});
test("late response rejects changed scope, workspace, result, context or confirmation",()=>{
  const start={revision:1,workspace:{},result:{},context:"c",model:{},scope:"s"};
  assert.equal(api.isCurrentRequest(start,{...start,confirmed:true}),true);
  for(const change of [{revision:2},{workspace:{}},{result:{}},{context:"other"},{model:{}},{scope:"other"},{confirmed:false}])
    assert.equal(api.isCurrentRequest(start,{...start,confirmed:true,...change}),false);
});
test("order and sales selections retain totals and source rows",()=>{
  const orderRows=[["PO-100",40],["PO-200",0],["PO-300",50]];
  const args={workspaceId:"w",runId:"r",sql:"s",context:"c",columns:cols,rows:orderRows};
  const all=api.createSnapshot({...args,scope:"all"});
  const selected=api.createSnapshot({...args,scope:"filtered",filters:[[0,"PO-300"]]});
  assert.equal(all.rows.reduce((n,r)=>n+r[1],0),90);
  assert.equal(selected.rows.reduce((n,r)=>n+r[1],0),50);
  assert.deepEqual(selected.source_rows,[3]);
  const sales=[2200,2800,2500,1100,3000,3400].flatMap(n=>[["门店",3850],["线上",n]]);
  const s=api.createSnapshot({...args,rows:sales,scope:"filtered",filters:[[0,"线上"]]});
  assert.equal(s.rows.reduce((n,r)=>n+r[1],0),15000);
  assert.equal(s.rows.length,6);
});
test("snapshot filters before sampling and preserves source row identity",()=>{
  const rows=Array.from({length:52},(_,i)=>[i===50?"O'Neil":"other",i===50?0:i]);
  const snapshot=api.createSnapshot({workspaceId:"w",runId:"r",sql:"select",context:"v",columns:cols,rows,filters:[[0,"O'Neil"]],scope:"filtered",truncated:true});
  assert.deepEqual(snapshot.source_rows,[51]);
  assert.deepEqual(snapshot.rows,[["O'Neil",0]]);
  assert.equal(snapshot.returned_rows,52);
  assert.equal(snapshot.truncated,true);
});
test("duplicate values, NULL and zero retain distinct source rows",()=>{
  const s=api.createSnapshot({workspaceId:"w",runId:"r",sql:"s",context:"c",columns:cols,rows:[[null,0],[null,0],[0,0]],filters:[[0,null]],scope:"filtered"});
  assert.deepEqual(s.source_rows,[1,2]);
  assert.throws(()=>api.createSnapshot({workspaceId:"w",runId:"r",sql:"s",context:"c",columns:cols,rows:[[0,1]],filters:[[0,null]],scope:"filtered"}));
  assert.throws(()=>api.createSnapshot({workspaceId:"w",runId:"r",sql:"s",context:"c",columns:["source_row"],rows:[[1]],scope:"all"}));
});
test("export includes source row mapping and consistent scope",()=>{
  const snapshot=api.createSnapshot({workspaceId:"w",runId:"r",sql:"s",context:"c",columns:cols,rows:[["a",1],["b",2]],filters:[[0,"b"]],scope:"filtered"});
  const manifest={mode:"本地模板",original_question:"q",business:{},data:{truncated:false,agent_sample_rows:0,returned_rows:2}};
  const files=api.buildFiles({manifest,sql:"s",result:{columns:cols,rows:snapshot.rows},snapshot,bi,report:api.validateReport({...report,findings:[{...report.findings[0],evidence:[{row:1,field:"qty",value:2}]}]},cols,snapshot.rows),trace:[]});
  assert.match(files["data/query-result.csv"],/"evidence_row","source_row","order","qty"\r\n"1","2","b","2"/);
  assert.equal(JSON.parse(files["manifest.json"]).data.selected_rows,1);
});
