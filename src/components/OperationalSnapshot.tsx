import { useId } from 'react';
import { Link } from 'react-router';
import { IconArrowUpRight, IconBuilding, IconReceipt } from '@tabler/icons-react';
import { Badge, Card } from './ui';
import '../styles/operational-snapshot.css';

interface Props {
  hidden?: boolean;
}

const invoices = [
  { label: 'Paid', count: 12, tone: 'paid' },
  { label: 'Partly paid', count: 3, tone: 'partial' },
  { label: 'Unpaid', count: 2, tone: 'unpaid' },
] as const;
const invoiceCount = invoices.reduce((total, item) => total + item.count, 0);
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** Fixed fictional examples; these summaries are independent of browser demo records. */
export function OperationalSnapshot({ hidden = false }: Props) {
  const headingId = useId();

  return (
    <section className="operational-snapshot" hidden={hidden} aria-labelledby={headingId}>
      <header className="operational-snapshot-heading">
        <h2 id={headingId}>Operational snapshot</h2>
        <Badge tone="neutral">Fixed fictional example</Badge>
      </header>
      <div className="operational-snapshot-grid">
        <Card className="operational-snapshot-card">
          <header className="operational-snapshot-card-heading">
            <h3>
              <IconReceipt size={18} aria-hidden="true" />
              Billing
            </h3>
            <Badge tone="teal">USD</Badge>
          </header>
          <dl className="operational-snapshot-headline">
            <div>
              <dt>Outstanding balance</dt>
              <dd>{money.format(5500)}</dd>
            </div>
            <div className="operational-snapshot-secondary">
              <dt>Recorded receipts</dt>
              <dd>{money.format(18500)}</dd>
            </div>
          </dl>
          <div className="operational-snapshot-comparison">
            <p>
              <strong>{invoiceCount} issued invoices</strong>
              <span>{money.format(24000)} in charges</span>
            </p>
            <div
              className="operational-snapshot-bar"
              role="img"
              aria-label="17 issued invoices: 12 paid, 3 partly paid and 2 unpaid."
            >
              {invoices.map((item) => (
                <span
                  key={item.tone}
                  className={`operational-snapshot-segment operational-snapshot-segment--${item.tone}`}
                  style={{ width: `${(item.count / invoiceCount) * 100}%` }}
                  aria-hidden="true"
                />
              ))}
            </div>
            <ul className="operational-snapshot-legend" aria-label="Example invoice payment status">
              {invoices.map((item) => (
                <li key={item.tone}>
                  <span
                    className={`operational-snapshot-dot operational-snapshot-segment--${item.tone}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                  <strong>{item.count}</strong>
                </li>
              ))}
            </ul>
          </div>
          <details className="operational-snapshot-details">
            <summary>About these example totals</summary>
            <p>
              Fixed fictional USD invoices, independent of the projects and people saved in this
              browser. Void charges and reversed receipts are excluded. Recorded receipts do not
              establish bank settlement. No billing provider is connected.
            </p>
            <Link to="/elements?section=tables">
              Explore table patterns <IconArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </details>
        </Card>

        <Card className="operational-snapshot-card">
          <header className="operational-snapshot-card-heading">
            <h3>
              <IconBuilding size={18} aria-hidden="true" />
              Shared spaces
            </h3>
            <span className="operational-snapshot-period">1–28 Nov 2026</span>
          </header>
          <dl className="operational-snapshot-headline">
            <div>
              <dt>Booked space time</dt>
              <dd>
                86 <small>hours</small>
              </dd>
            </div>
            <div className="operational-snapshot-secondary">
              <dt>Dated reservations</dt>
              <dd>32</dd>
            </div>
          </dl>
          <div className="operational-snapshot-comparison">
            <p>
              <strong>4 of 6 active spaces</strong>
              <span>have dated reservations</span>
            </p>
            <div
              className="operational-snapshot-bar"
              role="img"
              aria-label="4 of 6 active spaces have dated reservations from 1 to 28 November 2026."
            >
              <span
                className="operational-snapshot-segment operational-snapshot-segment--booked"
                style={{ width: `${(4 / 6) * 100}%` }}
                aria-hidden="true"
              />
            </div>
            <ul className="operational-snapshot-legend" aria-label="Example space bookings">
              <li>
                <span
                  className="operational-snapshot-dot operational-snapshot-segment--booked"
                  aria-hidden="true"
                />
                <span>With reservations</span>
                <strong>4</strong>
              </li>
              <li>
                <span
                  className="operational-snapshot-dot operational-snapshot-dot--empty"
                  aria-hidden="true"
                />
                <span>Without reservations</span>
                <strong>2</strong>
              </li>
            </ul>
          </div>
          <details className="operational-snapshot-details">
            <summary>About this example window</summary>
            <p>
              Fixed fictional, non-cancelled reservations in active spaces from 1 to 28 November
              2026. Overlapping minutes count once. This date window stays fixed when the dashboard
              refreshes. Opening hours and attendance are not included, so these totals do not show
              a utilisation percentage.
            </p>
            <Link to="/elements?section=forms">
              Explore form patterns <IconArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </details>
        </Card>
      </div>
    </section>
  );
}
