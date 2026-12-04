import type { ReactNode } from 'react';

// Aplikace má jen světlý vzhled. Provider zůstává, aby se nemusela měnit struktura App.tsx.
export function ThemeProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
