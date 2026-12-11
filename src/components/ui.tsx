import { useEffect, useId, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, ComponentPropsWithRef, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import {
  IconX,
  IconCircleCheck,
  IconInfoCircle,
  IconAlertTriangle,
  IconSearch,
} from '@tabler/icons-react';
import { initials } from '../data';
import { useWorkspace } from '../store';
import { openPortalLayer, closePortalLayer, topPortalLayer } from '../lib/motion';

export function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  children: ReactNode;
}) {
  return (
    <button type="button" className={`btn btn-${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function IconButton({
  label,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <Button
      variant="ghost"
      className={`icon-button ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      {children}
    </Button>
  );
}

export function CloseButton({
  label,
  className = '',
  ...props
}: Omit<ComponentPropsWithRef<'button'>, 'children'> & { label: string }) {
  return (
    <IconButton label={label} className={`close-icon-button ${className}`} {...props}>
      <IconX size={20} aria-hidden="true" />
    </IconButton>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && eyebrow !== title && <p className="eyebrow">{eyebrow}</p>}
        <h1 tabIndex={-1} id="page-title">
          {title}
        </h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Card({
  children,
  className = '',
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`card panel ${className}`} data-motion-enter>
      {children}
    </section>
  );
}

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
}: {
  children: ReactNode;
  tone?: string;
  dot?: boolean;
}) {
  return (
    <span className={`status-badge tone-${tone}`}>
      {dot && <span className="status-dot" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tones: Record<string, string> = {
    'In progress': 'blue',
    'In review': 'violet',
    Planned: 'neutral',
    Complete: 'teal',
    Active: 'teal',
    Invited: 'amber',
  };
  return (
    <Badge tone={tones[status] || 'neutral'} dot>
      {status}
    </Badge>
  );
}

export function Avatar({
  name,
  tone = 'teal',
  size = '',
}: {
  name: string;
  tone?: string;
  size?: 'small' | 'large' | '';
}) {
  return (
    <span className={`person-avatar tone-${tone} ${size}`} aria-label={name} title={name}>
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ names }: { names: string[] }) {
  return (
    <div className="avatar-stack">
      {names.slice(0, 3).map((name, index) => (
        <Avatar key={name} name={name} size="small" tone={['teal', 'violet', 'rose'][index]} />
      ))}
      {names.length > 3 && <span className="person-avatar small">+{names.length - 3}</span>}
    </div>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <div
      className="progress"
      role="progressbar"
      aria-label={label}
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="progress-bar" style={{ width: `${safeValue}%` }} />
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  optional,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  optional?: boolean;
}) {
  return (
    <div className="field">
      <label className="form-label" htmlFor={htmlFor}>
        {label}
        {optional && <span className="optional">Optional</span>}
      </label>
      {children}
      {hint && (
        <p id={`${htmlFor}-hint`} className="field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${htmlFor}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Dialog({
  id,
  open,
  onClose,
  title,
  description,
  children,
  className = '',
  busy = false,
  instant = false,
}: {
  id?: string;
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  busy?: boolean;
  instant?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Preserve details while the close spring runs, including route-owned conditional content.
  const snapshot = useRef({ title, description, children });
  if (open) snapshot.current = { title, description, children };
  const rendered = snapshot.current;
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog) {
      openPortalLayer(dialog);
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!open && dialog?.open) void closePortalLayer(dialog);
  }, [open]);
  return (
    <dialog
      ref={ref}
      id={id}
      aria-busy={busy || undefined}
      data-layer-busy={busy ? 'true' : undefined}
      data-layer-motion={instant ? 'instant' : undefined}
      className={`workspace-dialog ${className}`}
      aria-labelledby={titleId}
      aria-describedby={rendered.description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy && topPortalLayer() === event.currentTarget) onClose();
      }}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      onClick={(event) => {
        if (busy || topPortalLayer() !== event.currentTarget) return;
        if (event.target === event.currentTarget) {
          const box = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < box.left ||
            event.clientX > box.right ||
            event.clientY < box.top ||
            event.clientY > box.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-header" data-layer-handle={instant ? undefined : true}>
        <div>
          <h2 id={titleId}>{rendered.title}</h2>
          {rendered.description && <p id={descriptionId}>{rendered.description}</p>}
        </div>
        <CloseButton label="Close dialog" onClick={onClose} disabled={busy} />
      </div>
      {rendered.children}
    </dialog>
  );
}

export function ActionDialog({
  title,
  trigger = title,
  children,
}: {
  title: string;
  trigger?: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button
        variant="secondary"
        className="action-dialog-trigger"
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={(event) => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(true);
        }}
      >
        {trigger}
      </Button>
      <Dialog id={id} title={title} open={open} onClose={close} instant>
        <div className="dialog-body">{children(close)}</div>
      </Dialog>
    </>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <IconSearch size={26} />
      </span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function ToastRegion() {
  const { toasts, dismissToast } = useWorkspace();
  return createPortal(
    <aside className="toast-region" aria-label="Action notifications">
      <div className="visually-hidden" role="status" aria-atomic="false" aria-relevant="additions">
        {toasts
          .filter((item) => item.tone !== 'danger')
          .map((item) => (
            <div key={item.id}>{item.message}</div>
          ))}
      </div>
      <div className="visually-hidden" role="alert" aria-atomic="false" aria-relevant="additions">
        {toasts
          .filter((item) => item.tone === 'danger')
          .map((item) => (
            <div key={item.id}>{item.message}</div>
          ))}
      </div>
      <div className="toast-stack" hidden={toasts.length === 0}>
        {toasts.map((item) => (
          <div className={`workspace-toast ${item.tone}`} key={item.id}>
            {item.tone === 'danger' ? (
              <IconAlertTriangle size={20} aria-hidden="true" />
            ) : item.tone === 'info' ? (
              <IconInfoCircle size={20} aria-hidden="true" />
            ) : (
              <IconCircleCheck size={20} aria-hidden="true" />
            )}
            <p>{item.message}</p>
            <CloseButton label="Dismiss notification" onClick={() => dismissToast(item.id)} />
          </div>
        ))}
      </div>
    </aside>,
    document.body,
  );
}
