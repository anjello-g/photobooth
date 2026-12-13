'use client';

interface Option<T> {
  value: T;
  label: string;
}

interface SegmentedProps<T extends string | number | boolean> {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

/** A touch-friendly row of mutually exclusive buttons. */
export function Segmented<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div className="field">
      <span className="field-label">{label}</span>
      <div className="seg" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            className={'seg-btn' + (o.value === value ? ' on' : '')}
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
