/**
 * One-time, opt-in "star this repo" note shown to a human after a successful
 * `--login`. It never runs in MCP server mode (stdout/stdin carry the protocol
 * there), never in CI or non-interactive shells, and never repeats once shown.
 *
 * Starring only happens when the person types `y` at the prompt, using their
 * own GitHub CLI login. Nothing is starred automatically. Opt out with
 * LINKEDIN_MCP_NO_STAR_PROMPT=1.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';

export const REPO = 'devag7/linkedin-mcp';
const REPO_URL = `https://github.com/${REPO}`;
const PROFILE_URL = 'https://github.com/devag7';
const ANSWER_TIMEOUT_MS = 30_000;

const CI_VARS = [
  'CI',
  'CONTINUOUS_INTEGRATION',
  'GITHUB_ACTIONS',
  'GITLAB_CI',
  'BUILDKITE',
  'CIRCLECI',
  'TF_BUILD',
  'JENKINS_URL',
];

export interface StarPromptEnv {
  env: NodeJS.ProcessEnv;
  stdinIsTTY: boolean;
  stderrIsTTY: boolean;
  alreadyShown: boolean;
}

/** Pure decision: should the note be shown at all? */
export function shouldOfferStar(input: StarPromptEnv): boolean {
  const { env } = input;
  const optOut = env.LINKEDIN_MCP_NO_STAR_PROMPT;
  if (optOut && optOut !== '0' && optOut.toLowerCase() !== 'false') return false;
  const isSet = (value: string | undefined) => Boolean(value) && value !== 'false' && value !== '0';
  if (CI_VARS.some((name) => isSet(env[name]))) return false;
  if (!input.stderrIsTTY) return false;
  return !input.alreadyShown;
}

/** Only an explicit yes counts; anything else (including empty) is no. */
export function isExplicitYes(answer: string | undefined): boolean {
  if (!answer) return false;
  const value = answer.trim().toLowerCase();
  return value === 'y' || value === 'yes';
}

/** Per-user marker outside the LinkedIn session state directory. */
export function markerPath(env: NodeJS.ProcessEnv = process.env, home = homedir()): string {
  if (process.platform === 'win32' && env.APPDATA)
    return join(env.APPDATA, 'linkedin-mcp', 'star-prompt.json');
  const base = env.XDG_CONFIG_HOME || join(home, '.config');
  return join(base, 'linkedin-mcp', 'star-prompt.json');
}

function writeMarker(path: string, answer: 'starred' | 'declined' | 'shown'): void {
  try {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify({ answer, at: new Date().toISOString() }) + '\n', {
      mode: 0o600,
    });
  } catch {
    // Best effort: a missing marker only means the note may show once more.
  }
}

function hasGhCli(): boolean {
  try {
    const result = spawnSync('gh', ['--version'], { stdio: 'ignore', timeout: 5_000 });
    return result.status === 0;
  } catch {
    return false;
  }
}

function ask(question: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stderr });
    const timer = setTimeout(() => {
      resolve(undefined);
      rl.close();
    }, ANSWER_TIMEOUT_MS);
    rl.question(question, (answer) => {
      clearTimeout(timer);
      resolve(answer); // resolve before close: close() fires the 'close' handler synchronously
      rl.close();
    });
    rl.on('close', () => {
      clearTimeout(timer);
      resolve(undefined);
    });
  });
}

/**
 * Show the note once after a successful interactive login. Never throws.
 */
export async function maybeOfferStar(): Promise<void> {
  try {
    const marker = markerPath();
    const offer = shouldOfferStar({
      env: process.env,
      stdinIsTTY: Boolean(process.stdin.isTTY),
      stderrIsTTY: Boolean(process.stderr.isTTY),
      alreadyShown: existsSync(marker),
    });
    if (!offer) return;

    console.error('');
    console.error('⭐ If LinkedIn MCP is useful to you, a GitHub star helps other people find it:');
    console.error(`   ${REPO_URL}`);
    console.error(`   or run: gh repo star ${REPO}`);
    console.error(`   New tools from the same author: ${PROFILE_URL}`);
    console.error('   (Shown once. Set LINKEDIN_MCP_NO_STAR_PROMPT=1 to never see this.)');

    if (!process.stdin.isTTY || !hasGhCli()) {
      writeMarker(marker, 'shown');
      return;
    }

    const answer = await ask('   Star it now with your GitHub CLI login? (y/N) ');
    if (!isExplicitYes(answer)) {
      writeMarker(marker, 'declined');
      return;
    }
    const result = spawnSync('gh', ['repo', 'star', REPO], {
      stdio: 'ignore',
      timeout: 15_000,
    });
    if (result.status === 0) {
      console.error('   Starred. Thank you!');
      writeMarker(marker, 'starred');
    } else {
      console.error(`   Could not star from here. You can star it at ${REPO_URL}`);
      writeMarker(marker, 'declined');
    }
  } catch {
    // Never let this note affect the command's outcome.
  }
}
