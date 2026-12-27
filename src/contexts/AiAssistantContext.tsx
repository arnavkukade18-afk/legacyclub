import * as React from 'react';

export interface AssistantContextInfo {
  courseTitle?: string;
  lessonTitle?: string;
  lessonSummary?: string;
  page?: string;
}

interface AiAssistantContextValue {
  isOpen: boolean;
  context: AssistantContextInfo | null;
  pendingPrompt: string;
  openAssistant: (opts?: { context?: AssistantContextInfo; prompt?: string }) => void;
  closeAssistant: () => void;
  toggleAssistant: () => void;
  setContext: (ctx: AssistantContextInfo | null) => void;
  clearPendingPrompt: () => void;
}

const AiAssistantContext = React.createContext<AiAssistantContextValue | null>(null);

export function AiAssistantProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [context, setContext] = React.useState<AssistantContextInfo | null>(null);
  const [pendingPrompt, setPendingPrompt] = React.useState('');

  const openAssistant = React.useCallback(
    (opts?: { context?: AssistantContextInfo; prompt?: string }) => {
      if (opts?.context) setContext(opts.context);
      if (opts?.prompt) setPendingPrompt(opts.prompt);
      setIsOpen(true);
    },
    []
  );

  const closeAssistant = React.useCallback(() => setIsOpen(false), []);
  const toggleAssistant = React.useCallback(() => setIsOpen((prev) => !prev), []);
  const clearPendingPrompt = React.useCallback(() => setPendingPrompt(''), []);

  return (
    <AiAssistantContext.Provider
      value={{
        isOpen,
        context,
        pendingPrompt,
        openAssistant,
        closeAssistant,
        toggleAssistant,
        setContext,
        clearPendingPrompt,
      }}
    >
      {children}
    </AiAssistantContext.Provider>
  );
}

export function useAiAssistant() {
  const ctx = React.useContext(AiAssistantContext);
  if (!ctx) {
    throw new Error('useAiAssistant must be used inside AiAssistantProvider');
  }
  return ctx;
}
