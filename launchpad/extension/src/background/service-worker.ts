// Open side panel when extension icon is clicked
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'ATS_DETECTED') {
    chrome.storage.local.set({ currentATS: message.payload });
    return;
  }

  if (message.type === 'GET_PROFILE') {
    chrome.storage.local.get(['profile'], (result) => {
      sendResponse(result.profile || null);
    });
    return true;
  }

  if (message.type === 'GET_FORM_FIELDS') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'SCAN_FIELDS' }, sendResponse);
      } else {
        sendResponse([]);
      }
    });
    return true;
  }

  if (message.type === 'FILL_FIELDS') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(
          tabs[0].id,
          { type: 'INJECT_VALUES', payload: message.payload },
          sendResponse
        );
      } else {
        sendResponse({ success: false });
      }
    });
    return true;
  }

  if (message.type === 'GET_JOB_CONTEXT') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'EXTRACT_JOB_CONTEXT' }, sendResponse);
      } else {
        sendResponse(null);
      }
    });
    return true;
  }
});
