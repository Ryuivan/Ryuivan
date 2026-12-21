// Minimal MCP stdio client for the FigCraft desktop app (headless).
import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { existsSync } from 'node:fs';
const CLI = ['C:/Program Files/FigCraft/figcraft-cli.exe', 'C:/Program Files/ArtCraft/FigCraft/figcraft-cli.exe'].find(existsSync);

export async function connect() {
  // Newer CLIs refuse to start without automation roots; confine them to design/.
  const root = process.cwd();
  const p = spawn(CLI, ['mcp', '--headless', '--automation-read-root', root, '--automation-write-root', root], { stdio: ['pipe', 'pipe', 'ignore'] });
  const rl = readline.createInterface({ input: p.stdout });
  let id = 0; const pending = new Map();
  rl.on('line', l => { let m; try { m = JSON.parse(l); } catch { return; } if (m.id != null && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const rpc = (method, params) => new Promise(res => { const i = ++id; pending.set(i, res); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n'); });
  await rpc('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'profile-design', version: '1' } });
  p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const tool = async (name, args = {}) => {
    const r = await rpc('tools/call', { name, arguments: args });
    if (r.error) throw new Error(name + ': ' + JSON.stringify(r.error));
    const c = r.result.content || [];
    const t = c.find(x => x.type === 'text');
    if (r.result.isError) throw new Error(name + ': ' + (t && t.text));
    const img = c.find(x => x.type === 'image');
    let val = t ? t.text : null; try { val = JSON.parse(val); } catch {}
    return img ? { val, img: img.data } : val;
  };
  return { tool, cmd: (command, params = {}) => tool('run_command', { command, params }), batch: commands => tool('batch', { commands }), close: () => p.kill() };
}
