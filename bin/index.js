#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import os from 'os';
import prompts from 'prompts';
import chalk from 'chalk';
import { spawn } from 'child_process';

/* ---------- paths ---------- */

const HOME = os.homedir();
const BASE_DIR = path.join(HOME, '.ssh-tunnels');
const CONFIG = path.join(BASE_DIR, 'config');

/* ---------- utils ---------- */

function ensureConfig() {
  if (!fs.existsSync(BASE_DIR)) fs.mkdirSync(BASE_DIR, { recursive: true });
  if (!fs.existsSync(CONFIG)) fs.writeFileSync(CONFIG, '');
}

function parseConfig() {
  const text = fs.readFileSync(CONFIG, 'utf8').trim();
  if (!text) return [];

  return text.split(/\n(?=\[)/).map(block => {
    const name = block.match(/\[(.+?)\]/)?.[1];
    if (!name) return null;

    const obj = { name };
    block.split('\n').forEach(line => {
      const [k, v] = line.split('=');
      if (k && v) obj[k.trim()] = v.trim();
    });
    return obj;
  }).filter(Boolean);
}

function writeAll(tunnels) {
  const text = tunnels.map(t => `
[${t.name}]
user=${t.user}
host=${t.host}
local_port=${t.local_port}
remote_host=${t.remote_host}
remote_port=${t.remote_port}
`.trim()).join('\n\n');

  fs.writeFileSync(CONFIG, text + '\n');
}

/* ---------- prompts ---------- */

async function promptTunnel(defaults = {}) {
  return prompts([
    { type: 'text', name: 'name', message: 'Tunnel name', initial: defaults.name },
    { type: 'text', name: 'user', message: 'SSH user', initial: defaults.user || 'ubuntu' },
    { type: 'text', name: 'host', message: 'SSH host', initial: defaults.host },
    { type: 'number', name: 'local_port', message: 'Local port', initial: Number(defaults.local_port) || 3336 },
    { type: 'text', name: 'remote_host', message: 'Remote host', initial: defaults.remote_host || '127.0.0.1' },
    { type: 'number', name: 'remote_port', message: 'Remote port', initial: Number(defaults.remote_port) || 3306 }
  ]);
}

async function selectTunnel(tunnels, message = 'Select tunnel') {
  const { t } = await prompts({
    type: 'autocomplete',
    name: 't',
    message,
    choices: tunnels.map(x => ({
      title: `${chalk.cyan(x.name)}  ${x.user}@${x.host}  ${x.local_port}→${x.remote_port}`,
      value: x
    }))
  });
  return t;
}

/* ---------- actions ---------- */

async function addTunnel() {
  const tunnels = parseConfig();
  const t = await promptTunnel();
  writeAll([...tunnels, t]);
  console.log(chalk.green('✅ Tunnel added'));
}

async function editTunnel(name) {
  const tunnels = parseConfig();
  const target = tunnels.find(t => t.name === name) || await selectTunnel(tunnels);
  if (!target) return;

  const updated = await promptTunnel(target);
  writeAll(tunnels.map(t => t.name === target.name ? updated : t));
  console.log(chalk.green('✅ Tunnel updated'));
}

async function deleteTunnel(name) {
  const tunnels = parseConfig();
  const target = tunnels.find(t => t.name === name) || await selectTunnel(tunnels);
  if (!target) return;

  const { ok } = await prompts({
    type: 'confirm',
    name: 'ok',
    message: `Delete "${target.name}"?`,
    initial: false
  });

  if (!ok) return;
  writeAll(tunnels.filter(t => t.name !== target.name));
  console.log(chalk.green('🗑 Tunnel deleted'));
}

function connectTunnel(t) {
  console.log(chalk.gray(`Connecting localhost:${t.local_port} → ${t.remote_port} via ${t.user}@${t.host}`));

  const start = Date.now();
  const timer = setInterval(() => {
    const s = Math.floor((Date.now() - start) / 1000);
    process.stdout.write(
      `\r⏱ ${String(Math.floor(s / 3600)).padStart(2, '0')}:` +
      `${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:` +
      `${String(s % 60).padStart(2, '0')}`
    );
  }, 1000);

  const child = spawn(
    'ssh',
    ['-N', '-L', `${t.local_port}:${t.remote_host}:${t.remote_port}`, `${t.user}@${t.host}`],
    { stdio: 'inherit' }
  );

  child.on('exit', () => {
    clearInterval(timer);
    console.log('\n🔌 Disconnected');
  });
}

/* ---------- main ---------- */

async function main() {
  ensureConfig();
  const [cmd, arg] = process.argv.slice(2);
  const tunnels = parseConfig();

  switch (cmd) {
    case 'add': return addTunnel();
    case 'edit': return editTunnel(arg);
    case 'delete': return deleteTunnel(arg);
    case 'help':
      console.log(`
${chalk.bold('SSH Tunnel Manager')}
${chalk.gray('Config location:')} ${CONFIG}

${chalk.bold('Commands:')}
    ${chalk.cyan('add')}             Add a new SSH tunnel
    ${chalk.cyan('edit')} [name]     Edit an existing tunnel (interactive if name not provided)
    ${chalk.cyan('delete')} [name]   Delete a tunnel (interactive if name not provided)
    ${chalk.cyan('connect')} [name]  Connect to a tunnel (interactive if name not provided)
    ${chalk.cyan('help')}            Show this help message

${chalk.bold('Examples:')}
    ${chalk.gray('$')} ssh-tunnel add
    ${chalk.gray('$')} ssh-tunnel edit project
    ${chalk.gray('$')} ssh-tunnel delete project
    ${chalk.gray('$')} ssh-tunnel connect project
    ${chalk.gray('$')} ssh-tunnel project            ${chalk.gray('# shorthand for connect')}
    ${chalk.gray('$')} ssh-tunnel                    ${chalk.gray('# interactive tunnel selection')}
            `);
      return;
    case 'connect':
    default: {
      const t = tunnels.find(x => x.name === cmd) || await selectTunnel(tunnels);
      if (t) connectTunnel(t);
      return;
    }
  }
}

main();