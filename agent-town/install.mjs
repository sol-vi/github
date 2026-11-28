#!/usr/bin/env node
// Agent Town のフックを、自分用の Claude Code 設定 (~/.claude/settings.json) に登録する。
//   node agent-town/install.mjs            登録 (何度実行しても同じ結果)
//   node agent-town/install.mjs --remove   登録を外す
// デスクトップアプリのローカルセッションも CLI も、この設定を読む。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const configDir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const file = path.join(configDir, 'settings.json');
const hook = path.join(path.dirname(fileURLToPath(import.meta.url)), 'hook.mjs').replace(/\\/g, '/');
const command = `node "${hook}"`;
const EVENTS = ['SessionStart', 'UserPromptSubmit', 'PermissionRequest'];
const mine = (entry) => (entry.hooks || []).some((h) => /agent-town\/hook\.mjs/.test(h.command || ''));

let settings = {};
if (fs.existsSync(file)) {
	try { settings = JSON.parse(fs.readFileSync(file, 'utf8')); } catch {
		console.error(`${file} を読めませんでした (JSON として壊れています)。何も変更していません。`);
		process.exit(1);
	}
	const backup = file + '.before-agent-town';
	if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
}
settings.hooks ??= {};
for (const ev of EVENTS) {
	const rest = (settings.hooks[ev] || []).filter((e) => !mine(e));
	if (!process.argv.includes('--remove')) rest.push({ hooks: [{ type: 'command', command }] });
	if (rest.length) settings.hooks[ev] = rest; else delete settings.hooks[ev];
}
if (!Object.keys(settings.hooks).length) delete settings.hooks;
fs.mkdirSync(configDir, { recursive: true });
fs.writeFileSync(file, JSON.stringify(settings, null, 2) + '\n');
console.log(process.argv.includes('--remove') ? `フックを外しました: ${file}` : `フックを登録しました: ${file}\n新しく始めるセッションから有効です。`);
