import test from 'node:test';
import assert from 'node:assert/strict';
import T from '../js/analysis-templates.js';

const fields = {user:'user', event:'event', time:'at'};
const e = (user,event,at) => ({user,event,at});
const t = day => `2026-01-${String(day).padStart(2,'0')}T00:00:00Z`;
const day = 86400000;

test('漏斗按事件顺序、时间窗和用户去重',()=>{
  const rows=[e('a','view',t(1)),e('a','view',t(1)),e('a','cart',t(2)),e('a','buy',t(3)),e('a','buy',t(3)),e('b','view',t(1)),e('b','buy',t(2)),e('b','cart',t(3)),e('c','view',t(9))];
  const result=T.funnel({rows,fields,steps:['view','cart','buy'],windowMs:3*day,asOf:t(10)});
  assert.deepEqual(result.steps.map(s=>s.users),[2,2,1]);
  assert.equal(result.steps[2].conversion,0.5);
});
test('漏斗排除未成熟首步并拒绝不完整配置',()=>{
  const args={rows:[e('x','view',t(9)),e('x','buy',t(10))],fields,steps:['view','buy'],windowMs:2*day,asOf:t(10)};
  assert.deepEqual(T.funnel(args).steps.map(s=>s.users),[0,0]);
  assert.throws(()=>T.funnel({...args,steps:['view','view']}));
  assert.throws(()=>T.funnel({...args,windowMs:0}));
  assert.throws(()=>T.funnel({...args,fields:{...fields,time:'missing'}}),/缺少字段/);
  assert.throws(()=>T.funnel({...args,asOf:'2026-01-10'}),/UTC/);
});
test('留存按首次 cohort 去重，仅成熟周期给出人数与比例',()=>{
  const rows=[e('a','join',t(1)),e('a','join',t(2)),e('a','active',t(1)),e('a','active',t(2)),e('a','active',t(2)),e('b','join',t(1)),e('b','active',t(1)),e('c','join',t(3)),e('c','active',t(3))];
  const r=T.retention({rows,fields,cohortEvent:'join',activeEvent:'active',periodDays:1,periods:2,asOf:t(4)});
  assert.deepEqual(r.cohorts[0].periods,[{period:0,mature:true,active:2,rate:1},{period:1,mature:true,active:1,rate:0.5}]);
  assert.equal(r.cohorts[0].size,2);
  assert.deepEqual(r.cohorts[1].periods[1],{period:1,mature:false,active:null,rate:null});
});
test('留存缺失定义或数据时拒绝',()=>{
  const args={rows:[e('a','join',t(1))],fields,cohortEvent:'join',activeEvent:'active',periodDays:1,periods:2,asOf:t(4)};
  assert.throws(()=>T.retention({...args,activeEvent:''}),/活跃事件/);
  assert.throws(()=>T.retention({...args,periodDays:0}),/周期天数/);
  assert.throws(()=>T.retention({...args,rows:[{user:'a',event:'join'}]}),/缺少字段/);
  assert.throws(()=>T.retention({...args,rows:[e('a','join','2026-02-30T00:00:00Z')]}),/无效/);
});
test('分布标明箱界、样本量、缺失和箱外',()=>{
  const r=T.distribution({rows:[{v:0},{v:1},{v:2},{v:3},{v:null},{v:-1}],field:'v',edges:[0,1,3]});
  assert.deepEqual(r.bins.map(b=>b.count),[1,3]);
  assert.equal(r.rows,6); assert.equal(r.observed,5); assert.equal(r.missing,1); assert.equal(r.outside,1);
});
test('分布拒绝无边界、缺字段和非数值',()=>{
  assert.throws(()=>T.distribution({rows:[],field:'v',edges:[0,0]}),/边界/);
  assert.throws(()=>T.distribution({rows:[{}],field:'v',edges:[0,1]}),/缺少字段/);
  assert.throws(()=>T.distribution({rows:[{v:'5'}],field:'v',edges:[0,10]}),/必须为数值/);
});
