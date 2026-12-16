import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import OpenAI from 'openai';

const app=express(), PORT=process.env.PORT||3000;
const DATA=process.env.DATA_DIR||path.resolve('data');
const ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||'';
const MAX_CONCURRENCY=Math.max(1,Math.min(20,Number(process.env.MAX_CONCURRENCY||6)));
const MODEL=process.env.OPENAI_MODEL||'gpt-4.1-mini';
const tokens=new Set(); let running=0, pumping=false;
app.use(express.json({limit:'1mb'}));
app.use(express.static('public'));
await fs.mkdir(DATA,{recursive:true});
const dbPath=path.join(DATA,'state.json');
async function readDB(){try{return JSON.parse(await fs.readFile(dbPath,'utf8'))}catch{return {tasks:[],logs:[]}}}
async function writeDB(db){let tmp=dbPath+'.tmp';await fs.writeFile(tmp,JSON.stringify(db,null,2));await fs.rename(tmp,dbPath)}
async function log(level,message){let d=await readDB();d.logs.unshift({at:new Date().toISOString(),level,message});d.logs=d.logs.slice(0,500);await writeDB(d)}
const agentIndex=JSON.parse(await fs.readFile('agents/agents.json','utf8'));
const agentProfiles=new Map(agentIndex.map(agent=>[agent.id,agent]));
const client=process.env.OPENAI_API_KEY?new OpenAI({apiKey:process.env.OPENAI_API_KEY,...(process.env.OPENAI_BASE_URL?{baseURL:process.env.OPENAI_BASE_URL}:{})}):null;
app.post('/api/login',async(req,res)=>{if(!ADMIN_PASSWORD)return res.status(503).json({error:'Máy chủ chưa cấu hình ADMIN_PASSWORD'});if(req.body?.password!==ADMIN_PASSWORD)return res.status(401).json({error:'Sai mật khẩu'});const t=crypto.randomBytes(32).toString('hex');tokens.add(t);res.json({token:t})});
app.use('/api',(req,res,next)=>{if(req.path==='/login')return next();let t=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');if(!t||!tokens.has(t))return res.status(401).json({error:'Unauthorized'});next()});
app.get('/api/me',(req,res)=>res.json({ok:true}));
app.get('/api/agents',(req,res)=>res.json({agents:agentIndex.map(x=>agentProfiles.get(x.id))}));
app.get('/api/stats',async(req,res)=>{let d=await readDB(),all=d.tasks.flatMap(t=>t.children);res.json({running:all.filter(x=>x.status==='running').length,queued:all.filter(x=>x.status==='queued').length,done:all.filter(x=>x.status==='completed').length,recent:all.slice().sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,8).map(c=>({...c,title:d.tasks.find(t=>t.id===c.taskId)?.title||'Nhiệm vụ'}))})});
app.get('/api/tasks',async(req,res)=>{let d=await readDB();res.json({tasks:d.tasks.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).slice(0,100)})});
app.get('/api/tasks/:id',async(req,res)=>{let d=await readDB(),task=d.tasks.find(t=>t.id===req.params.id);if(!task)return res.status(404).json({error:'Không tìm thấy nhiệm vụ'});res.json({task})});
app.get('/api/logs',async(req,res)=>{let d=await readDB();res.json({logs:d.logs.slice(0,250)})});
app.post('/api/tasks',async(req,res)=>{
 const {title,description,agentIds,priority='normal',concurrency=4}=req.body||{};
 if(typeof title!=='string'||!title.trim()||typeof description!=='string'||!description.trim())return res.status(400).json({error:'Thiếu tiêu đề hoặc mô tả'});
 if(!Array.isArray(agentIds)||!agentIds.length||agentIds.length>30)return res.status(400).json({error:'Chọn từ 1 đến 30 Agent cho mỗi lượt giao việc'});
 const ids=[...new Set(agentIds)];for(const id of ids)if(!agentProfiles.has(id))return res.status(400).json({error:`Agent không hợp lệ: ${id}`});
 const now=new Date().toISOString(),taskId=crypto.randomUUID();
 const task={id:taskId,title:title.trim().slice(0,180),description:description.trim().slice(0,12000),priority,concurrency:Math.max(1,Math.min(12,Number(concurrency)||4)),status:'queued',createdAt:now,updatedAt:now,children:ids.map(id=>({id:crypto.randomUUID(),taskId:taskId,agentId:id,agentName:agentProfiles.get(id).name,status:'queued',createdAt:now,updatedAt:now,result:'',error:''}))};
 let d=await readDB();d.tasks.push(task);await writeDB(d);await log('info',`Tạo nhiệm vụ "${task.title}" với ${ids.length} Agent.`);pump();res.status(201).json({id:taskId,created:ids.length});
});
async function executeChild(taskId,childId){
 let d=await readDB(),task=d.tasks.find(t=>t.id===taskId),child=task?.children.find(c=>c.id===childId);if(!task||!child||child.status!=='queued')return;
 child.status='running';child.updatedAt=new Date().toISOString();task.status='running';task.updatedAt=child.updatedAt;await writeDB(d);await log('info',`${child.agentName} bắt đầu: ${task.title}`);
 try{
  if(!client)throw new Error('Thiếu OPENAI_API_KEY trên máy chủ.');
  const a=agentProfiles.get(child.agentId);
  const system=`Bạn là ${a.name}, thuộc phòng ${a.department_name}. Vai trò: ${a.role}. Chuyên môn: ${a.expertise.join(', ')}. Tính cách: ${a.personality}. Quy trình: ${a.workflow.join(' | ')}. Đầu ra: ${a.deliverables.join(' | ')}. KPI: ${a.success_metrics.join(' | ')}. Chính sách: ${a.tools_policy}. Bạn đang làm việc như một thành viên trong đội đa chuyên gia. Chỉ chịu trách nhiệm cho góc chuyên môn của mình; ghi rõ giả định, việc đã làm, đầu ra cụ thể, rủi ro và phần phụ thuộc. Không khẳng định đã thay đổi hệ thống bên ngoài. Trả lời tiếng Việt.`;
  const response=await client.chat.completions.create({model:MODEL,messages:[{role:'system',content:system},{role:'user',content:`Nhiệm vụ chung: ${task.title}\n\nYêu cầu chi tiết:\n${task.description}\n\nHãy hoàn thành phần việc của bạn độc lập, đồng thời nêu rõ các điểm cần phối hợp với Agent khác.`}]});
  const result=response.choices?.[0]?.message?.content||'Không có nội dung trả về.';
  d=await readDB();task=d.tasks.find(t=>t.id===taskId);child=task?.children.find(c=>c.id===childId);if(!child)return;child.status='completed';child.result=result;child.updatedAt=new Date().toISOString();task.updatedAt=child.updatedAt;task.status=task.children.every(c=>['completed','failed'].includes(c.status))?(task.children.some(c=>c.status==='failed')?'partial':'completed'):'running';await writeDB(d);await log('success',`${child.agentName} hoàn thành: ${task.title}`);
 }catch(e){d=await readDB();task=d.tasks.find(t=>t.id===taskId);child=task?.children.find(c=>c.id===childId);if(child){child.status='failed';child.error=String(e.message||e).slice(0,1000);child.updatedAt=new Date().toISOString();task.updatedAt=child.updatedAt;task.status=task.children.every(c=>['completed','failed'].includes(c.status))?(task.children.some(c=>c.status==='completed')?'partial':'failed'):'running';await writeDB(d)}await log('error',`${child?.agentName||'Agent'} lỗi: ${e.message||e}`)}
}
async function pump(){if(pumping)return;pumping=true;try{while(running<MAX_CONCURRENCY){let d=await readDB(),candidate=null;for(const t of d.tasks){let active=t.children.filter(c=>c.status==='running').length;if(active>=t.concurrency)continue;let c=t.children.find(x=>x.status==='queued');if(c){candidate={taskId:t.id,childId:c.id};break}}if(!candidate)break;running++;executeChild(candidate.taskId,candidate.childId).finally(()=>{running--;pumping=false;pump()})}}finally{pumping=false}}
setInterval(()=>pump(),2500).unref();
app.get('/healthz',(req,res)=>res.json({ok:true,agents:agentIndex.length,uptime:Math.round(process.uptime())}));
app.listen(PORT,'0.0.0.0',()=>console.log(`PSA Agency Control Center listening on ${PORT}`));
