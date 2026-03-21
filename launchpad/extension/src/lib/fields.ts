export type FieldType = 'text' | 'textarea' | 'select' | 'radio' | 'checkbox' | 'file';
export type Confidence = 'high' | 'medium' | 'low';

export interface DetectedField {
  id: string; // Unique ID for this field instance
  element?: HTMLElement; // Only available in content script context
  fieldType: FieldType;
  label: string;
  fieldName: string;
  mappedProfileKey?: string;
  currentValue?: string;
  injectedValue?: string;
  generatedAnswer?: string;
  confidence: Confidence;
  isOpenEnded: boolean;
}

export interface SerializedField {
  id: string;
  fieldType: FieldType;
  label: string;
  fieldName: string;
  mappedProfileKey?: string;
  currentValue?: string;
  injectedValue?: string;
  generatedAnswer?: string;
  confidence: Confidence;
  isOpenEnded: boolean;
}
