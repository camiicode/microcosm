// @vitest-environment jsdom
//
// P066-fix — CSS cascade test for HUD hit-testing.
//
// jsdom does not apply stylesheets from files, so this test parses the real
// stylesheets (in import order: main.css then hud.css) and resolves the
// winning `pointer-events` declaration for every HUD button with a small
// specificity/order cascade. It reproduces the P066 bug exactly: the
// `#ui-overlay > *` rule (1-0-0) used to beat `.hud-glass` (0-1-0) and left
// every panel transparent to the mouse, so no button could be clicked.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import { initModalSystem } from '../../modal';
import { initDock } from '../../dock/dock';
import type { GameState } from '../../../core/state';

/** Paths in cascade order: main.css is imported before hud.css. */
const STYLESHEETS = ['main.css', 'hud.css'].map((name) =>
  resolve(process.cwd(), 'src/styles', name),
);

interface Rule {
  selector: string;
  value: string;
  order: number;
}

/** Strip comments so braces inside them cannot break the scan. */
function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/** Split a selector list on commas that are not inside parentheses. */
function splitSelectorList(prelude: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of prelude) {
    if (char === '(') depth++;
    else if (char === ')') depth--;
    if (char === ',' && depth === 0) {
      out.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) out.push(current.trim());
  return out;
}

/**
 * Collect every top-level `pointer-events` declaration. At-rule blocks
 * (@media, @keyframes, @supports) are skipped and reported separately so the
 * test can refuse to run on a viewport-dependent cascade it does not model.
 */
function parsePointerEvents(
  css: string,
  startOrder: number,
): { rules: Rule[]; atRules: string[] } {
  const source = stripComments(css);
  const rules: Rule[] = [];
  const atRules: string[] = [];
  let order = startOrder;
  let depth = 0;
  let prelude = '';
  let block = '';

  for (const char of source) {
    if (char === '{') {
      depth++;
      if (depth === 1) {
        block = '';
        continue;
      }
    } else if (char === '}') {
      depth--;
      if (depth === 0) {
        const head = prelude.trim();
        if (head.startsWith('@')) {
          atRules.push(head.split(/\s+/)[0] ?? head);
        } else {
          const match = /(?:^|;)\s*pointer-events\s*:\s*([^;]+)/.exec(block);
          if (match) {
            const value = (match[1] ?? '').trim();
            for (const selector of splitSelectorList(head)) {
              rules.push({ selector, value, order: order++ });
            }
          }
        }
        prelude = '';
        continue;
      }
    }
    if (depth === 0) prelude += char;
    else block += char;
  }

  return { rules, atRules };
}

function specificity(selector: string): [number, number, number] {
  const ids = selector.match(/#[\w-]+/g)?.length ?? 0;
  const classes =
    (selector.match(/\.[\w-]+/g)?.length ?? 0) +
    (selector.match(/\[[^\]]*\]/g)?.length ?? 0) +
    (selector.match(/(^|[^:]):(?!:)[\w-]+/g)?.length ?? 0);
  const tags = selector.match(/(^|[\s>+~])[a-zA-Z][\w-]*/g)?.length ?? 0;
  return [ids, classes, tags];
}

/** Winning `pointer-events` for an element, or null when none applies. */
function resolvePointerEvents(element: Element, rules: Rule[]): string | null {
  let best: { value: string; spec: [number, number, number]; order: number } | null = null;

  for (const rule of rules) {
    // Pseudo-elements never affect the element's own hit-testing.
    if (rule.selector.includes('::')) continue;
    let matches = false;
    try {
      matches = element.matches(rule.selector);
    } catch {
      continue;
    }
    if (!matches) continue;

    const spec = specificity(rule.selector);
    const better =
      best === null ||
      spec[0] > best.spec[0] ||
      (spec[0] === best.spec[0] &&
        (spec[1] > best.spec[1] ||
          (spec[1] === best.spec[1] &&
            (spec[2] > best.spec[2] ||
              (spec[2] === best.spec[2] && rule.order > best.order)))));
    if (better) best = { value: rule.value, spec, order: rule.order };
  }

  return best?.value ?? null;
}

/** `pointer-events` is inherited: an element without a rule of its own
 *  takes the value of the nearest ancestor that declares one. */
function computedPointerEvents(element: Element, rules: Rule[]): string | null {
  let current: Element | null = element;
  while (current) {
    const own = resolvePointerEvents(current, rules);
    if (own !== null) return own;
    current = current.parentElement;
  }
  return null;
}

let rules: Rule[] = [];
const atRules: string[] = [];

beforeAll(() => {
  let order = 0;
  for (const file of STYLESHEETS) {
    const parsed = parsePointerEvents(readFileSync(file, 'utf8'), order);
    rules = rules.concat(parsed.rules);
    atRules.push(...parsed.atRules);
    order = rules.length + 1000;
  }

  // Real markup: index.html body + the dock built by its own module.
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
  document.body.innerHTML = body.replace(/<script[\s\S]*?<\/script>/g, '');

  initModalSystem({} as GameState);
  initDock();
});

describe('HUD hit-testing cascade (P066-fix)', () => {
  it('models a viewport-independent cascade', () => {
    const withPointerEvents = readFileSync(STYLESHEETS[1] as string, 'utf8')
      .split(/@media|@supports/)
      .slice(1)
      .some((block) => block.includes('pointer-events'));
    expect(withPointerEvents, 'pointer-events inside an at-rule: extend the parser').toBe(false);
    expect(atRules.length).toBeGreaterThan(0);
  });

  it('keeps the overlay itself click-through', () => {
    const overlay = document.getElementById('ui-overlay');
    expect(overlay).not.toBeNull();
    expect(resolvePointerEvents(overlay as Element, rules)).toBe('none');
  });

  it('keeps the viewport banner click-through', () => {
    const banner = document.getElementById('hud-viewport-warning');
    expect(resolvePointerEvents(banner as Element, rules)).toBe('none');
  });

  it('resolves pointer-events: auto for every HUD button', () => {
    // The dock is populated at runtime, so query after initDock().
    const buttons = Array.from(
      document.querySelectorAll<HTMLButtonElement>('#ui-overlay button'),
    );
    expect(
      buttons.length,
      'expected speed + settings + session + dock buttons',
    ).toBeGreaterThanOrEqual(13);

    const failing = buttons
      .map((button) => {
        const name =
          button.getAttribute('aria-label') ??
          button.dataset.dockId ??
          button.textContent?.trim() ??
          button.id;
        return { name, value: computedPointerEvents(button, rules) };
      })
      .filter((entry) => entry.value !== 'auto');

    expect(failing).toEqual([]);
  });

  it('resolves pointer-events: auto for every interactive panel', () => {
    for (const id of [
      'hud-topbar',
      'hud-speeds',
      'hud-session',
      'hud-dock',
      'hud-log',
      'hud-sidebar',
    ]) {
      const panel = document.getElementById(id);
      expect(panel, `#${id} missing from index.html`).not.toBeNull();
      expect(resolvePointerEvents(panel as Element, rules), `#${id}`).toBe('auto');
    }
  });

  it('does not let the pause overlay block the speed buttons', () => {
    // The overlay is appended to <body>, not to #ui-overlay, and it is
    // pointer-events: none, so the click reaches the HUD underneath.
    const pauseCss = readFileSync(STYLESHEETS[0] as string, 'utf8');
    const block = /\.pause-overlay\s*\{([^}]*)\}/.exec(pauseCss)?.[1] ?? '';
    expect(block).toContain('pointer-events: none');
  });
});
