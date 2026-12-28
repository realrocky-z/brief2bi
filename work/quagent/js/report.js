// Shared fact sheet for semantic HTML and fixed Quarto/Typst publishing.
window.BriefReport = (() => {
  const fmt=v=>v==null?"—":v.toLocaleString("zh-CN",{maximumFractionDigits:4});
  function profile(columns,rows) {
    const dimension=Number($("db-d").value),metric=Number($("db-m").value);
    const aggregation=$("db-a").value,kind=$("db-kind").value;
    const metricName=aggregation==="count"?"记录数":columns[metric]+(aggregation==="avg"?"（未加权平均）":"（合计）");
    const groups=BoardCore.groups(rows,dimension,metric,aggregation).filter(g=>Number.isFinite(g.value));
    groups.sort((a,b)=>b.value-a.value);
    const total=BoardCore.aggregate(rows,metric,aggregation);
    const summary=BoardCore.describe({dimension,metric,aggregation,kind},columns,rows);
    return {dimension,metric,metricName,aggregation,total,groups,summary};
  }


  function render(view,w) {
    const {manifest:m,result:{columns,rows},report:r}=w;
    const stats=profile(columns,rows), sections=[];
    const add=(name,lines,table=[],source="")=>sections.push({name,lines:lines.filter(Boolean),
      rows:table.map(row=>row.map(v=>String(v??"—"))),source});
    const scope=m.data.filters.map(([i,v])=>columns[i]+" = "+v).join("，")||"原查询结果";
    const model=r.classification;
    add("分析目标",[model&&m.original_question==="概览当前查询结果"?"根据选定特征预测 "+model.target+"，与多数类基准比较。":m.original_question,scope+" · "+rows.length+" / "+m.data.returned_rows+" 行 · "+m.mode,
      m.data.truncated?"查询结果被截断，不能外推到完整数据。":"",
      m.data.agent_sample_rows?"模型仅查看前 "+m.data.agent_sample_rows+" 行。":""]);
    add("关键发现",[model?model.summary:r.executive_summary]);
    const bars=(name,groups)=>{
      const max=Math.max(...groups.map(g=>Math.abs(g.value)))||1;
      sections.at(-1).bars=groups.map(g=>({label:String(g.key??"空值"),value:fmt(g.value),width:Math.abs(g.value)/max,negative:g.value<0}));
      sections.at(-1).caption=name;
    };
    const topics=r.topics||[];
    if(!model&&!topics.some(t=>t.comparison)){
      add("表 1　"+stats.metricName+"按 "+columns[stats.dimension]+" 分组",
        ["所选范围："+fmt(stats.total)+"，有效分组："+stats.groups.length],
        [[columns[stats.dimension],stats.metricName],...stats.groups.slice(0,6).map(g=>[g.key,fmt(g.value)])],
        "来源：所选查询结果，按数值降序取前六组。");
      bars("分组对比",stats.groups.slice(0,6));
    }
    for(const t of topics){
      add(t.title,[t.conclusion===r.executive_summary?"":t.conclusion,t.settings],
        [t.headers,...t.records.slice(0,12)].map(row=>row.slice(0,6)),
        "来源：所选范围内的专题计算。最多展示 12 行、6 列，完整表见分析工作包。");
      if(t.comparison)bars("分组净变化 · 按绝对值取前六组",t.comparison.groups.map(g=>({key:g.key,value:g.difference})).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)).slice(0,6));
    }
    if(r.classification){
      const c=r.classification;
      add("分类评估 · "+c.target,["输入："+c.features.join("、")+(c.iris?"，另含面积与长宽比":""),
        "随机森林 100 棵树 · 分层随机划分，种子 42 · 训练 "+c.train+" 行，测试 "+c.test+" 行。",
        "混淆矩阵：行是真实类别，列是预测类别。"],
        [["实际 / 预测",...c.classes],...c.matrix.map((row,i)=>[c.classes[i],...row])],
        "来源：本次留出测试集。需排除泄漏、同一对象重复及时间依赖；预测关系不能证明因果。");
      bars("测试准确率（%）",[{key:"随机森林",value:100*c.accuracy},{key:"多数类基准",value:100*c.baseline}]);
      for(const b of sections.at(-1).bars)b.width=Number(b.value)/100;
    }
    if(m.data.agent_sample_rows)for(const f of r.findings)add(f.id,[f.claim,f.caveat],[],
      f.evidence.map(e=>"原结果第 "+e.source_row+" 行 · "+e.field+" = "+JSON.stringify(e.value)).join("；"));
    add("建议与核验",[...r.recommendations.map(v=>v.text+"（"+v.based_on.join("、")+"） 核验："+v.verify),...(model?["复核混淆矩阵中容易混淆的类别，再用独立样本检验泛化表现。"]:r.next_steps)]);
    add("口径与局限",[m.business.metric_definition,...r.limitations,...w.bi.open_questions]);
    const facts={title:model?model.target+" · 分类评估报告":r.title,date:m.created.slice(0,10),sections};
    const sheet=document.createElement("article");
    sheet.className="fact-sheet";
    function node(parent,tag,text=""){
      const n=document.createElement(tag);n.textContent=text;parent.append(n);return n;
    }
    node(sheet,"small","Brief2BI  /  ANALYTICS     "+facts.date);
    node(sheet,"h2",facts.title);
    for(const item of sections){
      node(sheet,"h3",item.name);
      item.lines.forEach(line=>node(sheet,"p",line));
      if(item.bars){
        node(sheet,"strong",item.caption);
        for(const b of item.bars){
          const line=node(sheet,"div");line.style.cssText="display:grid;grid-template-columns:25% 1fr 20%;align-items:center;gap:6px";
          node(line,"span",b.label);
          node(line,"i").style.cssText="height:10px;background:"+(b.negative?"#ac4633":"#14645c")+";width:"+b.width*100+"%";
          node(line,"span",b.value);
        }
      }
      if(item.rows.length){
        const table=node(node(sheet,"div"),"table");
        item.rows.forEach((row,i)=>{
          const tr=node(table,"tr");
          row.forEach(v=>node(tr,i?"td":"th",v));
        });
      }
      if(item.source)node(sheet,"small",item.source);
    }
    view.replaceChildren(sheet);
    return facts;
  }
  return {profile,render};
})();
