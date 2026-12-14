/**
 * Compatibility import path. User queries live in useUsers.ts; keeping one
 * implementation prevents stale cache keys and calls to removed API methods.
 */
export * from "./useUsers";
