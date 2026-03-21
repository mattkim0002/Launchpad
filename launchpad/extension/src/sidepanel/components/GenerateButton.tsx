import React, { useState } from 'react';
import { generateAnswer } from '../../lib/ai';

interface Props {
  question: string;
  jobContext: {
    jobDescription?: string;
    companyName?: string;
    jobTitle?: string;
  } | null;
  resumeText: string;
  onGenerated: (answer: string) => void;
  disabled?: boolean;
}

export default function GenerateButton({ question, jobContext, resumeText, onGenerated, disabled }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateAnswer({
        question,
        resumeText,
        jobDescription: jobContext?.jobDescription || '',
        companyName: jobContext?.companyName,
        jobTitle: jobContext?.jobTitle,
      });
      onGenerated(result.answer);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-1">
      <button
        className="btn-primary text-xs py-1 px-2.5"
        onClick={generate}
        disabled={loading || disabled}
      >
        {loading ? (
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 border border-white/40 border-t-white rounded-full animate-spin" />
            Generating...
          </span>
        ) : (
          '✦ Generate Answer'
        )}
      </button>
      {error && <p className="text-xs text-error">{error}</p>}
    </div>
  );
}
