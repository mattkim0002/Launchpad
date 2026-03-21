import React from 'react';
import type { Confidence } from '../../lib/fields';

interface Props {
  confidence: Confidence;
  label?: string;
}

const CONF_STYLES: Record<Confidence, string> = {
  high: 'bg-success/10 text-success',
  medium: 'bg-warning/10 text-warning',
  low: 'bg-error/10 text-error',
};

const CONF_DOTS: Record<Confidence, string> = {
  high: 'bg-success',
  medium: 'bg-warning',
  low: 'bg-error',
};

export default function StatusBadge({ confidence, label }: Props) {
  return (
    <span className={`inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded-full ${CONF_STYLES[confidence]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${CONF_DOTS[confidence]}`} />
      {label ?? confidence}
    </span>
  );
}
