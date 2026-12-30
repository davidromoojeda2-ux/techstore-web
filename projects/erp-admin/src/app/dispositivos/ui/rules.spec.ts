import { DeviceStatus } from '../models';
import { isName, nameOf, problemOf, statusOf } from './rules';

const failure = { reason: 'unexpected', traceId: 'abc123' } as const;

describe('reglas de Dispositivos', () => {
  it.each([
    ['PENDING', 'attention', 'Por aprobar'],
    ['ACTIVE', 'normal', 'Activo'],
    ['OFFLINE', 'failure', 'Sin conexión'],
    ['REJECTED', 'off', 'Sin acceso'],
    ['REMOVED', 'off', 'Sin acceso'],
  ])('FR-007 %s se lee con su color y su palabra', (status, tone, label) => {
    expect(statusOf(status as DeviceStatus)).toEqual({ tone, label });
  });

  it('CU-08-E9 el nombre dice de quién es, sin repetirlo', () => {
    expect(nameOf({ name: 'Moto azul', ownerName: 'Diego Ramos' })).toBe(
      'Moto azul, de Diego Ramos',
    );
    expect(nameOf({ name: 'Celular de Diego Ramos', ownerName: 'Diego Ramos' })).toBe(
      'Celular de Diego Ramos',
    );
    expect(nameOf({ name: 'Caja 1' })).toBe('Caja 1');
  });

  it.each([
    ['Caja 3', true],
    ['', false],
    ['   ', false],
    ['x'.repeat(60), true],
    ['x'.repeat(61), false],
    ['Caja\t3', false],
  ])('FR-001 el nombre «%s» vale: %s', (name, valid) => {
    expect(isName(name)).toBe(valid);
  });

  it('sin rechazo no dice nada', () => {
    expect(problemOf(null)).toBeNull();
  });

  it('lo demás se explica en palabras de la tienda', () => {
    expect(problemOf({ fields: {}, code: 'OUTSIDE_BRANCHES', failure })).toContain('sucursal');
    expect(problemOf({ fields: {}, failure: { reason: 'unreachable' } })).toContain('no responde');
    expect(problemOf({ fields: {}, code: 'RARO', failure })).toContain('abc123');
  });
});
