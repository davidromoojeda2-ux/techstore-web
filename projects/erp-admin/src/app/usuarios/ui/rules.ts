import { AbstractControl, ValidatorFn, Validators } from '@angular/forms';
import { Rejection } from '@techstore/auth';
import texts from '@techstore/i18n';
import { BadgeTone, dayOf, fill, listOf, notBlank, timeOf } from '@techstore/ui';
import { AssignedProfile, UserStatus } from '../models';

/** Las reglas de forma de admin-api.yaml: avisan al instante; el servidor revalida todo (RNF-29). */
export const RULES = {
  displayName: [Validators.required, Validators.maxLength(80), notBlank()],
  username: [Validators.required, Validators.pattern(/^[A-Za-z0-9.-]{3,30}$/)],
  email: [Validators.maxLength(254), Validators.pattern(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)],
  reason: [Validators.required, Validators.maxLength(300), notBlank()],
} satisfies Record<string, ValidatorFn[]>;

const errors = texts.users.errors;

/** Quién guardó antes y a qué hora, si por eso no se guardó (FR-030). */
export function outdatedBy(rejection: Rejection | null): string | null {
  return rejection?.code === 'USER_VERSION_CONFLICT'
    ? fill(errors.USER_VERSION_CONFLICT, {
        name: rejection.changedBy ?? texts.failures.system,
        time: rejection.changedAt ? timeOf(rejection.changedAt) : '',
      })
    : null;
}

/**
 * Lo que no es de un campo, en palabras de la tienda; el código del servidor no se muestra.
 *
 * @param assigning si cambiaba perfiles: con una misma, lo que no se puede es quitarse el suyo
 */
export function problemOf(rejection: Rejection | null, assigning: boolean): string | null {
  if (!rejection || outdatedBy(rejection) || Object.keys(rejection.fields).length > 0) {
    return null;
  }
  const { code, failure } = rejection;
  if (code === 'OWN_ACCOUNT' && !assigning) {
    return errors.ownAccount;
  }
  if (code && code in errors) {
    return errors[code as keyof typeof errors];
  }
  return failure.reason === 'unreachable'
    ? errors.unreachable
    : fill(errors.unexpected, { code: failure.traceId ?? '' });
}

/** Por qué no se podrían guardar esos perfiles, según la vista previa; nada si solo falló la consulta. */
export function blockedBy({ fields }: Rejection): string | null {
  const code = Object.values(fields).find((value) => value in errors);
  return code ? errors[code as keyof typeof errors] : null;
}

/** El texto del error de un campo: primero lo que dijo el servidor, después lo de la pantalla. */
export function messageFor(
  field: 'displayName' | 'username' | 'email' | 'reason' | 'profile' | 'branches',
  control: AbstractControl | null,
  server: Readonly<Record<string, string>>,
  shown: boolean,
): string | null {
  const code = serverCode(field, server);
  if (code) {
    return code in errors ? errors[code as keyof typeof errors] : errors[field];
  }
  if (!shown || !control || control.valid) {
    return null;
  }
  return control.hasError('required') && field !== 'reason' && field !== 'displayName'
    ? errors.required
    : errors[field];
}

function serverCode(field: string, server: Readonly<Record<string, string>>): string | undefined {
  const keys = Object.keys(server);
  const match = (end: string) => keys.find((key) => key === end || key.endsWith(`.${end}`));
  const key =
    {
      profile: match('profileId'),
      branches: match('branchIds') ?? match('allBranches'),
    }[field as 'profile' | 'branches'] ?? (field in server ? field : undefined);
  return key === undefined ? undefined : server[key];
}

export function statusOf(
  status: UserStatus | undefined,
): { tone: BadgeTone; label: string } | null {
  if (!status) {
    return null;
  }
  const tone: Record<UserStatus, BadgeTone> = {
    LOCKED: 'failure',
    PHONE_PENDING: 'attention',
    ACTIVE: 'normal',
    INACTIVE: 'off',
  };
  return { tone: tone[status], label: texts.users.status[status] };
}

/** «Todas» si un perfil vale en todas; si no, las sucursales sin repetir. */
export function branchesOf(profiles: readonly AssignedProfile[]): string {
  if (profiles.some((profile) => profile.allBranches)) {
    return texts.users.everyBranch;
  }
  const names = [...new Set(profiles.flatMap((profile) => profile.branches.map((b) => b.name)))];
  return listOf(names.sort((a, b) => a.localeCompare(b, 'es')));
}

/** «04/02 a las 08:05», en hora de Lima. */
export function whenOf(instant: string): string {
  return fill(texts.users.when, { date: dayOf(instant), time: timeOf(instant) });
}
