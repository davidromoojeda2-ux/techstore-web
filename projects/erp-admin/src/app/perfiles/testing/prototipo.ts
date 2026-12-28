import { Catalog, CatalogModule, LimitName, Profile } from '../models';
import data from './prototipo.json';

/** Un módulo de prototipos-v2/compartido/admin.js, escrito corto. */
interface ModuleData {
  readonly code: string;
  readonly name: string;
  /** Las acciones comunes, separadas por espacios. */
  readonly actions: string;
  /** Las propias del módulo, con su nombre. */
  readonly own?: Readonly<Record<string, string>>;
  readonly limits?: readonly string[];
  readonly sensitive?: readonly string[];
  readonly allSensitive?: boolean;
}

const NAMES: Readonly<Record<string, string>> = data.actions;

function toModule({ code, name, actions, own = {}, ...extra }: ModuleData): CatalogModule {
  const asks = (key: string) => extra.allSensitive || (extra.sensitive ?? []).includes(key);
  const permission = (key: string, action: string, label: string) => ({
    code: `${code}:${key.toLowerCase()}`,
    action,
    label,
    sensitive: asks(key),
    administratorOnly: key === 'delegate',
  });
  return {
    code,
    name,
    limits: (extra.limits ?? []) as readonly LimitName[],
    permissions: [
      ...actions.split(' ').map((action) => permission(action, action, NAMES[action])),
      ...Object.entries(own).map(([key, label]) => permission(key, 'OWN', label)),
    ],
  };
}

/** Los que aún no existen llegan igual por el catálogo. */
export const CATALOG: Catalog = {
  modules: (data.modules as readonly ModuleData[]).map(toModule),
  incompatiblePairs: [
    {
      first: 'purchasing:create',
      second: 'purchasing:approve',
      label: data.pair,
    },
  ],
};

export const EVERY = CATALOG.modules.flatMap((module) => module.permissions.map((p) => p.code));

/** «Jefe de tienda», que usan Hugo y Patricia (CU-19-E13). */
export const JEFE: Profile = {
  id: '01940000-0000-7000-8000-000000000213',
  name: data.profile.name,
  administrator: false,
  active: true,
  permissions: [
    'inventory:view',
    'inventory:create',
    'sales:view',
    'sales:void',
    'sales:authorize',
    'customers:view',
    'customers:create',
    'customers:edit',
    'customers:delete',
    'reports:view',
  ],
  limits: { discountPct: 15, voidAmount: 5000, returnAmount: 5000, poApprovalAmount: 0 },
  users: data.profile.users,
  blockedActions: [],
  grantablePermissions: EVERY.filter((code) => code !== 'profiles:delegate'),
  grantableLimits: {
    discountPct: 100,
    voidAmount: 999999,
    returnAmount: 999999,
    poApprovalAmount: 999999,
  },
};
