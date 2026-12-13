import type { Page } from 'patchright';
import { CircuitBreaker, type CircuitSignal } from '../safety/circuit-breaker.js';
import { VoyagerError } from './voyager.js';

export const CHECKPOINT_MESSAGE =
  'LinkedIn checkpoint or challenge detected. Stop automation, resolve it manually with --login, then restart the server.';
export class BrowserSafetyError extends Error {
  constructor(
    readonly code: 'CHECKPOINT_REQUIRED' | 'CIRCUIT_OPEN' | 'AUTH_REQUIRED',
    message: string,
  ) {
    super(message);
    this.name = 'BrowserSafetyError';
  }
}

export function isLoginUrl(url: string): boolean {
  try {
    return /^\/(?:login|uas\/login|authwall)(?:\/|$)/i.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

/** Local inspection only. Return a bounded title/challenge-element sample, never the feed. */
export async function pageSignal(page: Page, status?: number): Promise<CircuitSignal> {
  const finalUrl = page.url();
  const bodySample = await page.evaluate(() => {
    const title = document.title.slice(0, 512);
    const challenge = document.querySelector(
      'form[action*="/checkpoint/challenge"], iframe[src*="captcha"], input[name="captcha"]',
    );
    return challenge ? `${title} captcha` : title;
  });
  return { status, finalUrl, bodySample };
}

/** Cloudflare's interstitial titles. They carry no LinkedIn-specific marker, so the title is the tell. */
const CLOUDFLARE_TITLE = /^\s*(?:just a moment|attention required)/i;

/**
 * A page that answered with an error status and yielded no rows holds no results.
 * Name the state instead of letting a DOM scraper return an empty list as success.
 */
export function assertEmptyPageStatus(status: number | undefined, rows: number): void {
  if (rows > 0 || status === undefined || status < 400) return;
  if (status === 429)
    throw new VoyagerError('RATE_LIMITED', 'Rate limited by LinkedIn for a page read.', status);
  if (status === 401 || status === 403)
    throw new VoyagerError(
      'AUTH_REQUIRED',
      `LinkedIn rejected the page request (${status}). Session may have expired; run --login.`,
      status,
    );
  if (status === 404) throw new VoyagerError('NOT_FOUND', 'LinkedIn page not found.', status);
  if (status >= 500)
    throw new VoyagerError('HTTP_ERROR', `LinkedIn page error (${status}).`, status);
}

/** Shared by engine, Voyager, and DOM paths; trips before any fallback can swallow an error. */
export class BrowserSafety {
  constructor(readonly breaker: CircuitBreaker) {}

  assertAllowed(): void {
    if (this.breaker.isGlobalOpen()) {
      throw new BrowserSafetyError(
        'CIRCUIT_OPEN',
        'A safety stop is active. Resolve it manually with --login and restart the server.',
      );
    }
  }

  observe(signal: CircuitSignal): void {
    this.assertAllowed();
    if (this.breaker.classify(signal) === 'hard') {
      try {
        this.breaker.trip('hard', undefined, CHECKPOINT_MESSAGE);
      } catch {
        throw new BrowserSafetyError(
          'CIRCUIT_OPEN',
          'Checkpoint detected, but safety state could not be saved. Stop automation and repair storage before restarting.',
        );
      }
      throw new BrowserSafetyError('CHECKPOINT_REQUIRED', CHECKPOINT_MESSAGE);
    }
  }

  /**
   * `settled` is true only for a DOM read's second check, after its wait for
   * content. A Cloudflare interstitial that is still showing by then did not
   * clear itself; at the first check it may still be clearing, so it is not
   * judged there.
   */
  async inspectPage(page: Page, status?: number, settled = false): Promise<void> {
    this.assertAllowed();
    // A challenge navigation can destroy the JS context. Act on URL/status
    // before attempting DOM inspection, so a failed evaluate cannot hide it.
    this.observe({ status, finalUrl: page.url() });
    const signal = await pageSignal(page, status);
    if (settled && CLOUDFLARE_TITLE.test(signal.bodySample ?? ''))
      signal.bodySample = `${signal.bodySample} security verification`;
    this.observe(signal);
    if (isLoginUrl(signal.finalUrl ?? '')) {
      throw new BrowserSafetyError('AUTH_REQUIRED', 'LinkedIn login has expired. Run --login.');
    }
  }

  inspectResponse(raw: { status: number; url: string; body: string }): void {
    // Successful JSON can contain posts about captcha/security. Never classify
    // user content as a challenge. Error envelopes and HTML are bounded signals.
    const sample = raw.body.trimStart().slice(0, 8192);
    const json = sample.startsWith('{') || sample.startsWith('[');
    const login = isLoginUrl(raw.url);
    this.observe({
      status: raw.status,
      finalUrl: raw.url,
      bodySample: json && raw.status < 400 ? undefined : sample,
      expectedJson: !login && raw.status !== 401,
    });
    if (login)
      throw new BrowserSafetyError('AUTH_REQUIRED', 'LinkedIn login has expired. Run --login.');
  }
}
