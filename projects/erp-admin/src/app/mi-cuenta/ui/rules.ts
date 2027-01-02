import { Rejection } from '@techstore/auth';
import texts from '@techstore/i18n';
import { fill } from '@techstore/ui';

const errors = texts.account.errors;

/** La regla de forma de admin-api.yaml; el servidor la revisa otra vez (RNF-29). */
export function isCode(code: string): boolean {
  return /^\d{6}$/.test(code);
}

/** Lo que el servidor dijo del código, para decirlo junto al campo (FR-033). */
export function codeErrorOf(rejection: Rejection | null): string | null {
  const code = rejection?.fields['code'];
  if (!code) {
    return null;
  }
  return code === 'PHONE_CODE_INVALID' ? errors.PHONE_CODE_INVALID : errors.code;
}

/** Lo que no es de un campo a la vista, en palabras de la tienda. */
export function problemOf(rejection: Rejection | null): string | null {
  if (!rejection) {
    return null;
  }
  const { code, fields, failure } = rejection;
  const known = [code ?? '', ...Object.values(fields)].find((value) => value in errors);
  return fill(errors[(known ?? failure.reason) as keyof typeof errors], {
    code: failure.traceId ?? '',
  });
}
