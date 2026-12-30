import { Failure } from '@techstore/auth';

/** Lo que la pantalla Dispositivos muestra y envía, con los nombres de admin-api.yaml. */
export type DeviceStatus = 'PENDING' | 'ACTIVE' | 'OFFLINE' | 'REJECTED' | 'REMOVED';
export type DeviceUse = 'CAJA' | 'DEPOSITO' | 'CELULAR';
export type DeviceAction = 'APPROVE' | 'REJECT' | 'REMOVE';
export type Decision = 'approve' | 'reject';

export interface Ref {
  readonly id: string;
  readonly name: string;
}

/** Quién hizo algo y cuándo. */
export interface Signature {
  readonly by: string;
  readonly at: string;
}

export interface DeviceRow {
  readonly id: string;
  readonly name: string;
  readonly branch: Ref;
  /** Solo en el celular de una persona. */
  readonly ownerName?: string;
  readonly status: DeviceStatus;
  readonly lastSeenAt: string | null;
}

export interface DevicePage {
  readonly items: readonly DeviceRow[];
  readonly page: number;
  readonly size: number;
  readonly total: number;
}

export interface DeviceDetail {
  readonly id: string;
  readonly name: string;
  readonly branch: Ref;
  readonly status: DeviceStatus;
  readonly model: string;
  readonly owner: Ref | null;
  /** Las tres que también muestra el equipo, solo mientras está por aprobar (FR-005). */
  readonly words: readonly string[] | null;
  readonly lastSeenAt: string | null;
  readonly codeCreated: Signature;
  readonly registeredAt: string;
  /** Quién lo aprobó o lo rechazó. */
  readonly decided: Signature | null;
  readonly allowedActions: readonly DeviceAction[];
}

export interface NewDevice {
  readonly branchId: string;
  readonly use: DeviceUse;
  readonly name: string;
  /** Solo en el celular de una persona. */
  readonly ownerId: string | null;
}

/** El código con el que un equipo se registra: se ve una sola vez (FR-002). */
export interface DeviceCode {
  /** El equipo que lo use tendrá este mismo id. */
  readonly id: string;
  readonly code: string;
  readonly expiresAt: string;
}

export type ListState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly page: DevicePage }
  | { readonly status: 'failed'; readonly failure: Failure };

export type DetailState =
  | { readonly status: 'none' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly device: DeviceDetail }
  | { readonly status: 'failed'; readonly failure: Failure };

/** Las personas de una sucursal que pueden ser dueñas de un celular. */
export interface OwnersState {
  readonly status: 'loading' | 'ready' | 'failed';
  readonly items: readonly Ref[];
  /** Son más de las que el servidor envía juntas: hay que buscar por nombre. */
  readonly many: boolean;
}
