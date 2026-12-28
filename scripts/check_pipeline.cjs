// Local optional dependencies: sklearn, Quarto and Chrome. No AI or external data.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const p=await browser.newPage();
  p.setDefaultTimeout(30000);
  const click=id=>p.click("#"+id);
  await p.goto("http://127.0.0.1:"+Number(process.argv[2])+"/work/quagent/");
  await click("start-new");await p.fill("#workspace-name","分类复现");
  await click("workspace-create");await click("choose-source");await click("own-data");
  await p.check("#privacy-ack");await click("privacy-continue");
  const csv=require("node:child_process").execFileSync("python",["-c",
    "from sklearn.datasets import load_iris; a=load_iris(); print('sl,sw,pl,pw,species'); [print(*r,a.target_names[y],sep=',') for r,y in zip(a.data,a.target)]"]);
  await p.setInputFiles("#data-file",{name:"iris.csv",mimeType:"text/csv",buffer:csv});
  await p.waitForSelector("#view-context");
  await p.click("[data-step-marker=analysis]");
  await p.fill("#sql","SELECT sl,sw,pl,pw,species FROM iris");
  await click("run");await p.waitForFunction(()=>last?.rows.length===150&&!busy);
  await p.click("[data-step-marker=board]");await click("db-report");
  await p.click("#ml summary");
  for(const box of await p.locator("#ml-x input").all())await box.check();
  await p.check("#iris");await click("train");
  await p.waitForFunction(()=>document.querySelector("#delivery-state").innerText.includes("已加入分类")||document.querySelector("#delivery-state").innerText.includes("失败"));
  assert.match(await p.innerText("#delivery-view"),/训练 120 行，测试 30 行/);
  const [download]=await Promise.all([p.waitForEvent("download",{timeout:90000}),click("publish")]);
  assert.match(require("fs").readFileSync(await download.path()).toString("ascii",0,5),/^%PDF-/);
  if(process.argv[3])await download.saveAs(process.argv[3]);
  console.log("Iris CSV -> SQL -> random forest -> report -> PDF OK");
 }finally{await browser.close()}
})();
