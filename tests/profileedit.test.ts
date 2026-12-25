// @vitest-environment jsdom
/**
 * DOM-level tests for src/browser/profileedit.ts.
 *
 * jsdom has no layout, so `getClientRects` is stubbed to report one rect for
 * connected elements (that is what the module's visibility check reads), and
 * `scrollIntoView` is stubbed because jsdom does not implement it. Everything
 * else is the real module running against a real (jsdom) document through a
 * fake Page whose `evaluate` executes the callback directly.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BrowserEngine } from '../src/browser/engine.js';
import { updateProfileField } from '../src/browser/profileedit.js';
import { classifyWrite } from '../src/browser/write-status.js';
import { toRaw } from '../src/tools/profile-edit.js';

interface State {
  saveClicks: number;
  outsideSaveClicks: number;
  openCount: number;
  currentValue: string;
  headlineEl: HTMLTextAreaElement | null;
  firstNameEl: HTMLInputElement | null;
}

interface BootOptions {
  /** Markup for the dialog, re-rendered every time the editor is opened. */
  renderDialog: (state: State) => string;
  initialValue?: string;
  /** Extra page markup outside the dialog (decoys). */
  pageExtra?: string;
  /** Remove the dialog when Save is clicked (a normal successful save). */
  closeOnSave?: boolean;
  saveResponseStatus?: number;
}

function boot(options: BootOptions): { state: State; engine: BrowserEngine } {
  document.body.innerHTML = `
    <a aria-label="Edit intro" id="open">edit</a>
    ${options.pageExtra ?? ''}
    <div id="dialogs"></div>
  `;
  const dialogs = document.getElementById('dialogs') as HTMLElement;
  const state: State = {
    saveClicks: 0,
    outsideSaveClicks: 0,
    openCount: 0,
    currentValue: options.initialValue ?? '',
    headlineEl: null,
    firstNameEl: null,
  };

  const render = (): void => {
    dialogs.innerHTML = options.renderDialog(state);
    state.openCount += 1;
    state.headlineEl = dialogs.querySelector(
      'textarea[id*="headline" i]',
    ) as HTMLTextAreaElement | null;
    state.firstNameEl = dialogs.querySelector('#first-name') as HTMLInputElement | null;
    dialogs.querySelector('#save')?.addEventListener('click', () => {
      state.saveClicks += 1;
      if (state.headlineEl) state.currentValue = state.headlineEl.value;
      if (options.closeOnSave) dialogs.innerHTML = '';
    });
    dialogs.querySelector('#cancel')?.addEventListener('click', () => {
      dialogs.innerHTML = '';
    });
  };
  document.getElementById('open')?.addEventListener('click', render);

  const outsideSave = document.createElement('button');
  outsideSave.textContent = 'Save';
  outsideSave.addEventListener('click', () => {
    state.outsideSaveClicks += 1;
  });
  document.body.appendChild(outsideSave);

  const page = {
    goto: vi.fn(async () => undefined),
    evaluate: vi.fn(async (fn: unknown, arg?: unknown) => {
      // installEvalHelpers passes a raw string; the fake page has no __name need.
      if (typeof fn === 'string') return undefined;
      return (fn as (a: unknown) => unknown)(arg);
    }),
    waitForSelector: vi.fn(async (selector: string) => {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`timeout waiting for ${selector}`);
      return el;
    }),
    waitForTimeout: vi.fn(async () => undefined),
    waitForResponse: vi.fn(async () => ({
      status: () => options.saveResponseStatus ?? 200,
    })),
    waitForFunction: vi.fn(async (fn: (arg: unknown) => unknown, arg?: unknown) => {
      if (!fn(arg)) throw new Error('timeout');
      return true;
    }),
    close: vi.fn(async () => undefined),
  };
  const engine = {
    newPage: vi.fn(async () => page),
    assertPageSafe: vi.fn(async () => undefined),
  };
  return { state, engine: engine as unknown as BrowserEngine };
}

beforeEach(() => {
  Element.prototype.getClientRects = function (this: Element) {
    return (this.isConnected ? [{ width: 100, height: 20 }] : []) as unknown as DOMRectList;
  };
  Element.prototype.scrollIntoView = function () {};
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('profileedit field targeting', () => {
  it('fails closed without typing when the intended field selector misses', async () => {
    const { state, engine } = boot({
      renderDialog: () =>
        '<div role="dialog"><div contenteditable="true" id="mystery">KEEP ME</div><button id="save">Save</button></div>',
    });
    const outcome = await updateProfileField(engine, 'headline', 'new headline');

    expect(outcome.saveAttempted).toBe(false);
    expect(outcome.saved).toBe(false);
    expect(outcome.verified).toBe(false);
    expect(outcome.detail).toMatch(/headline/);
    expect(document.getElementById('mystery')?.textContent).toBe('KEEP ME');
    expect(state.saveClicks).toBe(0);
    expect(state.outsideSaveClicks).toBe(0);
  });

  it('ignores another editable field on the page and inside the dialog', async () => {
    const { state, engine } = boot({
      pageExtra: '<div contenteditable="true" id="outside">OUTSIDE TEXT</div>',
      renderDialog: () =>
        '<div role="dialog"><input id="first-name" value="Alice"><div contenteditable="true" id="notes">NOTES</div><button id="save">Save</button></div>',
    });
    const outcome = await updateProfileField(engine, 'headline', 'new headline');

    expect(outcome.saveAttempted).toBe(false);
    expect(document.getElementById('outside')?.textContent).toBe('OUTSIDE TEXT');
    expect((document.getElementById('notes') as HTMLElement).textContent).toBe('NOTES');
    expect(state.firstNameEl?.value).toBe('Alice');
    expect(state.saveClicks).toBe(0);
  });

  it('fails closed when no editor dialog is open', async () => {
    const { engine } = boot({
      pageExtra: '<div contenteditable="true" id="outside">OUTSIDE</div>',
      renderDialog: () => '<div id="not-a-dialog"></div>',
    });
    const outcome = await updateProfileField(engine, 'headline', 'new headline');
    expect(outcome.saveAttempted).toBe(false);
    expect(outcome.detail).toMatch(/dialog/i);
    expect(document.getElementById('outside')?.textContent).toBe('OUTSIDE');
  });

  it('writes only the intended field and saves through the dialog’s Save button', async () => {
    const { state, engine } = boot({
      initialValue: 'Old headline',
      closeOnSave: true,
      renderDialog: (s) => `
        <div role="dialog">
          <input id="first-name" value="Alice">
          <textarea id="headline-input">${s.currentValue}</textarea>
          <button id="save">Save</button>
          <button id="cancel">Cancel</button>
        </div>`,
    });
    const outcome = await updateProfileField(engine, 'headline', 'New headline');

    expect(outcome.saveAttempted).toBe(true);
    expect(outcome.saved).toBe(true);
    expect(outcome.verified).toBe(true);
    expect(outcome.previous).toBe('Old headline');
    expect(outcome.httpStatus).toBe(200);
    expect(state.saveClicks).toBe(1);
    expect(state.outsideSaveClicks).toBe(0);
    expect(state.firstNameEl?.value).toBe('Alice');
  });

  it('does not trust a re-read through a dialog that no longer holds the field', async () => {
    const { state, engine } = boot({
      initialValue: 'Old headline',
      closeOnSave: true,
      // After the save the editor re-opens without the headline field: the
      // verification must report "not verified", never read the wrong field.
      renderDialog: (s) =>
        s.openCount === 0
          ? '<div role="dialog"><textarea id="headline-input">Old headline</textarea><button id="save">Save</button><button id="cancel">Cancel</button></div>'
          : '<div role="dialog"><div contenteditable="true" id="notes">NOTES</div><button id="cancel">Cancel</button></div>',
    });
    const outcome = await updateProfileField(engine, 'headline', 'New headline');

    expect(outcome.saveAttempted).toBe(true);
    expect(outcome.verified).toBe(false);
    expect(outcome.detail).toMatch(/could not be found/i);
    expect(state.saveClicks).toBe(1);
  });

  it('keeps the full previous text and journals a post-Save non-verification as unknown', async () => {
    const longPrevious = 'x'.repeat(300);
    const { engine } = boot({
      initialValue: longPrevious,
      // Save is clicked but the editor never closes: not verified.
      closeOnSave: false,
      saveResponseStatus: 200,
      renderDialog: (s) =>
        `<div role="dialog"><textarea id="headline-input">${s.currentValue}</textarea><button id="save">Save</button></div>`,
    });
    const outcome = await updateProfileField(engine, 'headline', 'New headline');

    expect(outcome.saveAttempted).toBe(true);
    expect(outcome.saved).toBe(false);
    expect(outcome.verified).toBe(false);
    expect(outcome.previous).toBe(longPrevious);
    expect(outcome.previous).not.toContain('…');

    const raw = toRaw(outcome, 'urn:li:fsd_profile:ACoAAexample');
    expect(raw.status).toBe(200);
    expect(classifyWrite(raw, 'profile-edit').status).toBe('unknown');
  });

  it('journals an error banner after Save as unknown, not failed', async () => {
    const { engine } = boot({
      initialValue: 'Old headline',
      closeOnSave: false,
      renderDialog: () =>
        '<div role="dialog"><textarea id="headline-input">Old headline</textarea><button id="save">Save</button><p>Something went wrong</p></div>',
    });
    const outcome = await updateProfileField(engine, 'headline', 'New headline');

    expect(outcome.saveAttempted).toBe(true);
    expect(outcome.verified).toBe(false);
    expect(outcome.detail).toMatch(/Something went wrong/);
    expect(classifyWrite(toRaw(outcome, 'urn:li:fsd_profile:ACoAAexample'), 'profile-edit').status).toBe(
      'unknown',
    );
  });
});
