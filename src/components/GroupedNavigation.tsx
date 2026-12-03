import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { IconChevronRight, IconLayoutDashboard } from '@tabler/icons-react';
import { dashboardConfig } from '../config';
import { animatePortalElement } from '../lib/motion';
import { RecentNavigation } from './RecentNavigation';

const FLYOUT_ID = 'workspace-navigation-flyout';
const HEADING_ID = 'workspace-navigation-heading';
type OpenMode = 'hover' | 'explicit' | 'keyboard';

/** A single mounted panel follows the selected work area, preserving its spring. */
export function GroupedNavigation({ onOpen }: { onOpen?: () => void }) {
  const location = useLocation();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const current = useRef<number | null>(null);
  const lastGroup = useRef(0);
  const hoverOpened = useRef(false);
  const surfaceOpen = useRef(false);
  const focusRequested = useRef(false);
  const intent = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const cancelTimers = useCallback(() => {
    clearTimeout(intent.current);
    clearTimeout(leaving.current);
    intent.current = leaving.current = undefined;
  }, []);
  const close = useCallback(
    (restoreFocus = false) => {
      cancelTimers();
      const trigger = current.current === null ? null : triggers.current[current.current];
      const ownsFocus =
        panel.current?.contains(document.activeElement) || trigger === document.activeElement;
      current.current = null;
      hoverOpened.current = false;
      focusRequested.current = false;
      setOpenIndex(null);
      if (restoreFocus && ownsFocus) trigger?.focus({ preventScroll: true });
    },
    [cancelTimers],
  );
  const visibleLinks = () => [
    ...(panel.current?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? []),
  ];
  const blockingLayer = () =>
    Boolean(document.querySelector('dialog[open]') || window.portalLayers?.top());
  const open = useCallback(
    (index: number, mode: OpenMode) => {
      cancelTimers();
      if (blockingLayer() || !triggers.current[index]) return;
      if (mode === 'hover' && panel.current?.contains(document.activeElement)) return;
      hoverOpened.current = mode === 'hover';
      focusRequested.current = mode === 'keyboard';
      lastGroup.current = index;
      if (current.current === index && mode === 'keyboard')
        visibleLinks()[0]?.focus({ preventScroll: true });
      current.current = index;
      setOpenIndex(index);
      onOpenRef.current?.();
    },
    [cancelTimers],
  );
  const activate = (index: number) => {
    if (current.current === index && !hoverOpened.current) close();
    else open(index, 'explicit');
  };
  const hover = (index: number, pointerType: string) => {
    if (
      pointerType === 'touch' ||
      window.innerWidth <= 860 ||
      !matchMedia('(hover: hover) and (pointer: fine)').matches
    )
      return;
    cancelTimers();
    if (current.current !== index) intent.current = setTimeout(() => open(index, 'hover'), 60);
  };
  const leave = (pointerType: string) => {
    if (
      pointerType === 'touch' ||
      window.innerWidth <= 860 ||
      !matchMedia('(hover: hover) and (pointer: fine)').matches
    )
      return;
    cancelTimers();
    leaving.current = setTimeout(() => {
      leaving.current = undefined;
      if (!panel.current?.contains(document.activeElement)) close();
    }, 160);
  };

  useLayoutEffect(() => {
    const host = panel.current;
    if (!host) return;
    if (openIndex === null) {
      if (surfaceOpen.current && typeof host.hidePopover === 'function') {
        try {
          host.hidePopover();
        } catch {
          /* The browser may already have closed it. */
        }
      }
      surfaceOpen.current = false;
      return;
    }
    const trigger = triggers.current[openIndex];
    if (!trigger) return;
    const first = !surfaceOpen.current;
    if (first) {
      host.style.visibility = 'hidden';
      if (typeof host.showPopover === 'function') {
        try {
          host.showPopover();
        } catch {
          /* The ordinary fixed-position panel remains a fallback. */
        }
      } else host.removeAttribute('popover');
      surfaceOpen.current = true;
    }
    host.scrollTop = 0;
    host.style.maxHeight = `${Math.max(1, window.innerHeight - 24)}px`;
    host.style.maxWidth = `${Math.max(1, window.innerWidth - 24)}px`;
    const previousHeight = host.style.height;
    host.style.height = 'auto';
    // Layout dimensions ignore the entry spring's scale. The stable gutter
    // remains reserved in this measurement and when a shorter group is shown.
    const natural = getComputedStyle(host);
    const width = parseFloat(natural.width) || host.offsetWidth || 330;
    const height = Math.min(
      Math.max(1, window.innerHeight - 24),
      Math.ceil(parseFloat(natural.height) || host.offsetHeight || host.scrollHeight || 160),
    );
    host.style.height = previousHeight || `${height}px`;
    if (previousHeight) void host.offsetHeight;
    host.style.height = `${height}px`;
    const rect = trigger.getBoundingClientRect();
    const edge = trigger.closest('.sidebar')?.getBoundingClientRect().right ?? rect.right;
    const right = edge + 8;
    const x = Math.max(
      12,
      Math.min(
        right + width <= window.innerWidth - 12 ? right : rect.left - width - 8,
        window.innerWidth - width - 12,
      ),
    );
    const y = Math.max(12, Math.min(rect.top - 5, window.innerHeight - height - 12));
    void animatePortalElement(
      host,
      { x, y, opacity: 1, scale: 1 },
      first
        ? { initial: { x: x - 5, y: y + 3, opacity: 0.6, scale: 0.99 }, response: 0.25, damping: 1 }
        : { response: 0.28, damping: 1 },
    );
    host.style.removeProperty('visibility');
    if (focusRequested.current) {
      visibleLinks()[0]?.focus({ preventScroll: true });
      focusRequested.current = false;
    }
  }, [openIndex]);

  useEffect(() => {
    close();
  }, [location.key, close]);
  useEffect(() => {
    const isTrigger = (target: EventTarget | null) =>
      triggers.current.some((trigger) => trigger?.contains(target as Node));
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node) && !isTrigger(event.target)) close();
    };
    const keydown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') close();
      if (event.key === 'Escape' && current.current !== null && !blockingLayer()) {
        event.preventDefault();
        close(true);
      }
    };
    const focusout = (event: FocusEvent) => {
      if (
        current.current !== null &&
        event.relatedTarget &&
        (panel.current?.contains(event.target as Node) || isTrigger(event.target)) &&
        !panel.current?.contains(event.relatedTarget as Node) &&
        !isTrigger(event.relatedTarget)
      )
        close();
    };
    const scroll = (event: Event) => {
      if (!panel.current?.contains(event.target as Node)) close();
    };
    const closeExternal = (event: MouseEvent) => {
      if ((event.target as Element).closest('.account-profile,.search-trigger')) close();
    };
    const dismiss = () => close();
    const visibility = () => {
      if (document.visibilityState === 'hidden') close();
    };
    const observer = new MutationObserver(() => {
      if (blockingLayer() || document.querySelector('.account-menu')) close();
    });
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['open'],
    });
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', keydown);
    document.addEventListener('focusout', focusout);
    document.addEventListener('scroll', scroll, true);
    document.addEventListener('click', closeExternal);
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('resize', dismiss);
    window.addEventListener('blur', dismiss);
    const host = panel.current;
    return () => {
      cancelTimers();
      observer.disconnect();
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('focusout', focusout);
      document.removeEventListener('scroll', scroll, true);
      document.removeEventListener('click', closeExternal);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('resize', dismiss);
      window.removeEventListener('blur', dismiss);
      if (surfaceOpen.current) {
        try {
          host?.hidePopover?.();
        } catch {
          /* Detached host. */
        }
      }
      surfaceOpen.current = false;
    };
  }, [cancelTimers, close]);

  const keyOnTrigger = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (['ArrowDown', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      open(index, 'keyboard');
    } else if (event.key === 'Tab' && !event.shiftKey && current.current === index) {
      event.preventDefault();
      visibleLinks()[0]?.focus();
    }
    // Native buttons generate one click for Enter/Space, including hover confirmation.
  };
  const keyInPanel = (event: KeyboardEvent<HTMLDivElement>) => {
    const links = visibleLinks(),
      index = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (['ArrowLeft', 'Escape'].includes(event.key)) {
      event.preventDefault();
      close(true);
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) && links.length) {
      event.preventDefault();
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? links.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    } else if (event.key === 'Tab' && event.shiftKey && index === 0) {
      event.preventDefault();
      close(true);
    } else if (event.key === 'Tab' && !event.shiftKey && index === links.length - 1) {
      const controls = [
        ...document.querySelectorAll<HTMLElement>(
          'a[href],button,input,select,textarea,summary,[tabindex]',
        ),
      ].filter(
        (element) =>
          element.tabIndex >= 0 &&
          !element.matches(':disabled') &&
          !element.closest('[hidden],[inert]') &&
          !panel.current?.contains(element),
      );
      const trigger = current.current === null ? null : triggers.current[current.current];
      const next = trigger ? controls[controls.indexOf(trigger) + 1] : null;
      close();
      if (next) {
        event.preventDefault();
        next.focus();
      }
    }
  };
  const group = dashboardConfig.navigation[openIndex ?? lastGroup.current];
  return (
    <div className="grouped-navigation">
      <RecentNavigation pathname={location.pathname} />
      <Link
        to="/"
        className={`nav-item ${location.pathname === '/' ? 'active' : ''}`}
        aria-current={location.pathname === '/' ? 'page' : undefined}
      >
        <IconLayoutDashboard size={20} />
        <span>Overview</span>
      </Link>
      <p className="nav-group-label">Work areas</p>
      {dashboardConfig.navigation.map((group, index) => {
        const items = group.items.filter((item) => item.to !== '/');
        if (!items.length) return null;
        const selected = items.some((item) => item.to === location.pathname),
          GroupIcon = items[0].icon;
        return (
          <button
            key={group.label}
            data-nav-trigger
            ref={(element) => {
              triggers.current[index] = element;
            }}
            type="button"
            className={`nav-item nav-group-trigger ${selected ? 'active' : ''}`}
            aria-expanded={openIndex === index}
            aria-controls={FLYOUT_ID}
            onPointerEnter={(event) => hover(index, event.pointerType)}
            onPointerLeave={(event) => leave(event.pointerType)}
            onClick={() => activate(index)}
            onKeyDown={(event) => keyOnTrigger(event, index)}
          >
            <GroupIcon size={20} />
            <span>{group.label}</span>
            <IconChevronRight aria-hidden="true" size={16} />
          </button>
        );
      })}
      {createPortal(
        <div
          ref={panel}
          id={FLYOUT_ID}
          className="nav-flyout"
          popover="manual"
          role="region"
          aria-labelledby={HEADING_ID}
          hidden={openIndex === null}
          data-open={openIndex === null ? undefined : ''}
          onPointerEnter={cancelTimers}
          onPointerLeave={(event) => leave(event.pointerType)}
          onKeyDown={keyInPanel}
        >
          <p className="nav-group-label" id={HEADING_ID}>
            {group.label}
          </p>
          <nav aria-label={group.label}>
            {group.items
              .filter((item) => item.to !== '/')
              .map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`nav-item ${location.pathname === item.to ? 'active' : ''}`}
                  aria-current={location.pathname === item.to ? 'page' : undefined}
                  onClick={() => close()}
                >
                  <item.icon size={19} />
                  <span>
                    <strong>{item.label}</strong>
                    <small>{item.description}</small>
                  </span>
                </Link>
              ))}
          </nav>
        </div>,
        document.body,
      )}
    </div>
  );
}
