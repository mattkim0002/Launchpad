import React, { useState } from 'react';
import type { SerializedField } from '../../lib/fields';
import FieldCard from '../components/FieldCard';
import { fillFields } from '../../lib/messaging';

interface Props {
  fields: SerializedField[];
  onBack: () => void;
}

export default function ReviewScreen({ fields: initialFields, onBack }: Props) {
  const [fields, setFields] = useState(initialFields);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  const updateField = (id: string, value: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, injectedValue: value, generatedAnswer: f.isOpenEnded ? value : f.generatedAnswer } : f))
    );
  };

  const applyAll = async () => {
    setApplying(true);
    try {
      await fillFields(fields);
      setApplied(true);
    } finally {
      setApplying(false);
    }
  };

  const filled = fields.filter((f) => f.injectedValue || f.generatedAnswer);
  const empty = fields.filter((f) => !f.injectedValue && !f.generatedAnswer);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border flex items-center gap-3">
        <button className="text-xs text-muted" onClick={onBack}>← Back</button>
        <div>
          <h1 className="text-sm font-bold text-text">Review Fields</h1>
          <p className="text-xs text-muted">{filled.length} filled, {empty.length} empty</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {applied && (
          <div className="bg-success/10 text-success text-xs px-3 py-2 rounded-input font-medium">
            All fields applied to the form. Review the application before submitting.
          </div>
        )}

        {filled.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-text uppercase tracking-wide">Filled ({filled.length})</h2>
            {filled.map((f) => (
              <FieldCard key={f.id} field={f} onChange={updateField} />
            ))}
          </div>
        )}

        {empty.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-muted uppercase tracking-wide">Empty / Skipped ({empty.length})</h2>
            {empty.map((f) => (
              <FieldCard key={f.id} field={f} onChange={updateField} />
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-border p-4 space-y-2">
        <button
          className="btn-primary w-full"
          onClick={applyAll}
          disabled={applying || filled.length === 0}
        >
          {applying ? 'Applying...' : 'Apply All to Form'}
        </button>
        <p className="text-xs text-center text-muted">
          You still need to submit the form yourself.
        </p>
      </div>
    </div>
  );
}
