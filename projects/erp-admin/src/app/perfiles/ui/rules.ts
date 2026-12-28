import texts from '@techstore/i18n';
import { Rejection } from '@techstore/auth';
import { fill, listOf, timeOf } from '@techstore/ui';
import { thousands } from '../draft';
import { LimitName, Ref } from '../models';

const errors = texts.profiles.errors;
const review = texts.profiles.reviewDialog;

/** «1 usuario», «2 usuarios». */
export function usersOf(count: number): string {
  return fill(count === 1 ? texts.profiles.user : texts.profiles.users, { count });
}

export function namesOf(people: readonly Ref[]): string {
  return listOf(people.map((person) => person.name));
}

/** «20 %», «S/ 5 000.00» o, con 0, «No puede» (FR-010). */
export function limitText(limit: LimitName, value: number): string {
  if (value === 0) {
    return texts.profiles.editor.cannot;
  }
  return fill(limit === 'discountPct' ? review.percent : review.amount, {
    value: thousands(value),
  });
}

/** Con lo que se comparan los nombres: sin tildes, mayúsculas ni espacios de más (FR-007). */
export function searchKey(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Por qué no se guardó, en palabras de la tienda. Nada si el error ya se ve junto a uno de los campos
 * `shown`; el código del servidor no se muestra.
 */
export function problemOf(rejection: Rejection | null, ...shown: readonly string[]): string | null {
  if (!rejection || shown.some((field) => field in rejection.fields)) {
    return null;
  }
  const key =
    rejection.code && rejection.code in errors ? rejection.code : rejection.failure.reason;
  return fill(errors[key as keyof typeof errors], {
    name: rejection.changedBy ?? '',
    time: rejection.changedAt ? timeOf(rejection.changedAt) : '',
    code: rejection.failure.traceId ?? '',
  });
}
