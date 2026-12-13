'use client';

import { memo, useMemo } from 'react';
import { resolveSlotImages } from '@/lib/render';
import { defaultOptions, photoCount, TEMPLATES } from '@/lib/templates';
import type { TemplateDef } from '@/types';
import { StripCanvas } from './StripCanvas';

interface CardProps {
  template: TemplateDef;
  imgs: HTMLImageElement[];
  selection: number[];
  selected: boolean;
  onSelect: (template: TemplateDef) => void;
}

const TemplateCard = memo(function TemplateCard({ template, imgs, selection, selected, onSelect }: CardProps) {
  const options = useMemo(() => defaultOptions(template), [template]);
  const count = photoCount(template);
  const images = useMemo(() => resolveSlotImages(imgs, selection, count), [imgs, selection, count]);

  return (
    <button
      type="button"
      className={'tpl-card' + (selected ? ' on' : '')}
      aria-pressed={selected}
      onClick={() => onSelect(template)}
    >
      <span className="tpl-thumb">
        <StripCanvas options={options} images={images} maxSize={380} label={`${template.name} preview`} />
      </span>
      <span className="tpl-name">{template.name}</span>
      <span className="tpl-meta">
        {count} {count === 1 ? 'photo' : 'photos'}
      </span>
    </button>
  );
});

interface TemplatePickerProps {
  imgs: HTMLImageElement[];
  selection: number[];
  selectedId: string;
  onSelect: (template: TemplateDef) => void;
}

export function TemplatePicker({ imgs, selection, selectedId, onSelect }: TemplatePickerProps) {
  return (
    <div className="tpl-grid">
      {TEMPLATES.map((t) => (
        <TemplateCard
          key={t.id}
          template={t}
          imgs={imgs}
          selection={selection}
          selected={t.id === selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
