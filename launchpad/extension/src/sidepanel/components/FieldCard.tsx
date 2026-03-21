import React, { useState } from 'react';
import type { SerializedField } from '../../lib/fields';
import StatusBadge from './StatusBadge';

interface Props {
  field: SerializedField;
  onChange: (id: string, value: string) => void;
}

export default function FieldCard({ field, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const displayValue = field.injectedValue || field.generatedAnswer || field.currentValue || '';

  return (
    <div className="card space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-text truncate flex-1">{field.label || field.fieldName}</span>
        <StatusBadge confidence={field.confidence} />
      </div>

      {editing ? (
        <div className="space-y-1">
          <textarea
            className="input-field resize-none text-xs"
            rows={3}
            value={displayValue}
            onChange={(e) => onChange(field.id, e.target.value)}
            autoFocus
          />
          <button className="btn-primary text-xs py-0.5 px-2" onClick={() => setEditing(false)}>
            Done
          </button>
        </div>
      ) : (
        <div
          className="text-xs text-text bg-background rounded px-2 py-1.5 min-h-[28px] cursor-pointer hover:bg-border/50 transition-colors"
          onClick={() => setEditing(true)}
          title="Click to edit"
        >
          {displayValue || <span className="text-muted italic">Empty</span>}
        </div>
      )}
    </div>
  );
}
