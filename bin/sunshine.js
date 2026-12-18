#!/usr/bin/env node
// Sunshine Bot CLI — the thin delivery shell around src/index.js.

import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run } from '../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));

function parseArgs(argv) {
  const args = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) {
        args.flags[key] = true;
      } else {
        args.flags[key] = next;
        i++;
      }
    } else {
      args._.push(a);
    }
  }
  return args;
}

const HELP = `
☀️  sunshine-bot v${pkg.version}
Specific, earned praise for your team — read from your own git history.

Usage:
  sunshine run [options]     Scan history, generate praise, deliver to enabled channels
  sunshine preview           Dry-run to the terminal only (writes nothing, posts nothing)
  sunshine init              Create a sunshine.config.json from the example
  sunshine --help            Show this help
  sunshine --version         Print version

Options for "run":
  --dry-run                  Show what would happen; write/post nothing
  --since <ISO date>         Override the lookback window (e.g. 2026-06-01)
  --cadence <daily|weekly|monthly>   Override the configured cadence
  --only <names>             Comma-separated channels to use (e.g. stdout,markdown)
  --no-color                 Disable terminal colors

Examples:
  npx sunshine-bot preview
  npx sunshine-bot run --cadence weekly
  npx sunshine-bot run --only markdown,slack
`;

function log(msg) {
  process.stderr.write(`${msg}\n`);
}

async function main() {
  const argv = process.argv.slice(2);
  const { _: positionals, flags } = parseArgs(argv);
  const cmd = positionals[0] || (flags.help ? 'help' : flags.version ? 'version' : 'help');

  if (cmd === 'help' || flags.help) {
    process.stdout.write(HELP);
    return;
  }
  if (cmd === 'version' || flags.version) {
    process.stdout.write(`${pkg.version}\n`);
    return;
  }

  if (cmd === 'init') {
    const { runInit } = await import('../src/init.js');
    const interactive = !flags.yes && !flags.y && process.stdin.isTTY;
    const r = await runInit({ cwd: process.cwd(), interactive });
    if (!r.created && r.reason === 'exists') {
      log('sunshine.config.json already exists — leaving it untouched.');
    } else {
      log(`Created ${r.path}. Run: sunshine preview`);
    }
    return;
  }

  if (cmd === 'run' || cmd === 'preview') {
    const isPreview = cmd === 'preview';
    const only = flags.only ? String(flags.only).split(',').map((s) => s.trim()) : undefined;

    let since;
    if (typeof flags.since === 'string') {
      const parsed = new Date(flags.since);
      if (Number.isNaN(parsed.getTime())) {
        log(`✗ Invalid --since date: "${flags.since}". Use an ISO date like 2026-06-01.`);
        process.exit(1);
      }
      since = parsed.toISOString();
    }

    // --no-color applies to any terminal output, including the stdout channel run()
    // fires. The stdout channel honors NO_COLOR, so surface the flag through it.
    if (flags['no-color']) process.env.NO_COLOR = '1';

    try {
      // Preview fires no channels (only: []) and prints the terminal view itself,
      // so it works even if stdout is disabled in config and never writes/posts.
      // run() throws on unknown --only channels and when any delivery channel fails,
      // so those paths exit non-zero via the catch below (not a silent exit 0).
      const { digest, config } = await run({
        cwd: process.cwd(),
        dryRun: isPreview || !!flags['dry-run'],
        since,
        cadence: typeof flags.cadence === 'string' ? flags.cadence : undefined,
        only: isPreview ? [] : only,
        log,
      });
      if (isPreview) {
        const { renderTerminal } = await import('../src/render.js');
        process.stdout.write(renderTerminal(digest, config, { color: !flags['no-color'] }));
      }
    } catch (e) {
      log(`✗ ${e.message}`);
      process.exit(1);
    }
    return;
  }

  log(`Unknown command: ${cmd}`);
  process.stdout.write(HELP);
  process.exit(1);
}

main();
