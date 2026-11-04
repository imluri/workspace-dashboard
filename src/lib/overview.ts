import type { Person, Project } from '../data.ts';

export type OverviewQueue = {
  id: 'overdue' | 'review' | 'planned' | 'invitations';
  label: string;
  count: number;
  to: string;
  note: string;
};

/** Due dates are calendar days in this browser, with the entire due day available. */
export function isProjectOverdue(project: Project, now = new Date()): boolean {
  if (project.status === 'Complete' || !Number.isFinite(now.getTime())) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(project.due);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const due = new Date(year, month - 1, day);
  if (due.getFullYear() !== year || due.getMonth() !== month - 1 || due.getDate() !== day) {
    return false;
  }
  return due.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

export function buildOverview(projects: Project[], people: Person[], now = new Date()) {
  const active = projects.filter((project) => project.status !== 'Complete').length;
  const complete = projects.filter((project) => project.status === 'Complete').length;
  const review = projects.filter((project) => project.status === 'In review').length;
  const planned = projects.filter((project) => project.status === 'Planned').length;
  const invited = people.filter((person) => person.status === 'Invited').length;
  const overdue = projects.filter((project) => isProjectOverdue(project, now)).length;
  const queues: OverviewQueue[] = [
    {
      id: 'overdue',
      label: 'Overdue projects',
      count: overdue,
      to: '/projects?overdue=true',
      note: 'Unfinished projects due before today. Review the next step or delivery date.',
    },
    {
      id: 'review',
      label: 'Projects awaiting review',
      count: review,
      to: '/projects?status=In%20review',
      note: 'Review work before marking it complete.',
    },
    {
      id: 'planned',
      label: 'Projects ready to start',
      count: planned,
      to: '/projects?status=Planned',
      note: 'Move a planned project into progress.',
    },
    {
      id: 'invitations',
      label: 'Open demo invitations',
      count: invited,
      to: '/people?status=Invited',
      note: 'Invitation records only. No email has been sent.',
    },
  ];
  const sorted = queues
    .map((queue, index) => ({ queue, index }))
    .sort((a, b) => {
      const actionable = Number(b.queue.count > 0) - Number(a.queue.count > 0);
      if (actionable) return actionable;
      if (a.queue.count === 0) return a.index - b.index;
      return (
        Number(b.queue.id === 'overdue') - Number(a.queue.id === 'overdue') ||
        b.queue.count - a.queue.count ||
        a.index - b.index
      );
    })
    .map(({ queue }) => queue);
  return {
    active,
    complete,
    review,
    planned,
    invited,
    overdue,
    openQueueCount: queues.filter((queue) => queue.count > 0).length,
    queues: sorted,
  };
}
