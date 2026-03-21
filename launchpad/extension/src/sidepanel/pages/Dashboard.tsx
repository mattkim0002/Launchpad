import React, { useState, useEffect, useCallback } from 'react';
import type { UserProfile } from '../../lib/storage';
import type { SerializedField } from '../../lib/fields';
import type { JobContext } from '../../lib/messaging';
import { getFormFields, fillFields, getJobContext } from '../../lib/messaging';
import { useAIUsage } from '../hooks/useStorage';
import GenerateButton from '../components/GenerateButton';
import StatusBadge from '../components/StatusBadge';

interface Props {
  profile: UserProfile;
  onReview: (fields: SerializedField[]) => void;
  onEditProfile: () => void;
}

function resolveProfileValue(profile: UserProfile, key: string): string {
  const val = (profile as Record<string, unknown>)[key];
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'string') return val;

  if (key === 'fullName') return `${profile.firstName} ${profile.lastName}`.trim();

  // Nested keys like address.city
  if (key.includes('.')) {
    const [obj, prop] = key.split('.');
    const nested = (profile as Record<string, Record<string, string>>)[obj];
    return nested?.[prop] || '';
  }

  return '';
}

export default function Dashboard({ profile, onReview, onEditProfile }: Props) {
  const [jobContext, setJobContext] = useState<JobContext | null>(null);
  const [fields, setFields] = useState<SerializedField[]>([]);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'filling' | 'done' | 'error'>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const { remaining, refresh } = useAIUsage();

  const scan = useCallback(async () => {
    setStatus('scanning');
    try {
      const [ctx, detected] = await Promise.all([
        getJobContext().catch(() => null),
        getFormFields().catch(() => []),
      ]);
      setJobContext(ctx);
      setFields(detected);
      setStatus('idle');
    } catch {
      setStatus('error');
      setStatusMsg('Could not scan page. Make sure you are on a supported job application.');
    }
  }, []);

  useEffect(() => { scan(); }, [scan]);

  const autofill = async () => {
    setStatus('filling');
    const filled = fields.map((f) => {
      if (f.mappedProfileKey && !f.isOpenEnded) {
        const value = resolveProfileValue(profile, f.mappedProfileKey);
        return value ? { ...f, injectedValue: value } : f;
      }
      return f;
    });

    try {
      const result = await fillFields(filled);
      setFields(filled);
      setStatusMsg(`Filled ${result.success ? 'successfully' : 'with errors'}`);
      setStatus('done');
    } catch {
      setStatus('error');
      setStatusMsg('Fill failed. Try refreshing the page.');
    }
  };

  const updateFieldAnswer = (id: string, answer: string) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, generatedAnswer: answer, injectedValue: answer } : f))
    );
    refresh();
  };

  const standardFields = fields.filter((f) => f.mappedProfileKey && !f.isOpenEnded);
  const openEndedFields = fields.filter((f) => f.isOpenEnded);

  const isOnSupportedPage = jobContext?.ats != null;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-text">LaunchPad</h1>
            <p className="text-xs text-muted">
              {profile.firstName} {profile.lastName}
            </p>
          </div>
          <button className="text-xs text-muted underline" onClick={onEditProfile}>
            Edit Profile
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Page status */}
        <div className={`card flex items-center gap-3 ${isOnSupportedPage ? 'border-success/30 bg-success/5' : ''}`}>
          <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isOnSupportedPage ? 'bg-success' : 'bg-muted'}`} />
          <div className="flex-1 min-w-0">
            {isOnSupportedPage ? (
              <>
                <p className="text-xs font-medium text-text">
                  {jobContext?.ats === 'greenhouse' ? 'Greenhouse' : 'Lever'} detected
                </p>
                {jobContext?.jobTitle && (
                  <p className="text-xs text-muted truncate">{jobContext.jobTitle}{jobContext.companyName ? ` at ${jobContext.companyName}` : ''}</p>
                )}
              </>
            ) : (
              <p className="text-xs text-muted">Navigate to a Greenhouse or Lever job application</p>
            )}
          </div>
          <button className="text-xs text-primary underline flex-shrink-0" onClick={scan}>
            {status === 'scanning' ? '...' : 'Scan'}
          </button>
        </div>

        {status === 'error' && (
          <p className="text-xs text-error bg-error/10 rounded-input px-3 py-2">{statusMsg}</p>
        )}

        {isOnSupportedPage && (
          <>
            {/* Standard fields */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-text uppercase tracking-wide">
                  Standard Fields
                </h2>
                <span className="text-xs text-muted">{standardFields.length} detected</span>
              </div>

              {standardFields.length === 0 ? (
                <p className="text-xs text-muted">No standard fields found. Try scanning again.</p>
              ) : (
                <div className="space-y-1">
                  {standardFields.map((f) => (
                    <div key={f.id} className="flex items-center justify-between text-xs py-1 border-b border-border/50">
                      <span className="text-muted truncate flex-1">{f.label || f.fieldName}</span>
                      <StatusBadge confidence={f.confidence} />
                    </div>
                  ))}
                </div>
              )}

              <button
                className="btn-primary w-full"
                onClick={autofill}
                disabled={status === 'filling' || standardFields.length === 0}
              >
                {status === 'filling' ? 'Filling...' : 'Autofill Standard Fields'}
              </button>
            </div>

            {/* Open-ended questions */}
            {openEndedFields.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-text uppercase tracking-wide">
                    Open-ended Questions
                  </h2>
                  <span className="text-xs text-muted">{remaining}/10 AI left today</span>
                </div>

                {openEndedFields.map((f) => (
                  <div key={f.id} className="card space-y-2">
                    <p className="text-xs text-text font-medium">{f.label}</p>
                    {f.generatedAnswer && (
                      <p className="text-xs text-muted bg-background rounded px-2 py-1.5 line-clamp-3">
                        {f.generatedAnswer}
                      </p>
                    )}
                    <GenerateButton
                      question={f.label}
                      jobContext={jobContext}
                      resumeText={profile.resumeText}
                      onGenerated={(answer) => updateFieldAnswer(f.id, answer)}
                      disabled={remaining <= 0}
                    />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      {fields.length > 0 && (
        <div className="border-t border-border p-4">
          <button className="btn-secondary w-full" onClick={() => onReview(fields)}>
            Review All Fields →
          </button>
        </div>
      )}
    </div>
  );
}
