import { ProfileDraft } from './draft';
import { Profile } from './models';
import { CATALOG, EVERY, JEFE } from './testing/prototipo';

const moduleOf = (code: string) => {
  const found = CATALOG.modules.find((module) => module.code === code);
  if (!found) {
    throw new Error(code);
  }
  return found;
};
const PURCHASING = moduleOf('purchasing');
const SALES = moduleOf('sales');

describe('ProfileDraft', () => {
  const draftOf = (profile: Partial<Profile> = {}) =>
    new ProfileDraft({ ...JEFE, ...profile }, CATALOG);
  const on = (draft: ProfileDraft, module: string) =>
    [...draft.permissions()].filter((code) => code.startsWith(`${module}:`)).sort();

  it('CU-19-E11 encender una acción enciende «Ver» y apagar «Ver» apaga todo el módulo', () => {
    const draft = draftOf();
    expect(draft.levelOf(PURCHASING)).toBe('none');
    draft.toggle(PURCHASING, 'purchasing:create', true);
    expect(on(draft, 'purchasing')).toEqual(['purchasing:create', 'purchasing:view']);
    expect(draft.levelOf(PURCHASING)).toBe('custom');

    draft.toggle(PURCHASING, 'purchasing:approve', true);
    draft.toggle(PURCHASING, 'purchasing:view', false);
    expect(on(draft, 'purchasing')).toEqual([]);
    expect(draft.levelOf(PURCHASING)).toBe('none');
    // Lo de otros módulos no se toca
    expect(on(draft, 'sales')).toHaveLength(3);
  });

  it('CU-19-E12 «Solo ver» y «Todo» dejan las acciones de ese nivel, y se cambian una por una', () => {
    const draft = draftOf();
    draft.setLevel(PURCHASING, 'all');
    expect(on(draft, 'purchasing')).toHaveLength(PURCHASING.permissions.length);
    expect(draft.levelOf(PURCHASING)).toBe('all');

    draft.toggle(PURCHASING, 'purchasing:approve', false);
    expect(draft.levelOf(PURCHASING)).toBe('custom');

    draft.setLevel(PURCHASING, 'view');
    expect(on(draft, 'purchasing')).toEqual(['purchasing:view']);
    draft.setLevel(PURCHASING, 'none');
    expect(on(draft, 'purchasing')).toEqual([]);
  });

  it('cuenta lo que se gana, lo que se pierde y los límites, y deshacer un cambio lo descuenta', () => {
    const draft = draftOf();
    draft.toggle(PURCHASING, 'purchasing:view', true);
    draft.toggle(moduleOf('customers'), 'customers:delete', false);
    draft.type('discountPct', '20');
    expect(draft.changes()).toBe(3);
    expect(draft.changeOf('purchasing:view')).toBe('gained');
    expect(draft.changeOf('customers:delete')).toBe('lost');
    expect(draft.touches(SALES)).toBe(true);
    expect(draft.touches(moduleOf('cash'))).toBe(false);
    expect(draft.content().limits.discountPct).toBe(20);

    draft.toggle(PURCHASING, 'purchasing:view', false);
    expect(draft.changes()).toBe(2);
  });

  it('CU-19-E15 descartar lo deja como estaba', () => {
    const draft = draftOf();
    draft.setLevel(PURCHASING, 'all');
    draft.type('discountPct', '101');
    draft.leave('discountPct');
    draft.reset();
    expect(draft.changes()).toBe(0);
    expect(draft.wrong()).toEqual([]);
    expect([...draft.permissions()].sort()).toEqual([...JEFE.permissions].sort());
    expect(draft.limits()).toEqual(JEFE.limits);
  });

  it.each(['101', 'quince', '', '15.5', '-1'])(
    'CU-19-E16 «%s» no es un descuento: no cambia el límite y se señala al salir',
    (text) => {
      const draft = draftOf();
      draft.type('discountPct', text);
      expect(draft.wrong()).toEqual(['discountPct']);
      expect(draft.shownWrong('discountPct')).toBe(false);
      draft.leave('discountPct');
      expect(draft.shownWrong('discountPct')).toBe(true);
      expect(draft.textOf('discountPct')).toBe(text);
      expect(draft.limits().discountPct).toBe(15);

      draft.type('discountPct', '10');
      expect(draft.shownWrong('discountPct')).toBe(false);
      expect(draft.limits().discountPct).toBe(10);
    },
  );

  it('los montos se leen con separador de miles y mientras se escriben no cambian solos', () => {
    const draft = draftOf();
    expect(draft.textOf('voidAmount')).toBe('5 000');
    draft.type('voidAmount', '12000');
    expect(draft.textOf('voidAmount')).toBe('12000');
    draft.leave('voidAmount');
    expect(draft.textOf('voidAmount')).toBe('12 000');
    draft.type('voidAmount', '1 000 000');
    expect(draft.wrong()).toEqual(['voidAmount']);
  });

  it('lo que el servidor no deja cambiar no se ofrece, tampoco dentro de un nivel', () => {
    const profiles = moduleOf('profiles');
    const draft = draftOf();
    expect(draft.canToggle(profiles, 'profiles:delegate')).toBe(false);
    expect(draft.canToggle(profiles, 'profiles:create')).toBe(true);
    expect(draft.canChoose(profiles, 'all')).toBe(false);
    expect(draft.canChoose(profiles, 'view')).toBe(true);
    // «A medida» no se elige: resulta de los interruptores
    expect(draft.canChoose(profiles, 'custom')).toBe(false);

    const administrator = draftOf({
      permissions: EVERY,
      grantablePermissions: EVERY.filter((code) => !code.startsWith('profiles:')),
    });
    expect(administrator.canToggle(profiles, 'profiles:view')).toBe(false);
    expect(administrator.canChoose(profiles, 'none')).toBe(false);
  });

  it('un perfil que solo se mira no deja cambiar nada', () => {
    const none = { discountPct: 0, voidAmount: 0, returnAmount: 0, poApprovalAmount: 0 };
    const draft = draftOf({ grantablePermissions: [], grantableLimits: none });
    expect(draft.canToggle(SALES, 'sales:print')).toBe(false);
    expect(draft.canChoose(SALES, 'none')).toBe(false);
    expect(draft.maxOf('discountPct')).toBe(0);
  });
});
