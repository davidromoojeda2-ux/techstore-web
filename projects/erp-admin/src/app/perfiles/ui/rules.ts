import texts from '@techstore/i18n';
import { Rejection } from '@techstore/auth';
import { fill, listOf, timeOf } from '@techstore/ui';
import { thousands } from '../draft';
import { LimitName, Profile, Ref } from '../models';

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

/** Quién guardó antes y a qué hora, si por eso no se guardó (FR-030). */
export function outdatedBy(rejection: Rejection | null): string | null {
  return rejection?.code === 'PROFILE_VERSION_CONFLICT'
    ? changeText(rejection.changedBy, rejection.changedAt)
    : null;
}

/**
 * Quién cambió el perfil desde que se vio. Al apagar uno ya apagado, o encender uno ya encendido, el
 * servidor responde con la ficha de ahora sin comparar versiones.
 */
export function changedSince(seen: Profile, now: Profile): string | null {
  const content = ({ name, permissions, limits: l }: Profile) =>
    JSON.stringify([
      name,
      [...permissions].sort(),
      [l.discountPct, l.voidAmount, l.returnAmount, l.poApprovalAmount],
    ]);
  return content(seen) === content(now)
    ? null
    : changeText(now.lastChange?.byName, now.lastChange?.at);
}

function changeText(name?: string | null, at?: string | null): string {
  return fill(errors.PROFILE_VERSION_CONFLICT, {
    name: name ?? texts.failures.system,
    time: at ? timeOf(at) : '',
  });
}

/** «Cuidado: la misma persona podrá crear y aprobar órdenes de compra.» (RN-26) */
export function careOf(labels: readonly string[]): readonly string[] {
  return labels.map((actions) => fill(review.care, { actions }));
}

/**
 * Por qué no se guardó, en palabras de la tienda. Nada si el error ya se ve junto a uno de los campos
 * `shown`; el código del servidor no se muestra.
 */
export function problemOf(rejection: Rejection | null, ...shown: readonly string[]): string | null {
  if (!rejection || shown.some((field) => field in rejection.fields)) {
    return null;
  }
  const codes = [rejection.code ?? '', ...Object.values(rejection.fields)];
  const key = codes.find((code) => code in errors) ?? rejection.failure.reason;
  return (
    outdatedBy(rejection) ??
    fill(errors[key as keyof typeof errors], { code: rejection.failure.traceId ?? '' })
  );
}
