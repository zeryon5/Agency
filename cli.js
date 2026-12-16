import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import OpenAI from 'openai';
import { loadAgents, findAgent } from './agent-loader.js';

const args = process.argv.slice(2);
const command = args[0];
const agents = await loadAgents();
const departments = [...new Map(agents.map(a => [a.department,{id:a.department,name:a.department_name,count:0}])).values()];
for (const d of departments) d.count = agents.filter(a => a.department === d.id).length;

if (command === 'agents') {
  console.log(`PSA AGENCY AGENTS — ${agents.length} specialists`);
  for (const a of agents) console.log(`${a.id.padEnd(18)} ${a.name} (${a.department_name})`);
  process.exit(0);
}
if (command === 'departments') {
  for (const d of departments) console.log(`${d.id.padEnd(16)} ${d.name} — ${d.count} agents`);
  process.exit(0);
}
if (command === 'doctor') {
  console.log('Node:', process.version);
  console.log('Agents:', agents.length, '| Departments:', departments.length);
  console.log('API key:', process.env.OPENAI_API_KEY ? 'configured' : 'missing (.env)');
  process.exit(0);
}
if (!process.env.OPENAI_API_KEY) {
  console.error('Thiếu OPENAI_API_KEY. Sao chép .env.example thành .env và thêm API key.');
  process.exit(1);
}
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  ...(process.env.OPENAI_BASE_URL ? {baseURL:process.env.OPENAI_BASE_URL} : {})
});
const rl = readline.createInterface({input,output});
console.log('PSA AGENCY AGENTS — nhập tên Agent hoặc "team" để phối hợp; "exit" để thoát.');
while (true) {
  const who = (await rl.question('\nChuyên gia (ví dụ Frontend Engineer / team): ')).trim();
  if (who.toLowerCase() === 'exit') break;
  const task = (await rl.question('Nhiệm vụ: ')).trim();
  if (!task) continue;
  let selected;
  if (who.toLowerCase() === 'team') {
    selected = agents.filter(a => ['engineering','qa','content','marketing','project'].includes(a.department))
      .filter(a => ['Frontend Engineer','Backend Engineer','QA Lead','Content Strategist','Marketing Strategist','Project Manager'].includes(a.name));
  } else {
    const a = await findAgent(who);
    if (!a) { console.log('Không tìm thấy Agent. Dùng "npm run agents" để xem danh sách.'); continue; }
    selected = [a];
  }
  for (const a of selected) {
    console.log(`\n--- ${a.name} / ${a.department_name} ---`);
    const prompt = `Bạn là ${a.name}, thuộc phòng ${a.department_name}.\nChuyên môn: ${a.expertise.join(', ')}.\nTính cách: ${a.personality}\nQuy trình: ${a.workflow.join(' | ')}\nĐầu ra: ${a.deliverables.join(' | ')}\nKPI: ${a.success_metrics.join(' | ')}\nChính sách công cụ: ${a.tools_policy}\n\nNhiệm vụ người dùng: ${task}\nTrả lời bằng tiếng Việt, nêu giả định, kế hoạch, kết quả và việc cần người dùng duyệt. Không tuyên bố đã thực hiện hành động ngoài đời nếu chưa có công cụ và xác nhận.`;
    try {
      const response = await client.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        messages:[{role:'system',content:prompt},{role:'user',content:task}]
      });
      console.log(response.choices?.[0]?.message?.content || '(Không có nội dung trả về)');
    } catch (e) { console.error('Lỗi gọi AI:', e.message); }
  }
}
rl.close();
