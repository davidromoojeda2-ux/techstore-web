import { Failure, Rejection } from '@techstore/auth';

/** Lo que Mi cuenta muestra, con los nombres de admin-api.yaml. */
export interface MyProfile {
  readonly name: string;
  readonly allBranches: boolean;
  readonly branches: readonly string[];
}

export interface MyAccount {
  readonly displayName: string;
  readonly username: string;
  readonly profiles: readonly MyProfile[];
  /** Si tiene un celular para el código y si sus perfiles lo exigen. */
  readonly phone: { readonly connected: boolean; readonly required: boolean };
}

/** Una sesión abierta. `key` la nombra para cerrarla; no sirve para usarla. */
export interface MySession {
  readonly key: string;
  readonly channel: 'WEB' | 'APP';
  readonly client: string;
  readonly lastUsedAt: string;
  readonly current: boolean;
}

/** Entraron a su cuenta desde un equipo que no había usado (CU-08-E59). */
export interface NewClientNotice {
  readonly id: string;
  readonly channel: 'WEB' | 'APP';
  readonly client: string;
  readonly occurredAt: string;
  /** El que entró es este mismo navegador. */
  readonly current: boolean;
  readonly canAnswer: boolean;
}

export type SessionsState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly sessions: readonly MySession[] }
  | { readonly status: 'failed'; readonly rejection: Rejection };

export type Change = 'PASSWORD_CHANGED' | 'PHONE_CONNECTED' | 'PHONE_CHANGED' | 'PHONE_DISCARDED';

/** Para qué se escribe el código del celular conectado (CU-08-E38 y E40). */
export type CodePurpose = 'changePhone' | 'turnOff';

export type AccountState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly account: MyAccount }
  | { readonly status: 'failed'; readonly failure: Failure };
