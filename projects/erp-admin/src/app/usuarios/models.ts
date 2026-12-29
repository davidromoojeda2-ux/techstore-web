import { Failure } from '@techstore/auth';

/** Lo que la pantalla Usuarios muestra y envía, con los nombres de admin-api.yaml. */
export type UserStatus = 'LOCKED' | 'PHONE_PENDING' | 'ACTIVE' | 'INACTIVE';

export interface Ref {
  readonly id: string;
  readonly name: string;
}

export interface ProfileOption {
  readonly id: string;
  readonly name: string;
}

export interface AssignedProfile {
  readonly profileId: string;
  readonly name: string;
  readonly active: boolean;
  readonly allBranches: boolean;
  readonly branches: readonly Ref[];
}

/** Sin `user:view` faltan el usuario, el estado y el último ingreso (FR-034). */
export interface UserRow {
  readonly id: string;
  readonly displayName: string;
  readonly username?: string;
  readonly status?: UserStatus;
  readonly lastLoginAt?: string | null;
  readonly profiles: readonly AssignedProfile[];
}

export interface UserPage {
  readonly items: readonly UserRow[];
  readonly page: number;
  readonly size: number;
  readonly total: number;
}

export type UserAction =
  | 'EDIT_DATA'
  | 'ASSIGN'
  | 'GIVE_PASSWORD'
  | 'REMOVE_PHONE'
  | 'UNLOCK'
  | 'CLOSE_SESSIONS'
  | 'DEACTIVATE'
  | 'REACTIVATE'
  | 'VIEW_HISTORY';

/** Hasta cuándo no puede entrar por fallar su contraseña o su código (FR-023). */
export interface Lock {
  readonly since: string;
  readonly until: string;
}

export interface OpenSession {
  readonly channel: 'WEB' | 'APP';
  readonly client: string;
  readonly startedAt: string;
}

/** Sin `user:view` tampoco llegan el bloqueo, el celular ni las sesiones (FR-034). */
export interface UserDetail extends UserRow {
  readonly email?: string | null;
  readonly phoneConnected?: boolean;
  readonly lock?: Lock | null;
  readonly sessions?: readonly OpenSession[];
  readonly modules: readonly { readonly code: string; readonly name: string }[];
  readonly allowedActions: readonly UserAction[];
}

/** Una cuenta con su contraseña temporal: al crearla, al darle otra o al reactivarla. */
export interface IssuedPassword {
  readonly user: UserDetail;
  /** Nada si un intento anterior con la misma clave ya creó la cuenta. */
  readonly temporaryPassword: string | null;
  readonly expiresAt: string | null;
}

export interface ProfilesPreview {
  readonly newModules: readonly { readonly name: string }[];
  readonly needsCode: boolean;
}

/** Un perfil con sus sucursales, como lo arma la pantalla. */
export interface AssignmentDraft {
  readonly profileId: string;
  readonly allBranches: boolean;
  readonly branchIds: readonly string[];
}

export interface NewUser {
  readonly displayName: string;
  readonly username: string;
  readonly email: string | null;
  readonly assignment: AssignmentDraft;
}

export interface UserData {
  readonly displayName: string;
  readonly email: string | null;
  readonly reason: string;
}

export type ListState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly page: UserPage }
  | { readonly status: 'failed'; readonly failure: Failure };

export type DetailState =
  | { readonly status: 'none' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly user: UserDetail; readonly version: string }
  | { readonly status: 'failed'; readonly failure: Failure };
