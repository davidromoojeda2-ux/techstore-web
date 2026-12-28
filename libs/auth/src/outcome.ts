import { ConflictProblem, ValidationProblem } from '@techstore/api-client';
import { firstValueFrom, Observable } from 'rxjs';
import { Failure, failureOf, problemOf } from './failure';

/** Por qué no se guardó: el código de cada campo, el de la operación o la falla. */
export interface Rejection {
  readonly fields: Readonly<Record<string, string>>;
  readonly code?: string;
  readonly changedBy?: string;
  readonly changedAt?: string;
  readonly failure: Failure;
}

export type Outcome<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly rejection: Rejection };

/** Códigos que llegan como 409 pero se corrigen en un campo, como un nombre repetido. */
export type FieldConflicts = Readonly<Record<string, string>>;

export async function attempt<T>(
  request: Observable<T>,
  conflicts: FieldConflicts = {},
): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await firstValueFrom(request) };
  } catch (error: unknown) {
    return { ok: false, rejection: rejectionOf(error, conflicts) };
  }
}

export function rejectionOf(error: unknown, conflicts: FieldConflicts = {}): Rejection {
  const failure = failureOf(error);
  const problem = problemOf(error);
  if (!problem) {
    return { fields: {}, failure };
  }
  const fields: Record<string, string> = {};
  for (const { field, code } of (problem as ValidationProblem).errors ?? []) {
    fields[field] = code;
  }
  if (problem.code in conflicts) {
    fields[conflicts[problem.code]] = problem.code;
  }
  const { changedBy, changedAt } = problem as ConflictProblem;
  return {
    fields,
    code: Object.keys(fields).length > 0 ? undefined : problem.code,
    changedBy,
    changedAt,
    failure,
  };
}
