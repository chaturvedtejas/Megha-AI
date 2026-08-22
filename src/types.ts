export type ConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'error';

export type ThemeColor = 'neon-pink' | 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose';

export type VisualReactionMood =
  | 'wink'
  | 'sass'
  | 'blush'
  | 'laugh'
  | 'fire'
  | 'heart'
  | 'shock'
  | 'idle';

export interface ToolCallFunction {
  name: string;
  args: Record<string, any>;
  id?: string;
}

export interface ToolCallPayload {
  functionCalls: ToolCallFunction[];
}

export interface ToolExecutionEvent {
  id: string;
  toolName: string;
  args: Record<string, any>;
  timestamp: number;
  message: string;
  status: 'executing' | 'completed' | 'failed';
}

export interface QuickPrompt {
  id: string;
  text: string;
  label: string;
  icon?: string;
}
