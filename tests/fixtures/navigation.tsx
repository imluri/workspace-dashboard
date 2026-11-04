import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useLocation } from 'react-router';
import { GroupedNavigation } from '../../src/components/GroupedNavigation';

export { act };
export function mount(container: HTMLElement) {
  const root = createRoot(container);
  function CurrentRoute() {
    return <output id="route">{useLocation().pathname}</output>;
  }
  root.render(
    <MemoryRouter>
      <aside className="sidebar">
        <GroupedNavigation />
      </aside>
      <button id="after-navigation">After navigation</button>
      <button id="work">Work area</button>
      <CurrentRoute />
    </MemoryRouter>,
  );
  return root;
}
