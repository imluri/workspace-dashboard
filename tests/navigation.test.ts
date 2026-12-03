import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import type { TestContext } from 'node:test';
import { createServer } from 'vite';
import { JSDOM } from 'jsdom';

// Compile the actual React component with the existing Vite pipeline. No browser
// downloads, service credentials, project data or external requests are required.
const server = await createServer({
  configFile: false,
  envDir: false,
  cacheDir: 'node_modules/.cache/navigation-tests',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: 'custom',
});
const fixture = (await server.ssrLoadModule(
  '/tests/fixtures/navigation.tsx',
)) as typeof import('./fixtures/navigation');
let cleanup = async () => {};
const saved = new Map<string, PropertyDescriptor | undefined>();
before(() => {
  for (const name of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLDialogElement',
    'MutationObserver',
    'matchMedia',
    'getComputedStyle',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'IS_REACT_ACT_ENVIRONMENT',
  ])
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
});
afterEach(async () => {
  await cleanup();
  for (const [name, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});
after(() => server.close());

async function setup(
  t: TestContext,
  { width = 1280, fine = true, reduced = false, native = true, recent = '' } = {},
) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const dom = new JSDOM(
    '<!doctype html><html><head><style>.nav-flyout[data-open]{display:block}.nav-flyout[hidden]{display:none!important}</style></head><body><div id="app"></div></body></html>',
    { url: 'https://workspace.example.test/' },
  );
  const win = dom.window,
    doc = win.document;
  if (recent) win.localStorage.setItem('workspace.recent-pages.v1', recent);
  Object.defineProperty(win, 'innerWidth', { value: width, writable: true });
  Object.defineProperty(win, 'innerHeight', { value: 720, writable: true });
  win.matchMedia = (query) => ({
    matches: query.includes('reduced-motion') ? reduced : fine,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => true,
  });
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  const raf = (callback: FrameRequestCallback) => {
    frames.set(++frameId, callback);
    return frameId;
  };
  const caf = (id: number) => {
    frames.delete(id);
  };
  for (const [name, value] of Object.entries({
    window: win,
    document: doc,
    navigator: win.navigator,
    HTMLElement: win.HTMLElement,
    HTMLDialogElement: win.HTMLDialogElement,
    MutationObserver: win.MutationObserver,
    matchMedia: win.matchMedia,
    getComputedStyle: win.getComputedStyle.bind(win),
    requestAnimationFrame: raf,
    cancelAnimationFrame: caf,
    IS_REACT_ACT_ENVIRONMENT: true,
  }))
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  let shown = 0,
    hidden = 0;
  if (native) {
    Object.defineProperty(win.HTMLElement.prototype, 'showPopover', {
      configurable: true,
      value(this: HTMLElement) {
        shown++;
        this.style.display = 'block';
      },
    });
    Object.defineProperty(win.HTMLElement.prototype, 'hidePopover', {
      configurable: true,
      value(this: HTMLElement) {
        hidden++;
        this.style.removeProperty('display');
      },
    });
  }
  Object.defineProperty(win.HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get() {
      return (this as HTMLElement).classList.contains('nav-flyout')
        ? Math.min(330, win.innerWidth - 24)
        : 200;
    },
  });
  Object.defineProperty(win.HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get() {
      const element = this as HTMLElement;
      return element.classList.contains('nav-flyout')
        ? 50 + element.querySelectorAll('a').length * 64
        : 44;
    },
  });
  win.HTMLElement.prototype.getBoundingClientRect = function () {
    const triggers = [...doc.querySelectorAll('.nav-group-trigger')],
      index = triggers.indexOf(this);
    const top = 180 + Math.max(0, index) * 70;
    // A scaled popup rect must not be used as its natural layout dimensions.
    const host = this.classList.contains('nav-flyout'),
      w = host ? this.offsetWidth * 0.99 : 220,
      h = host ? this.offsetHeight * 0.99 : 44;
    return {
      x: 12,
      y: top,
      left: 12,
      top,
      right: this.classList.contains('sidebar') ? 242 : 12 + w,
      bottom: top + h,
      width: w,
      height: h,
      toJSON() {},
    };
  };
  let root: ReturnType<typeof fixture.mount>;
  await fixture.act(async () => {
    root = fixture.mount(doc.getElementById('app')!);
  });
  let unmounted = false;
  const unmount = async () => {
    if (!unmounted) {
      await fixture.act(async () => root.unmount());
      unmounted = true;
    }
  };
  cleanup = async () => {
    await unmount();
    dom.window.close();
    t.mock.timers.reset();
  };
  const run = async (callback: () => void) => fixture.act(async () => callback());
  const pointer = async (
    element: Element,
    type = 'pointerover',
    pointerType = 'mouse',
    relatedTarget: Element | null = null,
  ) =>
    run(() => {
      const event = new win.MouseEvent(type, { bubbles: true, cancelable: true, relatedTarget });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      element.dispatchEvent(event);
    });
  const key = async (element: Element, key: string, options: KeyboardEventInit = {}) =>
    run(() =>
      element.dispatchEvent(
        new win.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }),
      ),
    );
  const click = async (element: Element) =>
    run(() =>
      element.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true })),
    );
  const tick = async (ms: number) => run(() => t.mock.timers.tick(ms));
  const triggers = [...doc.querySelectorAll<HTMLButtonElement>('.nav-group-trigger')];
  const host = () => doc.getElementById('workspace-navigation-flyout')!;
  return {
    win,
    doc,
    run,
    pointer,
    key,
    click,
    tick,
    triggers,
    host,
    frames,
    unmount,
    counts: () => ({ shown, hidden }),
  };
}

test('one mounted panel retargets on hover without a hide, re-show, focus steal or spring reset', async (t) => {
  const h = await setup(t);
  await h.run(() => h.doc.getElementById('work')!.focus());
  await h.pointer(h.triggers[0]);
  await h.tick(59);
  assert.equal(h.host().hidden, true);
  await h.tick(1);
  const host = h.host(),
    y = host.style.getPropertyValue('--ui-motion-y');
  assert.equal(host.style.height, '242px');
  await h.pointer(h.triggers[1]);
  await h.tick(60);
  assert.equal(h.host(), host);
  assert.equal(host.style.height, '178px');
  assert.equal(
    host.style.getPropertyValue('--ui-motion-y'),
    y,
    'retarget preserves the existing spring value before another frame',
  );
  assert.deepEqual(h.counts(), { shown: 1, hidden: 0 });
  assert.equal(h.doc.activeElement?.id, 'work');
  assert.deepEqual(
    [...host.querySelectorAll('a')].map((a) => a.getAttribute('href')),
    ['/elements', '/settings'],
  );
  assert.equal(h.doc.querySelectorAll('#workspace-navigation-flyout').length, 1);
  assert.equal(h.doc.querySelectorAll('#workspace-navigation-heading').length, 1);
  assert.equal(h.triggers[0].getAttribute('aria-expanded'), 'false');
  assert.equal(h.triggers[1].getAttribute('aria-controls'), host.id);
});

test('pointer gap grace cancels on panel entry or another group and the first hovered click confirms instead of closing', async (t) => {
  const h = await setup(t);
  await h.pointer(h.triggers[0]);
  await h.tick(60);
  await h.pointer(h.triggers[0], 'pointerout');
  await h.tick(100);
  await h.pointer(h.host());
  await h.tick(100);
  assert.equal(h.host().hidden, false);
  await h.run(() => h.triggers[0].focus());
  await h.click(h.triggers[0]);
  assert.equal(h.host().hidden, false);
  await h.pointer(h.triggers[1]);
  await h.tick(60);
  await h.run(() => h.triggers[1].focus());
  await h.click(h.triggers[1]);
  assert.deepEqual(h.counts(), { shown: 1, hidden: 0 });
  assert.equal(h.host().hidden, false);
  await h.click(h.triggers[1]);
  assert.equal(h.host().hidden, true);
  assert.equal(h.counts().hidden, 1);
});

test('keyboard navigation preserves focused content through pointer movement and restores or advances focus without trapping it', async (t) => {
  const h = await setup(t);
  await h.run(() => h.triggers[0].focus());
  await h.key(h.triggers[0], 'ArrowRight');
  let links = [...h.host().querySelectorAll('a')];
  assert.equal(h.doc.activeElement, links[0]);
  await h.key(links[0], 'End');
  assert.equal(h.doc.activeElement, links[2]);
  await h.key(links[2], 'ArrowDown');
  assert.equal(h.doc.activeElement, links[0]);
  await h.pointer(h.triggers[1]);
  await h.tick(60);
  await h.pointer(h.host(), 'pointerout');
  await h.tick(160);
  assert.equal(h.doc.activeElement, links[0]);
  assert.equal(h.host().hidden, false);
  assert.match(h.host().textContent!, /Your workspace/);
  await h.key(links[0], 'ArrowLeft');
  assert.equal(h.doc.activeElement, h.triggers[0]);
  assert.equal(h.host().hidden, true);
  await h.click(h.triggers[0]);
  await h.key(h.triggers[0], 'Tab');
  links = [...h.host().querySelectorAll('a')];
  assert.equal(h.doc.activeElement, links[0]);
  await h.key(links[0], 'Tab', { shiftKey: true });
  assert.equal(h.doc.activeElement, h.triggers[0]);
  await h.key(h.triggers[0], 'ArrowDown');
  links = [...h.host().querySelectorAll('a')];
  await h.run(() => links.at(-1)!.focus());
  await h.key(links.at(-1)!, 'Tab');
  assert.equal(h.doc.activeElement, h.triggers[1]);
  assert.equal(h.host().hidden, true);
});

test('native click focus changes preserve the shared host and route navigation closes it while keeping aria-current', async (t) => {
  const h = await setup(t);
  await h.run(() => h.triggers[0].focus());
  await h.click(h.triggers[0]);
  const host = h.host();
  await h.run(() => h.triggers[1].focus());
  await h.click(h.triggers[1]);
  assert.equal(h.host(), host);
  assert.deepEqual(h.counts(), { shown: 1, hidden: 0 });
  await h.click(host.querySelector('a')!);
  assert.equal(h.doc.getElementById('route')?.textContent, '/elements');
  assert.equal(h.host(), host);
  assert.equal(host.hidden, true);
  await h.click(h.triggers[1]);
  assert.equal(host.querySelector('[aria-current="page"]')?.getAttribute('href'), '/elements');
});

test('Recent gives three distinct shortcuts and hides the page that is already open', async (t) => {
  const h = await setup(t);
  const recentLinks = () => [
    ...h.doc.querySelectorAll<HTMLAnchorElement>('[aria-labelledby="recent-pages-heading"] a'),
  ];
  const openPage = async (group: number, path: string) => {
    await h.click(h.triggers[group]);
    await h.click(h.host().querySelector(`a[href="${path}"]`)!);
  };

  assert.equal(h.doc.getElementById('recent-pages-heading'), null);
  await openPage(0, '/projects');
  assert.equal(h.doc.getElementById('recent-pages-heading'), null);
  await openPage(0, '/people');
  await openPage(1, '/settings');
  await openPage(0, '/activity');
  assert.deepEqual(
    recentLinks().map((link) => link.getAttribute('href')),
    ['/settings', '/people', '/projects'],
  );
  assert.ok(recentLinks().every((link) => link.matches('.nav-item') && link.querySelector('svg')));

  await h.click(recentLinks()[0]);
  assert.equal(h.doc.getElementById('route')?.textContent, '/settings');
  assert.deepEqual(
    recentLinks().map((link) => link.getAttribute('href')),
    ['/activity', '/people', '/projects'],
  );

  await h.click(h.doc.querySelector('.grouped-navigation > a[href="/"]')!);
  assert.deepEqual(
    recentLinks().map((link) => link.getAttribute('href')),
    ['/settings', '/activity', '/people'],
  );
  assert.deepEqual(JSON.parse(h.win.localStorage.getItem('workspace.recent-pages.v1')!), [
    '/settings',
    '/activity',
    '/people',
    '/projects',
  ]);
});

test('Recent restores only configured page paths from browser storage', async (t) => {
  const h = await setup(t, {
    recent: JSON.stringify([
      '/',
      '/people',
      '/missing',
      '/people',
      '/projects?status=Planned',
      '/settings',
    ]),
  });
  assert.deepEqual(
    [...h.doc.querySelectorAll('[aria-labelledby="recent-pages-heading"] a')].map((link) =>
      link.getAttribute('href'),
    ),
    ['/people', '/settings'],
  );
});

test('coarse/touch and narrow viewports retain click and keyboard without hover or touching mobile search', async (t) => {
  const h = await setup(t, { fine: false, width: 800, native: false });
  await h.pointer(h.triggers[0], 'pointerover', 'touch');
  await h.tick(100);
  assert.equal(h.host().hidden, true);
  await h.click(h.triggers[0]);
  assert.equal(h.host().hidden, false);
  await h.click(h.triggers[0]);
  assert.equal(h.host().hidden, true);
  await h.key(h.triggers[0], 'ArrowDown');
  assert.equal(h.doc.activeElement, h.host().querySelector('a'));
  await h.key(h.doc.activeElement!, 'Escape');
  assert.equal(h.doc.activeElement, h.triggers[0]);
  assert.equal(h.host().hidden, true);
});

test('outside interactions, resize, blur and a modal cancel both an open panel and pending hover', async (t) => {
  const h = await setup(t);
  await h.pointer(h.triggers[0]);
  await h.tick(30);
  await h.run(() => {
    const dialog = h.doc.createElement('dialog');
    dialog.open = true;
    h.doc.body.append(dialog);
  });
  await h.tick(100);
  assert.equal(h.host().hidden, true);
  assert.equal(h.counts().shown, 0);
  await h.click(h.triggers[0]);
  assert.equal(h.host().hidden, true);
  await h.run(() => h.doc.querySelector('dialog')!.remove());
  await h.click(h.triggers[0]);
  await h.pointer(h.doc.getElementById('work')!, 'pointerdown');
  assert.equal(h.host().hidden, true);
  await h.click(h.triggers[0]);
  await h.run(() => h.win.dispatchEvent(new h.win.Event('resize')));
  assert.equal(h.host().hidden, true);
  await h.click(h.triggers[0]);
  await h.run(() => h.win.dispatchEvent(new h.win.Event('blur')));
  assert.equal(h.host().hidden, true);
  await h.click(h.triggers[0]);
  await h.key(h.triggers[0], 'k', { ctrlKey: true });
  assert.equal(h.host().hidden, true);
});

test('reduced motion uses final viewport coordinates without frames and unmount removes timers and listeners', async (t) => {
  const h = await setup(t, { reduced: true });
  await h.click(h.triggers[0]);
  assert.equal(h.frames.size, 0);
  assert.equal(h.host().style.getPropertyValue('--ui-motion-x'), '250.000px');
  assert.equal(h.host().style.getPropertyValue('--ui-motion-y'), '175.000px');
  await h.click(h.triggers[0]);
  await h.pointer(h.triggers[1]);
  await h.unmount();
  t.mock.timers.tick(100);
  assert.equal(h.doc.querySelector('.nav-flyout'), null);
});
