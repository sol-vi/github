#!/usr/bin/env node
// Claude Code の PermissionRequest フックから呼ばれ、承認待ちが始まったことを記録する。
// 判断には関与しない (何も出力せず終了するので、通常どおり確認ダイアログが出る)。
// 記録先: セッション記録の隣の <session>.approvals.ndjson
//
// 使い方 (PC で Claude Code を動かす場合): プロジェクトの .claude/settings.json に次を追加する。
//   { "hooks": { "PermissionRequest": [ { "hooks": [
//       { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/agent-town/hook.mjs\"" } ] } ] } }
import fs from 'node:fs';

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
	try {
		const d = JSON.parse(input);
		if (!d.transcript_path || !d.tool_name) return;
		const i = d.tool_input || {};
		const detail = String(i.description ?? i.command ?? i.file_path ?? i.url ?? '').replace(/\s+/g, ' ').slice(0, 120);
		const row = { t: Date.now(), agent: d.agent_id ?? null, tool: d.tool_name, detail };
		fs.appendFileSync(d.transcript_path.replace(/\.jsonl$/, '.approvals.ndjson'), JSON.stringify(row) + '\n');
	} catch {} // 記録に失敗しても Claude の動作は止めない
});
