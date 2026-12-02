export function cleanupAll(
  steps: (() => unknown | Promise<unknown>)[],
  original?: unknown,
): Promise<void>;
