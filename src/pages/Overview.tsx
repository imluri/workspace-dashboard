import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  IconArrowUpRight,
  IconPlus,
  IconUserPlus,
  IconFolder,
  IconUsers,
  IconChartBar,
  IconPalette,
  IconDownload,
  IconArrowRight,
  IconArrowDown,
  IconChevronDown,
  IconCheck,
  IconCalendar,
  IconRefresh,
  IconAdjustments,
} from '@tabler/icons-react';
import { useWorkspace, downloadCsv } from '../store';
import {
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
  analytics: 'Operational summaries',
  desks: 'Work areas',
  overview: 'At a glance',
  queues: 'Work queues',
  projects: 'Project table',
  activity: 'Recent activity',
};
type Section = keyof typeof sections;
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
  const { data, preferences, toast } = useWorkspace();
  const [projectOpen, setProjectOpen] = useState(false);
  const [personOpen, setPersonOpen] = useState(false);
  const [hidden, setHidden] = useState(readHidden);
  const [updatedAt, setUpdatedAt] = useState(() => new Date());
  const [refreshed, setRefreshed] = useState(false);
  const [queueJump, setQueueJump] = useState(0);
  useEffect(() => {
    revealPortalElements();
  }, [hidden]);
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
  const actions = [
    {
      label: 'New project',
      sub: 'Create without leaving this page',
      icon: IconPlus,
      tone: 'teal',
      action: () => setProjectOpen(true),
    },
    {
      label: 'Add teammate',
      sub: 'Prepare a demo invitation',
      icon: IconUserPlus,
      tone: 'violet',
      action: () => setPersonOpen(true),
    },
    {
      label: 'View activity',
      sub: 'Catch up with your workspace',
      icon: IconChartBar,
      tone: 'blue',
      to: '/activity',
    },
    {
      label: 'Explore elements',
      sub: 'Forms, tables and layered dialogs',
      icon: IconPalette,
      tone: 'rose',
      to: '/elements',
    },
  ];
  const areas = [
    {
      title: 'Projects & delivery',
      description: 'Plan work, track progress and manage delivery.',
      icon: IconFolder,
      tone: 'teal',
      links: [
        { label: 'Project register', to: '/projects' },
        { label: 'Delivery activity', to: '/activity' },
        { label: 'Project table elements', to: '/elements?section=tables' },
      ],
    },
    {
      title: 'People & workspace',
      description: 'Teammates, invitations and local preferences.',
      icon: IconUsers,
      tone: 'violet',
      links: [
        { label: 'Team directory', to: '/people' },
        { label: 'Workspace preferences', to: '/settings' },
        { label: 'Appearance', to: '/settings?section=appearance' },
      ],
    },
    {
      title: 'Reports & insights',
      description: 'A clear view of current work and activity.',
      icon: IconChartBar,
      tone: 'blue',
      links: [
        { label: 'Activity timeline', to: '/activity' },
        { label: 'Projects in motion', to: '/projects' },
        { label: 'Feedback elements', to: '/elements?section=feedback' },
      ],
    },
    {
      title: 'Your building blocks',
      description: 'Reusable elements for the next business.',
      icon: IconPalette,
      tone: 'rose',
      links: [
        { label: 'Interface elements', to: '/elements' },
        { label: 'Forms & inputs', to: '/elements?section=forms' },
        { label: 'Buttons & actions', to: '/elements?section=buttons' },
      ],
    },
  ];
  return (
    <div className="decision-overview">
      <PageHeading
        eyebrow="Your workspace"
        title={`Hello, ${preferences.name.trim().split(/\s+/)[0] || 'there'}.`}
        description="Your next steps and current work, saved in this browser."
        actions={
          <div className="decision-header-meta">
            <div className="date-chip">
              <IconCalendar size={16} />
              {new Intl.DateTimeFormat('en', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              }).format(new Date())}
            </div>
            <div className="overview-controls decision-controls">
              <span className="decision-updated">
                Updated{' '}
                <time dateTime={updatedAt.toISOString()}>
                  {updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </time>
              </span>
              <Button
                variant="secondary"
                onClick={() => {
                  setUpdatedAt(new Date());
                  setRefreshed(true);
                  toast('Overview reflects the current local demo records.', 'info');
                }}
              >
                <IconRefresh size={16} /> Refresh
                {refreshed && <IconCheck size={16} aria-label="Updated" />}
              </Button>
              <details
                className="overview-customize"
                onKeyDown={(event) => {
                  if (event.key !== 'Escape') return;
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector('summary')?.focus();
                }}
              >
                <summary>
                  <IconAdjustments size={16} /> View options
                  <IconChevronDown size={14} aria-hidden="true" focusable="false" />
                </summary>
                <fieldset data-motion-panel>
                  <legend>Show on this browser</legend>
                  {Object.entries(sections).map(([key, label]) => (
                    <label key={key}>
                      <input
                        type="checkbox"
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
                  <Button variant="secondary" onClick={() => customize([])}>
                    Restore all sections
                  </Button>
                  <Button className="decision-download" variant="ghost" onClick={exportOverview}>
                    <IconDownload size={16} /> Download overview CSV
                  </Button>
                  <p>Display preferences only. They do not grant access or change exports.</p>
                </fieldset>
              </details>
            </div>
          </div>
        }
      />

      <section
        className="decision-summary"
        hidden={!show('overview')}
        aria-labelledby="overview-heading"
      >
        <div className="section-heading">
          <h2 id="overview-heading">At a glance</h2>
          <span className="text-muted">Current local demo records</span>
        </div>
        <dl className="decision-metrics">
          <div className="decision-metric decision-metric--primary" data-motion-enter>
            <dt>
              <button type="button" onClick={openQueues} aria-controls="attention-heading">
                Open work queues <IconArrowUpRight size={16} />
              </button>
            </dt>
            <dd className="decision-metric-value">{openQueueCount}</dd>
            <dd className="decision-metric-note">Queues with pending work, not a task total</dd>
          </div>
          <div className="decision-metric" data-motion-enter>
            <dt>
              <Link to="/projects?active=true">
                Active projects <IconArrowUpRight size={16} />
              </Link>
            </dt>
            <dd className="decision-metric-value">{active}</dd>
            <dd className="decision-metric-note">Excludes projects marked Complete</dd>
          </div>
          <div className="decision-metric" data-motion-enter>
            <dt>
              <Link to="/people">
                Team members <IconArrowUpRight size={16} />
              </Link>
            </dt>
            <dd className="decision-metric-value">{data.people.length}</dd>
            <dd className="decision-metric-note">Includes local invitation records</dd>
          </div>
          <div className="decision-metric" data-motion-enter>
            <dt>
              <Link to="/projects?status=In%20review">
                Projects in review <IconArrowUpRight size={16} />
              </Link>
            </dt>
            <dd className="decision-metric-value">{review}</dd>
            <dd className="decision-metric-note">Currently marked In review</dd>
          </div>
        </dl>
      </section>

      <div
        className={`decision-primary-grid ${!show('queues') ? 'decision-primary-grid--without-queues' : ''}`}
      >
        <section
          className="decision-queue-section"
          hidden={!show('queues')}
          aria-labelledby="attention-heading"
        >
          <Card className="attention-card decision-attention">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Your next step</p>
                <h2 id="attention-heading" tabIndex={-1}>
                  Needs attention
                </h2>
              </div>
              <Badge tone="neutral">
                {openQueueCount} open {openQueueCount === 1 ? 'queue' : 'queues'}
              </Badge>
            </div>
            <p className="decision-section-note">
              Open a queue to review its records and take the next action.
            </p>
            <div className="decision-pending-queues">
              {pendingQueues.map((queue) => (
                <Link
                  className={`queue-step ${queue.id === 'overdue' ? 'decision-queue--overdue' : ''}`}
                  to={queue.to}
                  key={queue.id}
                >
                  <span className="queue-count">{queue.count}</span>
                  <span>
                    <strong>{queue.label}</strong>
                    <small>{queue.note}</small>
                  </span>
                  <IconArrowRight size={16} />
                </Link>
              ))}
            </div>
            {openQueueCount === 0 && (
              <div className="decision-queues-clear" role="status">
                <span>
                  <IconCheck size={20} />
                </span>
                <div>
                  <strong>You’re up to date</strong>
                  <p>All demo work queues are clear.</p>
                </div>
              </div>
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
                      <Link to={queue.to}>
                        <span>{queue.label}</span>
                        <span>
                          0 <IconArrowUpRight size={14} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            <p className="decision-queue-basis">
              Each count belongs to its own queue. A project can appear in more than one area.
            </p>
          </Card>
        </section>
        <aside className="decision-side" aria-label="Quick actions and workspace preferences">
          <section hidden={!show('shortcuts')} aria-labelledby="quick-actions-heading">
            <Card className="decision-shortcuts">
              <div className="section-heading">
                <h2 id="quick-actions-heading">Quick actions</h2>
              </div>
              <div className="quick-grid current-quick-grid">
                {actions.map((action) => {
                  const content = (
                    <>
                      <span className={`action-icon tone-${action.tone}`}>
                        <action.icon size={18} stroke={1.8} />
                      </span>
                      <span>
                        <strong>{action.label}</strong>
                        <small>{action.sub}</small>
                      </span>
                      <IconArrowUpRight className="quick-arrow" size={15} />
                    </>
                  );
                  return action.to ? (
                    <Link
                      className="quick-action"
                      to={action.to}
                      key={action.label}
                      data-motion-enter
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="quick-action"
                      onClick={action.action}
                      key={action.label}
                      data-motion-enter
                      data-ui-press
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            </Card>
          </section>
          <Card className="decision-account">
            <div className="section-heading">
              <h2>Your workspace</h2>
              <Link className="text-link" to="/settings">
                Manage <IconArrowUpRight size={14} />
              </Link>
            </div>
            <p className="decision-account-name">{preferences.name.trim() || 'Your profile'}</p>
            <p>Profile, appearance and preferences in this browser.</p>
            <Link className="decision-account-link" to="/settings">
              Account & preferences <IconArrowRight size={16} />
            </Link>
          </Card>
        </aside>
      </div>

      <OperationalSnapshot hidden={!show('analytics')} />

      <section
        className="decision-work-areas"
        hidden={!show('desks')}
        aria-labelledby="work-areas-heading"
      >
        <div className="section-heading">
          <div>
            <h2 id="work-areas-heading">Your work areas</h2>
            <p className="decision-section-note">Related tools, grouped around the work you do.</p>
          </div>
          <Badge tone="neutral">{areas.length} areas</Badge>
        </div>
        <div className="work-area-grid current-desks">
          {areas.map((area) => (
            <Card className={`desk-card tone-${area.tone}`} key={area.title}>
              <header>
                <span className="area-icon">
                  <area.icon size={23} />
                </span>
                <Link to={area.links[0].to} aria-label={`Open ${area.title}`}>
                  <IconArrowUpRight size={18} />
                </Link>
              </header>
              <h3>{area.title}</h3>
              <p>{area.description}</p>
              <ul className="desk-links">
                {area.links.slice(0, 2).map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}>
                      {link.label}
                      <IconArrowRight size={15} />
                    </Link>
                  </li>
                ))}
              </ul>
              <details className="desk-more">
                <summary>
                  More tools{' '}
                  <span>
                    1 <IconArrowDown size={14} aria-hidden="true" focusable="false" />
                  </span>
                </summary>
                <ul className="desk-links">
                  <li>
                    <Link to={area.links[2].to}>
                      {area.links[2].label}
                      <IconArrowRight size={15} />
                    </Link>
                  </li>
                </ul>
              </details>
            </Card>
          ))}
        </div>
      </section>
      <div hidden={!show('projects')}>
        <Card className="projects-preview">
          <div className="panel-heading">
            <div>
              <h2>Projects in motion</h2>
              <p>
                Current local records, up to three active projects. {complete} complete overall.
              </p>
            </div>
            <Link className="text-link" to="/projects">
              View all
              <IconArrowUpRight size={15} />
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
            <div>
              <h2>Around the workspace</h2>
              <p>The latest local demo updates.</p>
            </div>
            <Link to="/activity" className="text-link">
              All activity
              <IconArrowUpRight size={15} />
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
