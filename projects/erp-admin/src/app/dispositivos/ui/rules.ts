import { Rejection } from '@techstore/auth';
import texts from '@techstore/i18n';
import { BadgeTone, dayOf, fill, timeOf } from '@techstore/ui';
import { DeviceRow, DeviceStatus, Signature } from '../models';

const { errors, ownedBy, panel, status: labels } = texts.devices;

export const NAME_MAX = 60;

const TONES: Record<DeviceStatus, BadgeTone> = {
  PENDING: 'attention',
  ACTIVE: 'normal',
  OFFLINE: 'failure',
  REJECTED: 'off',
  REMOVED: 'off',
};

export function statusOf(status: DeviceStatus): { tone: BadgeTone; label: string } {
  return { tone: TONES[status], label: labels[status] };
}

/** Rechazado o quitado: ya no puede usarse. */
export function isOut(status: DeviceStatus): boolean {
  return TONES[status] === 'off';
}

/** «22/02 10:16», en hora de Lima. */
export function whenOf(instant: string | null): string {
  return instant ? `${dayOf(instant)} ${timeOf(instant)}` : texts.devices.neverSeen;
}

/** «Elena Paredes, 22/02 10:12». */
export function signatureOf({ by, at }: Signature): string {
  return fill(panel.signature, { name: by, when: whenOf(at) });
}

/** El nombre y, si no lo dice ya, de quién es el celular (CU-08-E9). */
export function nameOf({ name, ownerName }: Pick<DeviceRow, 'name' | 'ownerName'>): string {
  return ownerName && !name.includes(ownerName) ? fill(ownedBy, { name, owner: ownerName }) : name;
}

/** La regla de forma de admin-api.yaml; el servidor la revisa otra vez (RNF-29). */
export function isName(name: string): boolean {
  return name.trim().length > 0 && name.length <= NAME_MAX && !/\p{Cc}/u.test(name);
}

/**
 * Por qué no se pudo, en palabras de la tienda; el código del servidor no se muestra.
 *
 * @param branch el nombre de la sucursal donde se registraba, si el error la nombra
 */
export function problemOf(rejection: Rejection | null, branch = ''): string | null {
  if (!rejection) {
    return null;
  }
  const { fields, code, changedBy, changedAt, failure } = rejection;
  const known = [code ?? '', ...Object.values(fields)].find((value) => value in errors);
  return fill(errors[(known ?? failure.reason) as keyof typeof errors], {
    name: changedBy ?? texts.failures.system,
    time: changedAt ? timeOf(changedAt) : '',
    code: failure.traceId ?? '',
    branch,
  });
}
