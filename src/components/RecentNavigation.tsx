import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { IconClock } from '@tabler/icons-react';
import { dashboardConfig } from '../config';

const STORAGE_KEY = 'workspace.recent-pages.v1';
const VISIBLE_LIMIT = 3;
const HISTORY_LIMIT = VISIBLE_LIMIT + 1;
const pageLabels = new Map(
  dashboardConfig.navigation
    .flatMap((group) => group.items)
    .filter((item) => item.to !== '/')
    .map((item) => [item.to, item.label]),
);

function readHistory(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!Array.isArray(saved)) return [];
    const known = saved.filter(
      (path): path is string => typeof path === 'string' && pageLabels.has(path),
    );
    return [...new Set(known)].slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function RecentNavigation({ pathname }: { pathname: string }) {
  const [history, setHistory] = useState(readHistory);

  useEffect(() => {
    if (!pageLabels.has(pathname)) return;
    setHistory((previous) => {
      if (previous[0] === pathname) return previous;
      return [pathname, ...previous.filter((path) => path !== pathname)].slice(0, HISTORY_LIMIT);
    });
  }, [pathname]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Keep the current visit usable when browser storage is unavailable.
    }
  }, [history]);

  const visible = history.filter((path) => path !== pathname).slice(0, VISIBLE_LIMIT);
  if (!visible.length) return null;

  return (
    <section className="nav-group" aria-labelledby="recent-pages-heading">
      <p className="nav-group-label" id="recent-pages-heading">
        Recent
      </p>
      {visible.map((path) => (
        <Link key={path} to={path} className="nav-item">
          <IconClock aria-hidden="true" size={20} />
          <span>{pageLabels.get(path)}</span>
        </Link>
      ))}
    </section>
  );
}
