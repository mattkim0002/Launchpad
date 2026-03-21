import React, { useEffect, useState } from 'react';

export default function Popup() {
  const [ats, setAts] = useState<string | null>(null);

  useEffect(() => {
    chrome.storage.local.get(['currentATS'], (result) => {
      setAts(result.currentATS?.ats ?? null);
    });
  }, []);

  const openPanel = () => {
    chrome.sidePanel.open({ windowId: chrome.windows.WINDOW_ID_CURRENT });
    window.close();
  };

  return (
    <div className="w-64 p-4 space-y-3 bg-background">
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
          <span className="text-white text-xs font-bold">L</span>
        </div>
        <span className="text-sm font-bold text-text">LaunchPad</span>
      </div>

      <div className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded-input ${ats ? 'bg-success/10 text-success' : 'bg-border/50 text-muted'}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${ats ? 'bg-success' : 'bg-muted'}`} />
        {ats === 'greenhouse' ? 'Greenhouse detected' : ats === 'lever' ? 'Lever detected' : 'No ATS detected on this page'}
      </div>

      <button className="btn-primary w-full" onClick={openPanel}>
        Open Side Panel
      </button>
    </div>
  );
}
