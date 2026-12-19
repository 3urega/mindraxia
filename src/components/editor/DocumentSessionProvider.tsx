'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createDocumentSession,
  type DocumentSession,
  type DocumentSessionState,
} from '@/lib/document-session';
import { buildEditorAnchorBlockIds, type EditorAnchorBlockIds } from '@/lib/editor-selection';

interface DocumentSessionContextValue {
  session: DocumentSession;
  state: DocumentSessionState;
  refresh: () => void;
  anchorBlockIds: EditorAnchorBlockIds;
}

const DocumentSessionContext = createContext<DocumentSessionContextValue | null>(null);

export function DocumentSessionProvider({
  markdown,
  children,
}: {
  markdown: string;
  children: ReactNode;
}) {
  const sessionRef = useRef<DocumentSession | null>(null);
  if (!sessionRef.current) {
    sessionRef.current = createDocumentSession(markdown);
  }
  const session = sessionRef.current;

  const [state, setState] = useState<DocumentSessionState>(() => session.getState());

  const refresh = useCallback(() => {
    setState(session.getState());
  }, [session]);

  useEffect(() => {
    if (session.getState().markdown !== markdown) {
      session.setMarkdown(markdown);
      refresh();
    }
  }, [markdown, session, refresh]);

  const anchorBlockIds = useMemo(
    () => buildEditorAnchorBlockIds(state.model.blocks),
    [state.model.blocks]
  );

  const value = useMemo(
    () => ({ session, state, refresh, anchorBlockIds }),
    [session, state, refresh, anchorBlockIds]
  );

  return (
    <DocumentSessionContext.Provider value={value}>{children}</DocumentSessionContext.Provider>
  );
}

export function useEditorDocumentSession(): DocumentSessionContextValue {
  const ctx = useContext(DocumentSessionContext);
  if (!ctx) {
    throw new Error('useEditorDocumentSession debe usarse dentro de DocumentSessionProvider');
  }
  return ctx;
}