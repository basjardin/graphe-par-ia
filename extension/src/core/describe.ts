// Message français pour une erreur zod : « où : quoi ».
import type { z } from 'zod';

export function describe(where: string, error: z.ZodError): string[] {
  return error.issues.map(i => {
    const at = i.path.length ? i.path.join(' › ') : 'racine';
    return `${where} : ${at} : ${i.message}`;
  });
}
