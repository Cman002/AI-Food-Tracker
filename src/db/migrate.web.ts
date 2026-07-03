/**
 * Web: the SQLite WebAssembly build only reliably supports async operations,
 * which doesn't fit our synchronous Drizzle usage. The web build instead uses
 * an in-memory + localStorage data layer (see `queries.web.ts`), so there are
 * no migrations to run — we're ready immediately.
 */
export function useDbReady(): { ready: boolean; error: Error | undefined } {
  return { ready: true, error: undefined };
}
