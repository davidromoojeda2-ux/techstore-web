import { Failure } from '@techstore/auth';

/** Lo que la pantalla Perfiles y permisos muestra y envía, con los nombres de admin-api.yaml. */
export type LimitName = 'discountPct' | 'voidAmount' | 'returnAmount' | 'poApprovalAmount';
export type Limits = Readonly<Record<LimitName, number>>;

export interface Ref {
  readonly id: string;
  readonly name: string;
}

export interface MenuModule {
  readonly code: string;
  readonly name: string;
}

export interface CatalogPermission {
  readonly code: string;
  readonly action: string;
  readonly label: string;
  /** Pide un código del celular (US5). */
  readonly sensitive: boolean;
  readonly administratorOnly: boolean;
}

export interface CatalogModule extends MenuModule {
  readonly permissions: readonly CatalogPermission[];
  /** Los límites que se fijan en este módulo. */
  readonly limits: readonly LimitName[];
}

/** Dos permisos que no conviene juntar: `label` completa «la misma persona podrá…» (RN-26). */
interface IncompatiblePair {
  readonly first: string;
  readonly second: string;
  readonly label: string;
}

/** Solo lo que la tienda contrató y ya existe (specs/008, RF-LIC-01-E14). */
export interface Catalog {
  readonly modules: readonly CatalogModule[];
  readonly incompatiblePairs: readonly IncompatiblePair[];
}

interface BlockedAction {
  readonly action: 'EDIT' | 'DEACTIVATE' | 'DUPLICATE' | 'ASSIGN';
}

export interface ProfileRow extends Ref {
  readonly active: boolean;
  readonly modules: readonly MenuModule[];
  readonly userCount: number;
  readonly blockedActions: readonly BlockedAction[];
}

export interface ProfileContent {
  readonly permissions: readonly string[];
  readonly limits: Limits;
}

export interface Profile extends Ref, ProfileContent {
  readonly administrator: boolean;
  readonly active: boolean;
  /** Todos los que lo tienen, también quien está de baja. */
  readonly users: readonly Ref[];
  readonly blockedActions: readonly BlockedAction[];
  readonly grantablePermissions: readonly string[];
  readonly grantableLimits: Limits;
  readonly lastChange?: { readonly byName: string; readonly at: string } | null;
}

/** El perfil con la versión que vio la persona: cada cambio la envía (FR-030). */
export interface OpenProfile {
  readonly profile: Profile;
  readonly version: string;
}

export interface LimitChange {
  readonly limit: LimitName;
  readonly before: number;
  readonly after: number;
}

/** Lo que cambiaría, según el servidor (FR-011). */
export interface ProfilePreview {
  readonly gained: readonly string[];
  readonly lost: readonly string[];
  readonly limits: readonly LimitChange[];
  readonly modules: readonly MenuModule[];
  readonly affectedUsers: readonly Ref[];
  readonly usersNeedingCode: readonly Ref[];
  /** El `label` de cada par incompatible. */
  readonly warnings: readonly string[];
}

export interface NewProfile {
  readonly name: string;
  readonly copyFromId: string | null;
}

export type ListState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly rows: readonly ProfileRow[] }
  | { readonly status: 'failed'; readonly failure: Failure };

export type EditorState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly open: OpenProfile; readonly catalog: Catalog }
  | { readonly status: 'failed'; readonly failure: Failure };
