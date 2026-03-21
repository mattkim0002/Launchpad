import type { SerializedField } from './fields';

export type MessageType =
  | 'ATS_DETECTED'
  | 'GET_PROFILE'
  | 'GET_FORM_FIELDS'
  | 'FILL_FIELDS'
  | 'SCAN_FIELDS'
  | 'INJECT_VALUES'
  | 'GET_JOB_CONTEXT'
  | 'EXTRACT_JOB_CONTEXT';

export interface Message {
  type: MessageType;
  payload?: unknown;
}

export function sendToBackground<T = unknown>(message: Message): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response as T);
      }
    });
  });
}

export function getFormFields(): Promise<SerializedField[]> {
  return sendToBackground<SerializedField[]>({ type: 'GET_FORM_FIELDS' });
}

export function fillFields(fields: SerializedField[]): Promise<{ success: boolean }> {
  return sendToBackground<{ success: boolean }>({
    type: 'FILL_FIELDS',
    payload: fields,
  });
}

export interface JobContext {
  ats: 'greenhouse' | 'lever' | null;
  jobTitle?: string;
  companyName?: string;
  jobDescription?: string;
  url: string;
}

export function getJobContext(): Promise<JobContext | null> {
  return sendToBackground<JobContext | null>({ type: 'GET_JOB_CONTEXT' });
}
