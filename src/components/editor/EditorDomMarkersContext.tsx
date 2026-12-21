'use client';

import { createContext, useContext, type ReactNode } from 'react';

const EditorDomMarkersContext = createContext(true);

export function EditorDomMarkersProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <EditorDomMarkersContext.Provider value={enabled}>{children}</EditorDomMarkersContext.Provider>
  );
}

export function useEditorDomMarkersEnabled(): boolean {
  return useContext(EditorDomMarkersContext);
}