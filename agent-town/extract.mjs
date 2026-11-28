// Claude Code のセッション記録 (メイン <session>.jsonl と subagents/agent-<id>.jsonl) を
// ページに渡せる軽い形に整える。記録の解釈そのものは index.html 側で行う。依存パッケージなし。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const clip = (s, n = 120) => {
	s = String(s ?? '').replace(/\s+/g, ' ').trim();
	return s.length > n ? s.slice(0, n - 1) + '…' : s;
};
const KEEP = ['description', 'command', 'file_path', 'pattern', 'url', 'query', 'prompt', 'path', 'skill',
	'subject', 'activeForm', 'taskId', 'status', 'subagent_type'];

function slimInput(input = {}) {
	const out = {};
	for (const k of KEEP) if (input[k] != null) out[k] = clip(input[k]);
	if (Array.isArray(input.todos)) out.todos = input.todos.map((t) => ({ content: clip(t.content, 80), status: t.status }));
	return out;
}
function slimContent(content) {
	if (typeof content === 'string') return clip(content, 80);
	if (!Array.isArray(content)) return [];
	return content.map((b) =>
		b.type === 'tool_use' ? { type: 'tool_use', id: b.id, name: b.name, input: slimInput(b.input) }
		: b.type === 'tool_result' ? { type: 'tool_result', tool_use_id: b.tool_use_id, is_error: !!b.is_error }
		: b.type === 'text' ? { type: 'text', text: clip(b.text, 80) }
		: { type: b.type });
}

const cache = new Map(); // ファイルが変わったときだけ読み直す
function readLines(file, who) {
	const st = fs.statSync(file), hit = cache.get(file);
	if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) return hit.rows;
	const rows = [];
	for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
		if (!line) continue;
		let d;
		try { d = JSON.parse(line); } catch { continue; } // 書き込み途中の行は飛ばす
		if ((d.type !== 'user' && d.type !== 'assistant') || !d.message) continue;
		const t = Date.parse(d.timestamp);
		if (!t) continue;
		const tur = d.toolUseResult && typeof d.toolUseResult === 'object'
			? { task: d.toolUseResult.task ? { id: d.toolUseResult.task.id } : undefined, isAsync: d.toolUseResult.isAsync }
			: undefined;
		rows.push({ t, w: who, role: d.type, content: slimContent(d.message.content), tur, meta: d.isMeta || undefined });
	}
	cache.set(file, { size: st.size, mtime: st.mtimeMs, rows });
	return rows;
}

export const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
export const pointerFile = path.join(configDir, 'agent-town-current.json'); // hook.mjs が書く「いま動いているセッション」

const labelCache = new Map();
function labelOf(file) { // 記録の冒頭から作業フォルダ名を拾う
	if (labelCache.has(file)) return labelCache.get(file);
	let label = path.basename(path.dirname(file));
	try {
		const fd = fs.openSync(file, 'r'), buf = Buffer.alloc(65536), n = fs.readSync(fd, buf, 0, buf.length, 0);
		fs.closeSync(fd);
		const m = buf.toString('utf8', 0, n).match(/"cwd":"((?:[^"\\]|\\.)*)"/);
		if (m) { label = path.basename(JSON.parse(`"${m[1]}"`)); labelCache.set(file, label); }
	} catch {}
	return label;
}

// 最近更新されたセッションのメイン記録を、新しい順に返す (どのプロジェクトのものでも)
export function listSessions(limit = 12) {
	const files = new Set();
	const root = path.join(configDir, 'projects');
	if (fs.existsSync(root)) {
		for (const d of fs.readdirSync(root)) {
			let names = [];
			try { names = fs.readdirSync(path.join(root, d)); } catch { continue; }
			for (const f of names) if (f.endsWith('.jsonl')) files.add(path.join(root, d, f));
		}
	}
	try { const p = JSON.parse(fs.readFileSync(pointerFile, 'utf8')).file; if (p && fs.existsSync(p)) files.add(p); } catch {}
	return [...files].map((file) => ({ file, mtime: fs.statSync(file).mtimeMs }))
		.sort((a, b) => b.mtime - a.mtime).slice(0, limit)
		.map((x) => ({ ...x, label: labelOf(x.file) }));
}
export const findLatestSession = () => listSessions(1)[0]?.file ?? null;

export function readSession(mainFile) {
	const raw = [], agents = [];
	if (!mainFile || !fs.existsSync(mainFile)) return { raw, agents, now: Date.now() };
	raw.push(...readLines(mainFile, 'main'));

	const keyOf = new Map(); // サブエージェントの id → メイン側の Agent 呼び出しの鍵
	const sub = path.join(mainFile.replace(/\.jsonl$/, ''), 'subagents');
	if (fs.existsSync(sub)) {
		for (const f of fs.readdirSync(sub).filter((f) => /^agent-.*\.jsonl$/.test(f)).sort()) {
			const id = f.slice(6, -6);
			let meta = {};
			try { meta = JSON.parse(fs.readFileSync(path.join(sub, `agent-${id}.meta.json`), 'utf8')); } catch {}
			const key = meta.toolUseId ?? id; // メイン側の Agent 呼び出しと同じ鍵でそろえる
			keyOf.set(id, key);
			agents.push({ key, type: meta.agentType, desc: meta.description, finished: !!meta.finished });
			raw.push(...readLines(path.join(sub, f), key));
		}
	}

	// hook.mjs が書いた承認待ちの記録
	const approvals = mainFile.replace(/\.jsonl$/, '.approvals.ndjson');
	if (fs.existsSync(approvals)) {
		for (const line of fs.readFileSync(approvals, 'utf8').split('\n')) {
			if (!line) continue;
			try {
				const a = JSON.parse(line);
				raw.push({ t: a.t, w: a.agent ? keyOf.get(a.agent) ?? a.agent : 'main', role: 'approval', tool: a.tool, detail: a.detail });
			} catch {}
		}
	}
	return { raw, agents, now: Date.now() };
}
