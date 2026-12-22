import texts from '@techstore/i18n';
import { AssignedProfile } from '../models';
import { branchesOf, statusOf, whenOf } from './rules';

const profile = (allBranches: boolean, ...names: string[]): AssignedProfile => ({
  profileId: names.join(),
  name: 'Cajero',
  active: true,
  allBranches,
  branches: names.map((name) => ({ id: name, name })),
});

describe('reglas de la pantalla Usuarios', () => {
  it('cada estado tiene su tono y su palabra', () => {
    expect(statusOf('LOCKED')).toEqual({ tone: 'failure', label: texts.users.status.LOCKED });
    expect(statusOf('PHONE_PENDING')?.tone).toBe('attention');
    expect(statusOf('INACTIVE')?.tone).toBe('off');
    // Sin user:view no llega el estado (FR-034)
    expect(statusOf(undefined)).toBeNull();
  });

  it('las sucursales salen una vez cada una, o «Todas»', () => {
    expect(branchesOf([profile(false, 'Miraflores'), profile(false, 'Centro', 'Miraflores')])).toBe(
      'Centro y Miraflores',
    );
    expect(branchesOf([profile(false, 'Centro'), profile(true)])).toBe(texts.users.everyBranch);
  });

  it('las fechas van en hora de Lima', () => {
    expect(whenOf('2027-02-04T13:05:00Z')).toBe('04/02 a las 08:05');
  });
});
