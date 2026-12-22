import { AbstractControl, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import texts from '@techstore/i18n';
import { BadgeTone } from '@techstore/ui';
import { AssignedProfile, UserStatus } from '../models';

/** Las reglas de forma de admin-api.yaml: avisan al instante; el servidor revalida todo (RNF-29). */
export const RULES = {
  displayName: [Validators.required, Validators.maxLength(80), notBlank()],
  username: [Validators.required, Validators.pattern(/^[A-Za-z0-9.-]{3,30}$/)],
  email: [Validators.maxLength(254), Validators.pattern(/^[^@\s]+@[^@\s]+\.[^@\s]+$/)],
  reason: [Validators.required, Validators.maxLength(300), notBlank()],
} satisfies Record<string, ValidatorFn[]>;

function notBlank(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    typeof control.value === 'string' && control.value.length > 0 && !control.value.trim()
      ? { required: true }
      : null;
}

const errors = texts.users.errors;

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

export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
}

export function listOf(names: readonly string[]): string {
  return new Intl.ListFormat('es-PE', { type: 'conjunction' }).format(names);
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

const DATE = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'America/Lima',
});

/** «04/02 a las 08:05», en hora de Lima. */
export function whenOf(instant: string): string {
  const parts = partsOf(instant);
  return fill(texts.users.when, {
    date: `${parts['day']}/${parts['month']}`,
    time: timeOf(instant),
  });
}

export function timeOf(instant: string): string {
  const parts = partsOf(instant);
  return `${parts['hour']}:${parts['minute']}`;
}

function partsOf(instant: string): Record<string, string> {
  // Con dos cifras también donde el navegador no las da para es-PE
  return Object.fromEntries(
    DATE.formatToParts(new Date(instant)).map((part) => [part.type, part.value.padStart(2, '0')]),
  );
}
