(function(root){
  const numeric=v=>Number.isFinite(v) || (typeof v==="string" && /^-?(0|[1-9]\d*)(\.\d+)?$/.test(v) && Number.isFinite(Number(v)));
  function profile(columns, rows){
    const nums=[],dates=[];
    columns.forEach((c,i)=>{
      const vals=rows.map(r=>r[i]).filter(v=>v!=null && v!=="");
      if(!vals.length)return;
      if(vals.every(numeric) && !/(^|_)id$|编号|编码|电话|code$|_no$/i.test(c)) nums.push(i);
      if(vals.every(v=>typeof v==="string" && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v)) dates.push(i);
    });
    return {nums,dates};
  }
  function aggregate(rows,m,a){
    if(a==="count")return rows.length;
    const values=rows.map(r=>r[m]).filter(numeric).map(Number);
    if(!values.length)return null;
    return values.reduce((x,y)=>x+y,0)/(a==="avg"?values.length:1);
  }
  function groups(rows,d,m,a){
    const map=new Map();
    for(const row of rows){
      if(!map.has(row[d]))map.set(row[d],[]);
      map.get(row[d]).push(row);
    }
    return Array.from(map,([key,list])=>({key,value:aggregate(list,m,a),n:list.length}));
  }
  function changes(rows,d,m,a,threshold){
    const series=groups(rows.filter(r=>r[d]),d,m,a).sort((x,y)=>x.key.localeCompare(y.key));
    return series.slice(1).map(({key,value},i)=>{
      const prev=series[i];
      const diff=value==null||prev.value==null?null:value-prev.value;
      const pct=diff==null||!prev.value?null:100*diff/Math.abs(prev.value);
      return {from:prev.key,to:key,previous:prev.value,value,diff,pct,flag:pct!=null && Math.abs(pct)>=threshold};
    });
  }
  function filteredSql(sql,columns,filters){
    if(!filters.length)return sql;
    const lit=v=>typeof v==="number"?String(v):"'"+String(v).replaceAll("'","''")+"'";
    const conditions=filters.map(([i,v])=>'"'+columns[i].replaceAll('"','""')+'" IS '+(v===null?'NULL':lit(v))+' COLLATE BINARY');
    return "SELECT * FROM (\n"+sql.trim().replace(/;$/,"")+"\n) AS source_rows\nWHERE "+conditions.join("\n  AND ")+";";
  }
  const ratioName=c=>/rate|ratio|pct|percent|率|占比|均价|比例|百分比/i.test(c);
  function suggestAnalysis(question,columns,rows){
    const request=question.trim().toLowerCase();
    if(!request) return {error:"请先填写希望回答的分析问题。"};
    const {nums,dates}=profile(columns,rows);
    const wantsTrend=/趋势|变化|走势|随时间|按日|每天|trend|over time/i.test(request);
    const wantsCount=/多少条|几条|笔数|记录数|行数|\bcount\b/i.test(request);
    const wantsAverage=/平均|均值|平均值|average|\bavg\b/i.test(request);
    const mentions=i=>{const name=columns[i].toLowerCase();return name.length>1 && request.includes(name);};
    const aliases=[[/销售额|收入|营收|revenue|sales/i,/revenue|sales|销售额|收入|营收/i],[/欠交/i,/outstanding|欠交/i],[/订单量|订单数/i,/orders|订单量|订单数/i]];
    const mentioned=nums.filter(mentions);
    const alias=aliases.find(([pattern])=>pattern.test(request));
    const matched=mentioned.length ? mentioned : alias ? nums.filter(i=>alias[1].test(columns[i])) : [];
    if(matched.length>1) return {error:"需求匹配到多个数值字段，请在问题中写明一个字段名。"};
    let metric=matched[0]??-1;
    if(metric>=0 && ratioName(columns[metric])) return {error:"比例或均价不能安全地自动汇总；请确认分子、分母和粒度后手动配置。"};
    if(metric<0 && !wantsCount) return {error:"未能确定分析指标。请在问题中写明数值字段名，或明确要求统计记录数。"};
    if(wantsCount) metric=-1;
    const candidates=columns.map((_,i)=>i).filter(i=>i!==metric && !nums.includes(i));
    let dimension=candidates.find(mentions);
    if(wantsTrend){
      if(!dates.length)return {error:"结果中没有完整有效的 YYYY-MM-DD 日期列，不能自动生成趋势图；请补充日期字段。"};
      dimension=dates.find(mentions)??dates[0];
    }
    if(dimension==null)dimension=candidates.find(i=>!dates.includes(i))??dates[0];
    if(dimension==null)return {error:"未找到可用于分组的维度字段，请补充分类或日期列。"};
    return {dimension,metric,aggregation:metric<0?"count":wantsAverage?"avg":"sum",kind:wantsTrend?"line":"rank",
      reason:metric<0?"按结果行计数；这不是去重后的业务实体数。":"按字段名匹配指标；汇总方式与业务粒度必须由你核对。"};
  }
  function checkPlan(plan,columns,rows){
    if(!rows.length)throw Error("当前筛选无数据。");
    if(typeof plan?.clarify==="string" && plan.clarify.trim())throw Error("需要确认："+plan.clarify.slice(0,300));
    const {aggregation,kind,reason}=plan||{};
    const dimension=columns.indexOf(plan?.dimension),metric=columns.indexOf(plan?.metric);
    const {nums,dates}=profile(columns,rows);
    if(dimension<0 || !rows.some(r=>r[dimension]!=null && r[dimension]!==""))throw Error("维度不存在或为空。");
    if(!["sum","avg","count"].includes(aggregation) || !["rank","line","bar","pie"].includes(kind))throw Error("不支持的计算或图表。");
    if(aggregation==="count"){
      if(plan.metric!==null)throw Error("计数只能统计结果行，请确认数据粒度。");
    }else{
      if(!nums.includes(metric)||metric===dimension)throw Error("请指定不同于维度的有效数值指标。");
      if(ratioName(columns[metric]) || /均值|平均|单价|avg|mean|price|折扣|%/i.test(columns[metric]))throw Error("该字段可能不可加，请在 SQL 中确认分子、分母和统计粒度。");
    }
    const g=groups(rows,dimension,metric,aggregation);
    if(kind==="line" && (!dates.includes(dimension)||g.length<2||g.some(x=>!x.key)))throw Error("趋势需要至少两个有效日期且日期无缺失。");
    if(kind==="pie" && (aggregation==="avg"||g.length>12||g.some(x=>x.value==null||x.value<0)||!(aggregate(rows,metric,aggregation)>0)))throw Error("占比图需最多 12 个非负有效分组，合计为正且不能使用均值。");
    if(typeof reason!=="string"||!reason.trim()||reason.length>400)throw Error("缺少简短选图理由。");
    return {dimension,metric,aggregation,kind,reason:reason.trim()};
  }
  function describe({dimension,metric,aggregation,kind},columns,rows){
    const g=groups(rows,dimension,metric,aggregation).filter(x=>x.value!=null);
    const name=aggregation==="count"?"结果行数":columns[metric]+(aggregation==="avg"?"未加权均值":"合计");
    const fmt=n=>n.toLocaleString("zh-CN",{maximumFractionDigits:4});
    if(!g.length)return "当前范围无可计算值。";
    if(kind==="scatter")return "每点对应一个观测值，不表示因果关系。";
    if(kind==="line"){
      g.sort((a,b)=>String(a.key).localeCompare(String(b.key)));
      const start=g[0],end=g.at(-1);
      if(g.length<2)return "仅有一个有效日期，不能判断变化。";
      return name+"："+start.key+" 为 "+fmt(start.value)+"，"+end.key+" 为 "+fmt(end.value)+"，首尾差额 "+fmt(end.value-start.value)+"。";
    }
    const top=Math.max(...g.map(x=>x.value)),ties=g.filter(x=>x.value===top);
    return name+"："+ties.slice(0,3).map(x=>x.key??"空值").join("、")+(ties.length>1?" 等 "+ties.length+" 组并列":"")+"最高，为 "+fmt(top)+"；共 "+g.length+" 个有效组。";
  }
  function readInsight(reply,groups){
    const index=reply?.group;
    if(!Number.isInteger(index)||index<1||index>groups.length)throw Error("分组引用无效。");
    const group=groups[index-1];
    if(group.value!==reply.value)throw Error("模型引用与当前分组值不符。");
    for(const text of [reply.reading,reply.verify]){
      if(typeof text!=="string"||!text.trim()||text.length>300||/[0-9０-９]/.test(text))throw Error("解读应为简短文字，数字由本机填入。");
    }
    return {group:index,key:group.key,value:group.value,reading:reply.reading.trim(),verify:reply.verify.trim()};
  }
  const api={profile,aggregate,groups,changes,filteredSql,suggestAnalysis,checkPlan,describe,readInsight};
  if(typeof module!=="undefined")module.exports=api;else root.BoardCore=api;
})(globalThis);
