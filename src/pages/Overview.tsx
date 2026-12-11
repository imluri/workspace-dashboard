import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  IconPlus,
  IconUserPlus,
  IconDownload,
  IconChevronDown,
  IconAdjustments,
} from '@tabler/icons-react';
import { useWorkspace, downloadCsv } from '../store';
import {
  ActionDialog,
  Avatar,
  AvatarStack,
  Badge,
  Button,
  Card,
  PageHeading,
  Progress,
  StatusBadge,
} from '../components/ui';
import { ProjectDialog, PersonDialog } from '../components/RecordDialogs';
import { OperationalSnapshot } from '../components/OperationalSnapshot';
import { formatDate } from '../data';
import { revealPortalElements } from '../lib/motion';
import { buildOverview } from '../lib/overview';
import '../styles/overview-decision.css';

const sections = {
  shortcuts: 'Quick actions',
  analytics: 'Example reports',
  desks: 'Work areas',
  overview: 'At a glance',
  queues: 'Work queues',
  projects: 'Project table',
  activity: 'Recent activity',
};
type Section = keyof typeof sections;

const areas = [
  {
    title: 'Projects and delivery',
    links: [
      { label: 'Projects', to: '/projects' },
      { label: 'Activity', to: '/activity' },
    ],
  },
  {
    title: 'People and settings',
    links: [
      { label: 'People', to: '/people' },
      { label: 'Settings', to: '/settings' },
      { label: 'Appearance', to: '/settings?section=appearance' },
    ],
  },
  {
    title: 'Interface examples',
    links: [
      { label: 'Elements', to: '/elements' },
      { label: 'Forms', to: '/elements?section=forms' },
      { label: 'Tables', to: '/elements?section=tables' },
      { label: 'Buttons', to: '/elements?section=buttons' },
      { label: 'Dialogs and feedback', to: '/elements?section=feedback' },
    ],
  },
];

function readHidden(): Section[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('workspace.overview.hidden.v1') || '[]');
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (key): key is Section => typeof key === 'string' && Object.hasOwn(sections, key),
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}

export function Overview() {
  const { data, toast } = useWorkspace();
  const [projectOpen, setProjectOpen] = useState(false);
  const [personOpen, setPersonOpen] = useState(false);
  const [hidden, setHidden] = useState(readHidden);
  const [today, setToday] = useState(() => new Date());
  const [queueJump, setQueueJump] = useState(0);
  useEffect(() => {
    revealPortalElements();
  }, [hidden]);
  useEffect(() => {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const updateDate = () => {
      const current = new Date();
      if (current.toDateString() !== today.toDateString()) setToday(current);
    };
    const timer = window.setTimeout(updateDate, midnight.getTime() - now.getTime());
    window.addEventListener('focus', updateDate);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', updateDate);
    };
  }, [today]);
  useEffect(() => {
    if (!queueJump) return;
    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById('attention-heading');
      heading?.focus({ preventScroll: true });
      heading?.scrollIntoView({
        block: 'start',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [queueJump]);
  const { active, complete, review, invited, overdue, openQueueCount, queues } = buildOverview(
    data.projects,
    data.people,
    today,
  );
  const pendingQueues = queues.filter((queue) => queue.count > 0);
  const clearQueues = queues.filter((queue) => queue.count === 0);
  const show = (key: Section) => !hidden.includes(key);
  const customize = (next: Section[]) => {
    setHidden(next);
    try {
      localStorage.setItem('workspace.overview.hidden.v1', JSON.stringify(next));
    } catch {
      toast('Display preferences apply for this visit. Browser storage is unavailable.', 'info');
    }
  };
  const openQueues = () => {
    customize(hidden.filter((key) => key !== 'queues'));
    setQueueJump((jump) => jump + 1);
  };
  const exportOverview = () => {
    downloadCsv('workspace-overview.csv', [
      ['Metric', 'Value', 'Basis'],
      [
        'Open work queues',
        openQueueCount,
        'Queue categories with pending local demo records; not a total of tasks',
      ],
      ['Active projects', active, 'Current browser demo records; excludes Complete'],
      ['Complete projects', complete, 'Current browser demo records'],
      ['Projects needing review', review, 'Current browser demo records; In review status'],
      ['Team members', data.people.length, 'Current browser demo records; includes invitations'],
      ['Open invitations', invited, 'Demo only; no email sent'],
      [
        'Overdue projects',
        overdue,
        'Non-complete projects with a due date before today in this browser',
      ],
      ['Issued invoices (USD)', 24000, 'Fixed fictional example; excludes void invoices'],
      ['Recorded receipts (USD)', 18500, 'Fixed fictional example; not bank settlement'],
      ['Outstanding (USD)', 5500, 'Fixed fictional example'],
      [
        'Booked space hours',
        86,
        'Fixed fictional example; 1–28 November 2026; overlaps counted once',
      ],
      ['Exported at', new Date().toISOString(), 'Browser time; no backend connection'],
    ]);
    toast('Overview CSV downloaded. Display preferences do not change the export.');
  };
  return (
    <div className="decision-overview">
      <PageHeading
        title="Overview"
        actions={
          <ActionDialog
            title="View options"
            trigger={
              <>
                <IconAdjustments size={16} aria-hidden="true" /> View options
              </>
            }
          >
            {() => (
              <>
                <fieldset className="overview-options">
                  <legend>Show on this browser</legend>
                  {Object.entries(sections).map(([key, label]) => (
                    <label key={key} className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        data-autofocus={key === 'shortcuts' ? '' : undefined}
                        checked={show(key as Section)}
                        onChange={(event) =>
                          customize(
                            event.target.checked
                              ? hidden.filter((item) => item !== key)
                              : [...hidden, key as Section],
                          )
                        }
                      />
                      {label}
                    </label>
                  ))}
                </fieldset>
                <div className="dialog-actions overview-options-actions">
                  <Button variant="secondary" onClick={() => customize([])}>
                    Restore all sections
                  </Button>
                  <Button variant="secondary" onClick={exportOverview}>
                    <IconDownload size={16} aria-hidden="true" /> Download overview CSV
                  </Button>
                </div>
              </>
            )}
          </ActionDialog>
        }
      />

      <section
        className="decision-summary"
        hidden={!show('overview')}
        aria-labelledby="overview-heading"
      >
        <div className="section-heading">
          <h2 id="overview-heading">At a glance</h2>
        </div>
        <dl className="decision-metrics">
          <div className="decision-metric decision-metric--primary" data-motion-enter>
            <dt>
              <button type="button" onClick={openQueues} aria-controls="work-queues">
                Open work queues
              </button>
            </dt>
            <dd className="decision-metric-value">{openQueueCount}</dd>
          </div>
          <div className="decision-metric" data-motion-enter>
            <dt>
              <Link to="/projects?active=true">Active projects</Link>
            </dt>
            <dd className="decision-metric-value">{active}</dd>
          </div>
          <div className="decision-metric" data-motion-enter>
            <dt>
              <Link to="/people">People</Link>
            </dt>
            <dd className="decision-metric-value">{data.people.length}</dd>
          </div>
          <div className="decision-metric" data-motion-enter>
            <dt>
              <Link to="/projects?status=In%20review">Projects in review</Link>
            </dt>
            <dd className="decision-metric-value">{review}</dd>
          </div>
        </dl>
      </section>

      <div className="decision-primary-grid" hidden={!show('queues') && !show('shortcuts')}>
        <section
          className="decision-attention"
          id="work-queues"
          hidden={!show('queues')}
          aria-labelledby="attention-heading"
        >
          <h2 id="attention-heading" tabIndex={-1}>
            Needs attention
          </h2>
          {pendingQueues.length ? (
            <ul className="decision-pending-queues">
              {pendingQueues.map((queue) => (
                <li key={queue.id}>
                  <Link className="decision-queue-link" to={queue.to}>
                    <span className="decision-queue-label">{queue.label}</span>
                    <strong className={queue.id === 'overdue' ? 'decision-overdue' : undefined}>
                      {queue.count}
                    </strong>
                    <small>{queue.note}</small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="decision-queues-clear" role="status">
              No pending work.
            </p>
          )}
          {clearQueues.length > 0 && (
            <details className="decision-clear-queues">
              <summary>
                {clearQueues.length} {clearQueues.length === 1 ? 'queue clear' : 'queues clear'}{' '}
                <IconChevronDown size={16} aria-hidden="true" focusable="false" />
              </summary>
              <ul>
                {clearQueues.map((queue) => (
                  <li key={queue.id}>
                    <Link to={queue.to}>{queue.label}</Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {pendingQueues.length > 1 && (
            <p className="decision-queue-basis">A project can appear in more than one queue.</p>
          )}
        </section>
        <section hidden={!show('shortcuts')} aria-labelledby="quick-actions-heading">
          <h2 id="quick-actions-heading">Quick actions</h2>
          <div className="decision-actions">
            <Button onClick={() => setProjectOpen(true)}>
              <IconPlus size={18} aria-hidden="true" /> New project
            </Button>
            <Button variant="secondary" onClick={() => setPersonOpen(true)}>
              <IconUserPlus size={18} aria-hidden="true" /> Add teammate
            </Button>
          </div>
        </section>
      </div>

      <section
        className="decision-work-areas"
        hidden={!show('desks')}
        aria-labelledby="work-areas-heading"
      >
        <h2 id="work-areas-heading">Work areas</h2>
        <div className="decision-work-area-links">
          {areas.map((area) => (
            <div key={area.title}>
              <h3>{area.title}</h3>
              <ul>
                {area.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <div hidden={!show('projects')}>
        <Card className="projects-preview">
          <div className="panel-heading">
            <h2>Active projects</h2>
            <Link className="text-link" to="/projects">
              All projects
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Team</th>
                  <th>Status</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {data.projects
                  .filter((p) => p.status !== 'Complete')
                  .slice(0, 3)
                  .map((project) => (
                    <tr key={project.id}>
                      <td data-label="Project">
                        <Link to="/projects" className="project-name">
                          {project.name}
                        </Link>
                        <small className="cell-subtitle">
                          {project.workspaceTeam ? `${project.workspaceTeam} · ` : ''}Due{' '}
                          {formatDate(project.due)}
                        </small>
                      </td>
                      <td data-label="Team">
                        <AvatarStack names={project.team} />
                      </td>
                      <td data-label="Status">
                        <StatusBadge status={project.status} />
                      </td>
                      <td data-label="Progress">
                        <div className="table-progress">
                          <Progress value={project.progress} label={`${project.name} progress`} />
                          <span>{project.progress}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
            {active === 0 && (
              <p className="table-empty">No active projects. Create a project to get started.</p>
            )}
          </div>
        </Card>
      </div>
      <div hidden={!show('activity')}>
        <Card className="activity-preview">
          <div className="panel-heading">
            <h2>Recent activity</h2>
            <Link to="/activity" className="text-link">
              All activity
            </Link>
          </div>
          {data.activity.length === 0 && (
            <p className="table-empty">
              No local activity yet. Create a project or add a teammate to get started.
            </p>
          )}
          {data.activity.slice(0, 2).map((item) => (
            <div className="activity-preview-row" key={item.id}>
              <Avatar name={item.person} tone={item.tone} />
              <p>
                <strong>{item.person}</strong> {item.action} <strong>{item.subject}</strong>
              </p>
              <Badge tone="neutral">{item.category}</Badge>
            </div>
          ))}
        </Card>
      </div>
      <OperationalSnapshot hidden={!show('analytics')} />
      {hidden.length === Object.keys(sections).length && (
        <Card className="empty-state">
          <h2>Your overview is hidden</h2>
          <p>Restore the sections whenever you need them.</p>
          <Button onClick={() => customize([])}>Restore all sections</Button>
        </Card>
      )}
      <ProjectDialog open={projectOpen} onClose={() => setProjectOpen(false)} />
      <PersonDialog open={personOpen} onClose={() => setPersonOpen(false)} />
    </div>
  );
}
