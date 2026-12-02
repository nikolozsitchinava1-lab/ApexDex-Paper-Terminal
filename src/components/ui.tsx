import { ButtonHTMLAttributes, ReactNode } from 'react';

/* -------------------------------- Button -------------------------------- */
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger';
  size?: 'sm' | 'md';
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 ease-out cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 rounded-[10px]';

  const sizing = size === 'sm' ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2 text-[14px]';

  const variants = {
    primary:
      'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white',
    secondary:
      'bg-[var(--bg-surface-secondary)] hover:opacity-85 text-[var(--text-primary)]',
    tertiary:
      'bg-transparent hover:bg-[var(--bg-hover)] text-[var(--accent)]',
    danger:
      'bg-[var(--loss)] hover:opacity-90 text-white',
  };

  return (
    <button className={`${base} ${sizing} ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
}

/* --------------------------------- Card --------------------------------- */
interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-[12px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] [box-shadow:var(--shadow-card)] ${className}`}
    >
      {children}
    </div>
  );
}

/* -------------------------------- Toggle -------------------------------- */
interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
  activeColor?: 'accent' | 'gain';
}

export function Toggle({
  checked,
  onChange,
  disabled = false,
  label,
  activeColor = 'gain',
}: ToggleProps) {
  const trackBg = checked
    ? activeColor === 'gain'
      ? 'bg-[#34C759]'
      : 'bg-[var(--accent)]'
    : 'bg-[var(--bg-surface-secondary)]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-200 ease-out ${trackBg} ${
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-[24px] w-[24px] rounded-full bg-white [box-shadow:var(--shadow-control)] transition-transform duration-200 ease-out ${
          checked ? 'translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

/* -------------------------------- Slider -------------------------------- */
interface SliderProps {
  id?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

export function Slider({
  id,
  min,
  max,
  step = 1,
  value,
  onChange,
  disabled = false,
}: SliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      className="apple-slider w-full"
      style={{
        background: `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, var(--border-hairline) ${pct}%, var(--border-hairline) 100%)`,
      }}
    />
  );
}

/* --------------------------- SegmentedControl --------------------------- */
export interface SegmentedOption<T extends string | number> {
  label: string;
  value: T;
}

interface SegmentedControlProps<T extends string | number> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  size = 'sm',
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div
      className={`inline-flex items-center p-[3px] rounded-[10px] bg-[var(--bg-surface-secondary)] ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`${
              size === 'sm' ? 'px-2.5 py-1 text-[12px]' : 'px-3 py-1.5 text-[13px]'
            } rounded-[7px] font-medium transition-all duration-150 ease-out cursor-pointer whitespace-nowrap tabular-nums ${
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] [box-shadow:var(--shadow-control)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------- Badge --------------------------------- */
interface BadgeProps {
  tone?: 'neutral' | 'gain' | 'loss' | 'accent';
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  const styles = {
    neutral: 'bg-[var(--bg-surface-secondary)] text-[var(--text-secondary)]',
    gain: 'bg-[var(--gain-tint)] text-[var(--gain)]',
    loss: 'bg-[var(--loss-tint)] text-[var(--loss)]',
    accent: 'bg-[var(--accent-tint)] text-[var(--accent)]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[12px] font-medium whitespace-nowrap ${styles[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
