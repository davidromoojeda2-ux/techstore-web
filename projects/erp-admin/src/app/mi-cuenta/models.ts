import { Failure } from '@techstore/auth';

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

export type Change = 'PASSWORD_CHANGED' | 'PHONE_CONNECTED' | 'PHONE_CHANGED' | 'PHONE_DISCARDED';

/** Para qué se escribe el código del celular conectado (CU-08-E38 y E40). */
export type CodePurpose = 'changePhone' | 'turnOff';

export type AccountState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly account: MyAccount }
  | { readonly status: 'failed'; readonly failure: Failure };
