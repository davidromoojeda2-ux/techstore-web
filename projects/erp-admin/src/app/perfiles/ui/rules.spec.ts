import texts from '@techstore/i18n';
import { limitText, problemOf, searchKey, usersOf } from './rules';

describe('reglas de la pantalla Perfiles y permisos', () => {
  it('CU-19-E16 un límite en 0 se lee «No puede»', () => {
    expect(limitText('discountPct', 0)).toBe('No puede');
    expect(limitText('discountPct', 20)).toBe('20 %');
    expect(limitText('voidAmount', 5000)).toBe('S/ 5 000.00');
  });

  it('cuenta usuarios como se dice', () => {
    expect([usersOf(0), usersOf(1), usersOf(2)]).toEqual(['0 usuarios', '1 usuario', '2 usuarios']);
  });

  it('CU-19-E10 dos nombres que se leen igual son el mismo', () => {
    expect(searchKey('  Jefe   de TIENDA ')).toBe(searchKey('jéfe de tienda'));
  });

  it('dice quién cambió el perfil y a qué hora', () => {
    const rejection = {
      fields: {},
      code: 'PROFILE_VERSION_CONFLICT',
      changedBy: 'Beatriz Luna',
      changedAt: '2027-01-20T15:18:00Z',
      failure: { reason: 'unexpected' as const },
    };
    expect(problemOf(rejection)).toBe(
      'Beatriz Luna cambió este perfil a las 10:18. Cierra y vuelve a abrirlo.',
    );
  });

  it('un error de campo que no se ve en la ventana se explica arriba', () => {
    const rejection = {
      fields: { permissions: 'NOT_GRANTABLE' },
      failure: { reason: 'unexpected' as const, traceId: 'abc' },
    };
    expect(problemOf(rejection, 'reason')).toContain('abc');
    expect(problemOf({ ...rejection, fields: { reason: 'INVALID' } }, 'reason')).toBeNull();
    expect(problemOf(null)).toBeNull();
    expect(problemOf({ fields: {}, failure: { reason: 'unreachable' } })).toBe(
      texts.profiles.errors.unreachable,
    );
  });
});
