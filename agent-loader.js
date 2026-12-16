import fs from 'node:fs/promises';
import path from 'node:path';
const ROOT = path.resolve('agents');
export async function loadAgents() {
  return JSON.parse(await fs.readFile(path.join(ROOT, 'agents.json'), 'utf8'));
}
export async function findAgent(query) {
  const agents = await loadAgents();
  const q = query.toLowerCase();
  return agents.find(a => a.id === q || a.name.toLowerCase() === q ||
    a.name.toLowerCase().includes(q) || a.department.toLowerCase() === q);
}
