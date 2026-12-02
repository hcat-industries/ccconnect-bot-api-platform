#!/usr/bin/env node
/**
 * GitHub -> Connect bot.
 *
 * Reads the event GitHub already writes to disk, turns it into one readable
 * line, and posts it. Set CC_CONNECT_URL, CC_CONNECT_TOKEN and optionally
 * CC_CONNECT_ROOM.
 */
import fs from 'node:fs';
import { ConnectBot } from '../../sdk/ccconnect.mjs';

const { CC_CONNECT_URL, CC_CONNECT_TOKEN, CC_CONNECT_ROOM = 'general' } = process.env;
if (!CC_CONNECT_URL || !CC_CONNECT_TOKEN) {
  console.error('CC_CONNECT_URL and CC_CONNECT_TOKEN are required');
  process.exit(1);
}

const event = process.env.GITHUB_EVENT_NAME || 'unknown';
const payload = (() => {
  try {
    return JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  } catch {
    return {};
  }
})();

const repo = process.env.GITHUB_REPOSITORY || payload.repository?.full_name || 'repository';
const actor = payload.sender?.login || process.env.GITHUB_ACTOR || 'someone';
const runUrl = `${process.env.GITHUB_SERVER_URL || 'https://github.com'}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID || ''}`;

function line() {
  if (event === 'push') {
    const branch = String(payload.ref || '').replace('refs/heads/', '');
    const commits = payload.commits?.length || 0;
    const head = payload.head_commit?.message?.split('\n')[0] || 'no message';
    return `**${actor}** pushed ${commits} commit${commits === 1 ? '' : 's'} to \`${branch}\` in ${repo}\n> ${head}\n${runUrl}`;
  }
  if (event === 'pull_request') {
    const pr = payload.pull_request || {};
    return `**${actor}** ${String(payload.action || 'updated')} PR #${pr.number || '?'}: ${pr.title || ''}\n${pr.html_url || runUrl}`;
  }
  if (event === 'release') {
    return `Release **${payload.release?.tag_name || ''}** ${payload.action || 'published'} in ${repo}\n${payload.release?.html_url || runUrl}`;
  }
  if (event === 'workflow_run') {
    const run = payload.workflow_run || {};
    return `Workflow **${run.name || 'build'}** ${run.conclusion || run.status || 'updated'}\n${run.html_url || runUrl}`;
  }
  return `**${actor}** triggered \`${event}\` in ${repo}\n${runUrl}`;
}

const bot = new ConnectBot({ url: CC_CONNECT_URL, token: CC_CONNECT_TOKEN });
try {
  const result = await bot.post(line(), CC_CONNECT_ROOM);
  console.log(`Posted to #${result.room} as message ${result.id}`);
} catch (error) {
  console.error(`Connect did not accept the message: ${error.message}`);
  process.exit(1);
}
