import { randomUUID } from 'node:crypto';

export const reportServerError = (scope: string, error: unknown) => {
  const id = randomUUID();
  console.error(`[${scope}:${id}]`, error);
  return id;
};
