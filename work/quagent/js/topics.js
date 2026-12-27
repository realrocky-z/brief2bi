// Optional, local-only analyses of the current board selection.
window.createTopics = function (table, fmt) {
  const host=document.createElement("article");
  host.id="db-topics";
  host.innerHTML=`<h3>专题分析</h3>
  <p>使用看板筛选后的返回行，独立试算，不自动写入报告。</p>
  <div class="db-row"><label>分析方法<select id="topic-method">
    <option value="calendar">日历环比与同比</option><option value="contribution">分组差额贡献</option>
    <option value="distribution">指标分布</option><option value="funnel">有序漏斗</option><option value="retention">分群留存</option>
  </select></label>
  <label data-mode="contribution">基期<select id="topic-from"></select></label>
  <label data-mode="contribution">当期<select id="topic-to"></select></label>
  <label data-mode="contribution">拆分字段<select id="topic-group"></select></label>
  <label data-mode="distribution">分箱边界（逗号分隔）<input id="topic-edges" placeholder="0, 20, 50, 100"></label>
  <label data-mode="events">用户<select id="topic-user"></select></label>
  <label data-mode="events">事件<select id="topic-event"></select></label>
  <label data-mode="events">时间（UTC）<select id="topic-time"></select></label>
  <label data-mode="events">事件序列（留存：入组,活跃）<input id="topic-steps" placeholder="注册,支付"></label>
  <label data-mode="events">窗口或周期天数<input id="topic-days" type="number" value="1" min="1"></label>
  <label data-mode="events">观察截止（UTC）<input id="topic-cutoff" placeholder="2026-01-10T00:00:00Z"></label>
  <label data-mode="retention">周期数<input id="topic-periods" type="number" value="7" min="1" max="52"></label>
  <button id="topic-run">计算专题</button></div>
  <p id="topic-info" role="status"></p><div class="db-scroll" id="db-topic-result"></div>`;
  $("db-evidence").before(host);
  const get=k=>$("topic-"+k), val=k=>get(k).value, output=$("db-topic-result");
  const pct=n=>n==null?"—":fmt(n*100)+"%";
  const list=s=>s.split(/[,，]/).map(x=>x.trim());
  let state;
  function reset(){
    const mode=val("method");
    for(const label of host.querySelectorAll("[data-mode]"))
      label.hidden=label.dataset.mode!==mode && !(label.dataset.mode==="events"&&["funnel","retention"].includes(mode));
    output.replaceChildren();
    get("info").textContent={
      calendar:"按看板比较日期与当前指标，缺日不补零。显示前一日和去年同日变化率。",
      contribution:"使用日期字段，比较两日同一批分组。仅支持可加指标求和或行数，缺组不补零。",
      distribution:"使用当前指标的原始数值。分箱左闭右开，末箱包含右端点。",
      funnel:"按用户去重，按事件时间顺序，仅统计观察窗完整的首步。",
      retention:"以首次入组时间起算；第 0 期含入组时刻，未成熟不显示留存率。"
    }[mode];
  }
  host.onchange=reset;
  host.oninput=reset;
  get("run").onclick=()=>{
    reset();
    const {cols,rows,date,m,a,dates,truncated}=state;
    const mode=val("method"), info=get("info"),B=BoardCore,T=SqlfAnalysisTemplates;
    const show=(headers,records)=>{
      if(!records.length)throw Error("当前范围没有可计算的记录。");
      table("topic-result",headers,records);
    };
    try{
      if(!rows.length)throw Error("当前筛选无数据。");
      if(truncated)throw Error("结果已截断，请先在 SQL 中缩小范围或汇总。");
      if(["calendar","contribution"].includes(mode)){
        if(!dates.includes(date)||rows.some(r=>!r[date]))throw Error("请选择无缺失的 YYYY-MM-DD 日期列。");
        const daily=B.groups(rows,date,m,a).map(g=>({date:g.key,value:g.value})).sort((x,y)=>x.date.localeCompare(y.date));
        if(daily.length<2)throw Error("至少需要两天观测。");
        info.textContent+=" 当前："+(a==="count"?"行数":cols[m]+" / "+a);
        if(mode==="calendar"){
          if(Date.parse(daily.at(-1).date)-Date.parse(daily[0].date)>3660*86400000)throw Error("时间跨度过长，请缩小到十年内。");
          const res=SqlfAnalysisChange.calendarComparisons(daily,daily[0].date,daily.at(-1).date);
          show(["日期","当日值","日环比","日同比"],res.map(x=>[x.date,fmt(x.value),... [x.previousDay,x.previousYear].map(y=>y.percent==null?"—":fmt(y.percent)+"%")]));
        }else{
          const g=Number(val("group")),before=val("from"),after=val("to");
          if(!val("group")||g===date||before>=after||a==="avg"||(a==="sum"&&g===m))throw Error("请核对分组、两期顺序与指标可加性。");
          const sets=[before,after].map(day=>rows.filter(r=>r[date]===day));
          if(a==="sum"&&sets.some(s=>s.some(r=>r[m]==null||r[m]==="")))throw Error("存在缺失值，请先核对。");
          const maps=sets.map(s=>new Map(B.groups(s,g,m,a).map(x=>[x.key,x.value])));
          const groups=Array.from(new Set(sets.flat().map(r=>r[g])),key=>({key,before:maps[0].get(key),after:maps[1].get(key)}));
          const res=SqlfAnalysisChange.contribution(groups,...sets.map(s=>B.aggregate(s,m,a)));
          info.textContent+="；总差额 "+fmt(res.difference)+"。贡献不表示原因。";
          show([cols[g],before,after,"差额","贡献"],res.groups.map(x=>[x.key,fmt(x.before),fmt(x.after),fmt(x.difference),x.percent==null?"—":fmt(x.percent)+"%"]));
        }
      }else if(mode==="distribution"){
        if(m<0||a==="count")throw Error("请选择一个数值指标。");
        const edges=list(val("edges"));
        if(edges.some(x=>!x)||edges.length>101)throw Error("请输入 2 至 101 个递增边界。");
        const res=T.distribution({field:cols[m],edges:edges.map(Number),rows:rows.map(r=>({[cols[m]]:r[m]==null||r[m]===""?null:Number(r[m])}))});
        info.textContent+=" "+cols[m]+"：缺失 "+res.missing+"，范围外 "+res.outside;
        show(["下界","上界","行数"],res.bins.map(b=>[b.lower,b.upper,b.count]));
      }else{
        const fields=Object.fromEntries(["user","event","time"].map(k=>[k,val(k)]));
        if(new Set(Object.values(fields)).size!==3)throw Error("用户、事件、时间需映射到三个不同字段。");
        const input={fields,asOf:val("cutoff"),rows:rows.map(r=>Object.fromEntries(cols.map((c,i)=>[c,r[i]])))};
        const steps=list(val("steps")),days=Number(val("days"));
        if(!Number.isInteger(days)||days<1||days>3660)throw Error("请输入有效的整数天数。");
        if(mode==="funnel"){
          const res=T.funnel({...input,steps,windowMs:days*86400000});
          show(["步骤","用户","相对首步"],res.steps.map(s=>[s.event,s.users,pct(s.conversion)]));
        }else{
          const periods=Number(val("periods"));
          if(steps.length!==2||periods>52)throw Error("请输入两个事件且不超过 52 期。");
          const res=T.retention({...input,cohortEvent:steps[0],activeEvent:steps[1],periodDays:days,periods});
          show(["入组日","用户",...res.cohorts[0]?.periods.map(p=>"P"+p.period)??[]],res.cohorts.map(c=>[c.cohort,c.size,...c.periods.map(p=>p.mature?pct(p.rate):"未成熟")]));
        }
      }
    }catch(error){info.textContent=error.message;}
  };
  return next=>{
    if(state?.data!==next.data)for(const k of ["steps","cutoff","edges"])get(k).value="";
    state=next;
    const {cols,rows,date,dates}=state;
    const days=dates.includes(date)?Array.from(new Set(rows.map(r=>r[date]).filter(Boolean))).sort():[];
    for(const k of ["from","to"])get(k).replaceChildren(...days.map(d=>new Option(d,d)));
    get("from").value=days.at(-2)??"";get("to").value=days.at(-1)??"";
    get("group").replaceChildren(...cols.flatMap((c,i)=>i===date?[]:[new Option(c,i)]));
    for(const k of ["user","event","time"]){
      get(k).replaceChildren(...cols.map(c=>new Option(c,c)));
      get(k).value=cols.find(c=>c.toLowerCase().includes(k))??cols[0];
    }
    reset();
  };
};
