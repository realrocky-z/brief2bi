// npm install --no-save --package-lock=false @modelcontextprotocol/sdk@1.32.3
const {Client}=require("@modelcontextprotocol/sdk/client/index.js");
const {StdioClientTransport}=require("@modelcontextprotocol/sdk/client/stdio.js");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),assert=require("node:assert/strict");
const server=path.resolve(__dirname,"../mcp_server.py");
const folder=fs.mkdtempSync(path.join(os.tmpdir(),"brief2bi-"));
const project=path.join(folder,"demo.json");
const python=process.env.PYTHON||"python";
(async()=>{
 const client=new Client({name:"brief2bi-test",version:"1.0.0"});
 try{
  execFileSync(python,["-c",`import sqlite3,base64,json,sys
db=sqlite3.connect(":memory:")
db.executescript("CREATE TABLE demo(q INTEGER); INSERT INTO demo VALUES(40),(20);")
with open(sys.argv[1],"w") as f:json.dump(dict(format="sqlf-project",version=1,database=base64.b64encode(db.serialize()).decode()),f)`,project]);
  await client.connect(new StdioClientTransport({command:python,args:["-B",server,"--project",project]}));
  await client.ping();
  const {tools}=await client.listTools(),{resources}=await client.listResources(),{prompts}=await client.listPrompts();
  assert.deepEqual([tools.length,resources.length,prompts.length],[5,2,3]);
  for(const {uri} of resources)assert.ok((await client.readResource({uri})).contents[0].text);
  for(const {name} of prompts)assert.ok((await client.getPrompt({name})).messages.length);
  const reply=await client.callTool({name:"run_readonly_sql",arguments:{sql:"SELECT SUM(q) AS total FROM demo",purpose:"Verify demo total"}});
  assert.deepEqual(JSON.parse(reply.content[0].text).rows,[[60]]);
  console.log("Official SDK: ping, tools, resources, prompts and SUM passed",client.getServerVersion());
 }finally{
  await client.close();
  if(fs.existsSync(project))fs.unlinkSync(project);
  fs.rmdirSync(folder);
 }
})();
