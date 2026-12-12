import { describe, expect, it } from 'vitest';
import { isExplicitYes, markerPath, shouldOfferStar } from '../src/star-prompt.js';

const base = { env: {}, stdinIsTTY: true, stderrIsTTY: true, alreadyShown: false };

describe('star prompt', () => {
  it('offers once to an interactive human', () => {
    expect(shouldOfferStar(base)).toBe(true);
    expect(shouldOfferStar({ ...base, alreadyShown: true })).toBe(false);
  });

  it('stays silent in CI, non-interactive shells and when opted out', () => {
    expect(shouldOfferStar({ ...base, env: { CI: 'true' } })).toBe(false);
    expect(shouldOfferStar({ ...base, env: { GITHUB_ACTIONS: 'true' } })).toBe(false);
    expect(shouldOfferStar({ ...base, stderrIsTTY: false })).toBe(false);
    expect(shouldOfferStar({ ...base, env: { LINKEDIN_MCP_NO_STAR_PROMPT: '1' } })).toBe(false);
    expect(shouldOfferStar({ ...base, env: { LINKEDIN_MCP_NO_STAR_PROMPT: '0' } })).toBe(true);
    expect(shouldOfferStar({ ...base, env: { CI: 'false' } })).toBe(true);
  });

  it('treats only an explicit yes as yes', () => {
    for (const yes of ['y', 'Y', 'yes', ' YES ']) expect(isExplicitYes(yes)).toBe(true);
    for (const no of [undefined, '', 'n', 'no', 'sure', 'yy']) {
      expect(isExplicitYes(no)).toBe(false);
    }
  });

  it('keeps its marker outside the LinkedIn session state directory', () => {
    const path = markerPath({ XDG_CONFIG_HOME: '/tmp/cfg' }, '/home/u');
    if (process.platform !== 'win32') expect(path).toBe('/tmp/cfg/linkedin-mcp/star-prompt.json');
    expect(path).not.toContain('.linkedin-mcp');
  });
});
