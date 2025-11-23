
export interface WebSource {
  uri: string;
  title: string;
}

export interface MapSource {
  uri: string;
  title: string;
}

export interface GroundingChunk {
  web?: WebSource;
  maps?: MapSource;
}

export interface HistoryItem {
  type: 'lookup' | 'search';
  value: string;
  cachedResult?: string;
  cachedSources?: GroundingChunk[];
}

export interface Heading {
  id: string;
  title: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isStreaming?: boolean;
}

export interface LiveInsight {
  id: string;
  type: 'scripture' | 'key_point' | 'list' | 'definition';
  title: string;
  content: string | string[];
  timestamp: string;
}

export interface LiveConnectionCallbacks {
  onTranscript: (text: string, isFinal: boolean) => void;
  onInsight: (insight: LiveInsight) => void;
  onStatusChange: (status: 'connected' | 'disconnected' | 'error') => void;
  onVolume: (level: number) => void;
}

export interface TranslationItem {
  version: string;
  text: string;
  nuance: string; // Explanation of why this translation differs or what it captures
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number; // Index
  explanation: string;
}