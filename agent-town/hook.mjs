#!/usr/bin/env node
// Claude Code のフックから呼ばれる。install.mjs が登録する (手で書く必要はない)。
//  - どのイベントでも: いま動いているセッションの記録ファイルの場所を控える
//  - PermissionRequest: 承認待ちが始まったことを、記録の隣の <session>.approvals.ndjson に書く
// 判断には関与しない。何も出力せず終了するので、Claude の動作も確認ダイアログも変わらない。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { input += c; });
process.stdin.on('end', () => {
	try {
		const d = JSON.parse(input);
		if (!d.transcript_path) return;
		fs.writeFileSync(path.join(configDir, 'agent-town-current.json'), JSON.stringify({ file: d.transcript_path, t: Date.now() }));
		if (d.hook_event_name !== 'PermissionRequest' || !d.tool_name) return;
		const i = d.tool_input || {};
		const detail = String(i.description ?? i.command ?? i.file_path ?? i.url ?? '').replace(/\s+/g, ' ').slice(0, 120);
		const row = { t: Date.now(), agent: d.agent_id ?? null, tool: d.tool_name, detail };
		fs.appendFileSync(d.transcript_path.replace(/\.jsonl$/, '.approvals.ndjson'), JSON.stringify(row) + '\n');
	} catch {} // 記録に失敗しても Claude の動作は止めない
});
