import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Person, Project } from '../src/data.ts';
import { buildOverview, isProjectOverdue } from '../src/lib/overview.ts';

const project = (id: string, status: Project['status'], due = '2026-11-04'): Project => ({
  id,
  status,
  due,
  name: id,
  description: 'A fictional project',
  category: 'Design',
  progress: status === 'Complete' ? 100 : 25,
  team: ['Alex Sample'],
  tone: 'teal',
});
const person = (id: string, status: Person['status']): Person => ({
  id,
  status,
  name: id,
  email: `${id}@example.com`,
  role: 'Member',
  department: 'Design',
  tone: 'teal',
});
const today = () => new Date(2026, 10, 4, 12);

test('empty workspaces retain all four clear queues and their filtered destinations', () => {
  const result = buildOverview([], [], today());
  assert.deepEqual(
    [result.active, result.complete, result.review, result.planned, result.invited, result.overdue],
    [0, 0, 0, 0, 0, 0],
  );
  assert.equal(result.openQueueCount, 0);
  assert.deepEqual(
    result.queues.map(({ id, count, to }) => ({ id, count, to })),
    [
      { id: 'overdue', count: 0, to: '/projects?overdue=true' },
      { id: 'review', count: 0, to: '/projects?status=In%20review' },
      { id: 'planned', count: 0, to: '/projects?status=Planned' },
      { id: 'invitations', count: 0, to: '/people?status=Invited' },
    ],
  );
});

test('the whole local due day is available and completed projects never become overdue', () => {
  const projects = [
    project('yesterday', 'In progress', '2026-11-03'),
    project('today', 'In review'),
    project('tomorrow', 'Planned', '2026-11-05'),
    project('completed', 'Complete', '2026-10-01'),
  ];
  for (const now of [new Date(2026, 10, 4, 0, 1), new Date(2026, 10, 4, 23, 59)]) {
    const result = buildOverview(projects, [], now);
    assert.equal(result.overdue, 1);
    assert.equal(result.active, 3);
    assert.equal(result.complete, 1);
    assert.equal(isProjectOverdue(projects[1], now), false);
    assert.equal(isProjectOverdue(projects[3], now), false);
  }
});

test('due dates follow the local calendar across UTC date boundaries', () => {
  const originalTimezone = process.env.TZ;
  try {
    for (const [timezone, instant] of [
      ['Asia/Singapore', '2026-11-03T16:05:00Z'],
      ['America/Los_Angeles', '2026-11-05T07:55:00Z'],
    ]) {
      process.env.TZ = timezone;
      const now = new Date(instant);
      assert.equal(now.getDate(), 4);
      assert.equal(isProjectOverdue(project('today', 'In progress'), now), false);
      assert.equal(isProjectOverdue(project('past', 'In progress', '2026-11-03'), now), true);
    }
  } finally {
    if (originalTimezone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimezone;
  }
});

test('calendar validation handles year and leap-day boundaries without inventing overdue dates', () => {
  assert.equal(
    isProjectOverdue(project('year-end', 'Planned', '2026-12-31'), new Date(2027, 0, 1)),
    true,
  );
  assert.equal(
    isProjectOverdue(project('leap-day', 'In progress', '2028-02-29'), new Date(2028, 2, 1)),
    true,
  );
  for (const invalid of ['', 'not a date', '2026-02-29', '2026-11-31', '2026-13-01']) {
    assert.equal(isProjectOverdue(project('invalid', 'Planned', invalid), today()), false);
  }
  assert.equal(isProjectOverdue(project('past', 'Planned', '2026-01-01'), new Date(NaN)), false);
});

test('overlapping project categories count open queues rather than adding all their records', () => {
  const result = buildOverview(
    [
      project('review-overdue', 'In review', '2026-11-03'),
      project('review-future', 'In review', '2026-11-06'),
      project('review-another', 'In review', '2026-11-07'),
      project('planned-future', 'Planned', '2026-11-08'),
    ],
    [person('active', 'Active'), person('invite-one', 'Invited'), person('invite-two', 'Invited')],
    today(),
  );
  assert.equal(result.active, 4);
  assert.equal(result.review, 3);
  assert.equal(result.planned, 1);
  assert.equal(result.invited, 2);
  assert.equal(result.overdue, 1);
  assert.equal(result.openQueueCount, 4);
  assert.deepEqual(
    result.queues.map(({ id, count }) => [id, count]),
    [
      ['overdue', 1],
      ['review', 3],
      ['invitations', 2],
      ['planned', 1],
    ],
  );
});

test('ties stay deterministic, positive queues precede zero queues, and inputs remain unchanged', () => {
  const projects = [
    Object.freeze(project('review', 'In review', '2026-11-05')),
    Object.freeze(project('planned', 'Planned', '2026-11-06')),
  ];
  const people = [Object.freeze(person('invited', 'Invited'))];
  const now = today(),
    originalTime = now.getTime();
  const originalProjects = JSON.stringify(projects),
    originalPeople = JSON.stringify(people);
  Object.freeze(projects);
  Object.freeze(people);
  const result = buildOverview(projects, people, now);
  assert.deepEqual(
    result.queues.map(({ id }) => id),
    ['review', 'planned', 'invitations', 'overdue'],
  );
  assert.equal(result.openQueueCount, 3);
  assert.equal(JSON.stringify(projects), originalProjects);
  assert.equal(JSON.stringify(people), originalPeople);
  assert.equal(now.getTime(), originalTime);
});
