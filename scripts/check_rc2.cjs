const {chromium}=require("playwright-core"), assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const p=await browser.newPage();
  p.setDefaultTimeout(15000);
  const errors=[], calls=[];
  p.on("pageerror",e=>errors.push(e.message));
  const url=process.argv[2]==="pages"?"https://realrocky-z.github.io/brief2bi/work/quagent/":"http://127.0.0.1:"+Number(process.argv[2])+"/work/quagent/";
  let releaseCharts;
  const blocked = new Promise(resolve=>{releaseCharts=resolve});
  const slow = process.env.BRIEF2BI_SLOW_WASM==="1";
  let resume;
  const delayed = new Promise(resolve=>{resume=resolve});
  await p.route("**/*",async r=>{
    if(slow && r.request().url().endsWith("sql-wasm.wasm"))await delayed;
    if(process.argv[2]!=="pages" && r.request().url().endsWith("/echarts.min.js"))await blocked;
    if(r.request().url().startsWith(new URL(url).origin+"/"))return r.continue();
    if(r.request().url()!=="https://mock.invalid/v1/chat/completions")return r.abort();
    calls.push(r.request().postDataJSON().messages[0].content);
    return r.fulfill({json:{choices:[{message:{content:"模拟解答"}}]}});
  });
  const click=id=>p.click("#"+id), step=s=>p.click("[data-step-marker="+s+"]");
  const create=async()=>{
    await click("start-new");await p.fill("#workspace-name","复盘");
    await click("workspace-create");await click("choose-source");
  };
  if(process.argv[2]==="pages")p.setDefaultTimeout(120000);
  await p.goto(url,{waitUntil:"commit"});
  await p.waitForSelector("#start-new:enabled");
  assert.match(await p.title(),/Brief2BI v2\.4\.1/);
  assert.equal(new URL(await p.getAttribute("#download-workbench","href"),url).pathname,
    process.argv[2]==="pages"?"/brief2bi/brief2bi.zip":"/brief2bi.zip");
  assert.equal(await p.locator(".forge-stepper").getAttribute("hidden"),"");
  await p.hover("#trial-help");
  await p.waitForSelector("#trial-tip:visible");
  await p.mouse.move(10,10);
  await p.waitForSelector("#trial-tip",{state:"hidden"});
  await p.focus("#trial-help");
  await p.keyboard.press("Escape");
  assert.equal(await p.isVisible("#trial-tip"),false);
  await p.setViewportSize({width:390,height:820});
  assert.equal(await p.isVisible(".forge-stepper"),false);
  await p.setViewportSize({width:1280,height:820});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await create();
  if(process.argv[2]!=="pages")assert.equal(await p.evaluate(()=>!!window.echarts),false);
  releaseCharts();
  assert.ok(await p.isVisible(".forge-stepper"));
  await click("own-data");await p.check("#privacy-ack");await click("privacy-continue");
  await p.setInputFiles("#data-file",{name:"qa.csv",mimeType:"text/csv",buffer:Buffer.from("id,amount\n1,42\n")});
  if(slow){
    await p.waitForFunction(()=>document.getElementById("setup-status").textContent.includes("Loading SQLite"));
    await p.waitForTimeout(15500);
    assert.match(await p.innerText("#setup-status"),/Loading SQLite/);
    resume();
  }
  await p.waitForSelector("#view-context");
  await step("analysis");await p.waitForSelector("#view-analysis");
  await p.reload({waitUntil:"domcontentloaded"});
  await p.waitForSelector("#start-new:enabled");
  assert.equal(await p.isVisible(".forge-stepper"),false);
  await create();await click("show-import-history");
  await p.click(".forge-import-history-entry");
  await p.waitForSelector("#view-context");await step("analysis");
  await p.fill("#sql","SELECT SUM(amount) FROM qa");await click("run");
  await p.waitForFunction(()=>last?.rows[0][0]===42);
  assert.equal(await p.locator(".forge-sql-review-row").count(),2);
  await p.reload();await create();await click("bike");await p.waitForSelector("#view-context");
  assert.deepEqual(await p.evaluate(()=>workspaces.map(w=>w.name)),["复盘.2","复盘.1","复盘"]);
  await step("analysis");await click("run");
  await p.waitForFunction(()=>last?.rows.length===62&&!busy);
  await step("board");await p.waitForSelector("#db-left canvas");
  if(process.env.BRIEF2BI_SCREENSHOT==="1"){
    await p.setViewportSize({width:1360,height:820});
    await p.locator("#db-kpi").evaluate(el=>window.scrollBy({top:el.getBoundingClientRect().top-74,behavior:"instant"}));
    await p.waitForTimeout(900);
    await p.screenshot({path:"docs/board.png"});
  }
  await click("db-go-topic");await p.selectOption("#topic-method","contribution");
  await p.selectOption("#topic-from","2012-10-28");await p.selectOption("#topic-to","2012-10-29");
  await click("topic-run");
  const result=await p.innerText("#db-topic-result");
  console.log(result);assert.match(result.replaceAll(",",""),/3441/);
  assert.equal(await p.locator("#db-question").count(),0);
  assert.match(await p.innerText("#db-delta"),/上一个有数据的日期/);
  await click("topic-add");
  await p.waitForSelector("#report-pdf:enabled");
  const reportText=()=>p.locator("#delivery-view").innerText();
  assert.match(await reportText(),/3,441/);
  assert.match(await reportText(),/77\.55/);
  await p.evaluate(()=>window.print=()=>window.printed=document.querySelector("#print-sheet").innerText);
  await click("report-pdf");
  assert.match(await p.evaluate(()=>window.printed),/3,441/);
  if(process.env.BRIEF2BI_REPORT){
    p.setDefaultTimeout(90000);
    const [pdf]=await Promise.all([p.waitForEvent("download"),click("publish")]);
    await pdf.saveAs(process.env.BRIEF2BI_REPORT);
  }
  await p.setViewportSize({width:390,height:820});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await p.setViewportSize({width:1280,height:820});
  await click("db-tab");
  await p.selectOption("#db-v",{label:"2012-10-29"});
  await click("db-report");
  assert.doesNotMatch(await reportText(),/3,441|分组差额贡献/);
  assert.match(await reportText(),/2012-10-29/);
  await click("db-tab");
  assert.match(await p.innerText("#db-kpi"),/22/);
  await click("db-undo");assert.match(await p.innerText("#db-range"),/62 \/ 62/);
  await click("ask-any");await click("ask-settings");await p.selectOption("#set-provider","custom");
  await p.fill("#set-base","https://mock.invalid/v1");await p.fill("#set-key","mock");await p.fill("#set-model","mock");
  await click("set-save");await p.fill("#ask-text","如何拆分？");await click("ask-send");
  await p.waitForFunction(()=>document.querySelector("#ask-answer").textContent==="模拟解答");
  assert.ok(!calls.at(-1).includes("bike_day"));
  await p.check("#ask-include");await click("ask-send");
  await p.waitForFunction(()=>document.querySelector("#ask-answer").textContent==="模拟解答");
  assert.ok(calls.at(-1).includes("bike_day"));
  assert.deepEqual(errors,[]);console.log("Brief2BI browser checks passed");
 }finally{await browser.close()}
})();
