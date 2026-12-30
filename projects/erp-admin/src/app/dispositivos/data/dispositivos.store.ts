import { DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DevicesService } from '@techstore/api-client';
import { attempt, failureOf, Outcome } from '@techstore/auth';
import { map, Observable, of, Subscription, switchMap } from 'rxjs';
import {
  Decision,
  DetailState,
  DeviceCode,
  DeviceDetail,
  ListState,
  NewDevice,
  OwnersState,
} from '../models';

export const PAGE_SIZE = 12;
/** Cada cuánto se mira si un equipo ya usó el código que está en pantalla (research R14). */
const WATCH_MS = 5_000;
/** Los que esperan aprobación van primero: el que acaba de llegar está entre ellos. */
const WATCH_SIZE = 100;
/** Lo que espera la búsqueda a que la persona deje de escribir. */
const TYPING_MS = 300;
/** Las personas que el servidor envía como máximo (admin-api.yaml, `listDeviceOwners`). */
const OWNERS_MAX = 20;
/** Llegan como 409, pero se corrigen en su campo. */
const CONFLICTS = {
  DEVICE_NAME_TAKEN: 'name',
  BRANCH_INACTIVE: 'branchId',
  DEVICE_OWNER_NOT_ALLOWED: 'ownerId',
};

/**
 * Dispositivos: la lista, la ficha del equipo elegido, el código para registrar otro y la decisión
 * de aprobarlo o rechazarlo (CU-08, historia 1).
 *
 * Solo pregunta por su cuenta mientras un código vigente está a la vista. Si preguntara siempre, la
 * sesión nunca cumpliría los 30 minutos sin uso.
 */
@Injectable()
export class DispositivosStore {
  private readonly api = inject(DevicesService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private readonly listState = signal<ListState>({ status: 'loading' });
  private readonly detailState = signal<DetailState>({ status: 'none' });
  private readonly ownersState = signal<OwnersState>({ status: 'ready', items: [], many: false });
  private readonly arrivedDevice = signal<DeviceDetail | null>(null);
  private readonly chosen = signal<string | null>(null);

  private page = 0;
  private watched: DeviceCode | null = null;
  private listing?: Subscription;
  private reading?: Subscription;
  private asking?: Subscription;
  private checking?: Subscription;
  private nextCheck?: ReturnType<typeof setTimeout>;
  private typing?: ReturnType<typeof setTimeout>;

  readonly list = this.listState.asReadonly();
  readonly detail = this.detailState.asReadonly();
  readonly owners = this.ownersState.asReadonly();
  readonly selectedId = this.chosen.asReadonly();
  /** El equipo que usó el código que está en pantalla. */
  readonly arrived = this.arrivedDevice.asReadonly();

  constructor() {
    const onVisible = () => {
      if (this.visible()) {
        this.refresh();
        this.check();
      }
    };
    this.document.addEventListener('visibilitychange', onVisible);
    this.destroyRef.onDestroy(() => {
      this.document.removeEventListener('visibilitychange', onVisible);
      this.stopWatching();
      clearTimeout(this.typing);
    });
  }

  load(): void {
    this.listState.set({ status: 'loading' });
    this.readList();
  }

  goTo(page: number): void {
    this.page = page;
    this.load();
  }

  choose(deviceId: string): void {
    this.chosen.set(deviceId);
    this.detailState.set({ status: 'loading' });
    this.readDetail(deviceId);
  }

  loadOwners(branchId: string): void {
    this.ownersState.update((state) => ({ ...state, many: false }));
    this.askOwners(branchId, '');
  }

  searchOwners(branchId: string, query: string): void {
    clearTimeout(this.typing);
    this.typing = setTimeout(() => this.askOwners(branchId, query.trim()), TYPING_MS);
  }

  create({ ownerId, ...device }: NewDevice): Promise<Outcome<DeviceCode>> {
    const body = ownerId === null ? device : { ...device, ownerId };
    return attempt(this.api.createDeviceCode(body), CONFLICTS);
  }

  /** Mira si un equipo usó el código, mientras esté vigente y no se cierre su ventana. */
  watch(code: DeviceCode): void {
    this.stopWatching();
    this.watched = code;
    this.scheduleCheck();
  }

  stopWatching(): void {
    clearTimeout(this.nextCheck);
    this.checking?.unsubscribe();
    this.watched = null;
    this.arrivedDevice.set(null);
  }

  async cancelCode(codeId: string): Promise<Outcome<null>> {
    const outcome = await attempt(this.api.cancelDeviceCode(codeId).pipe(map(() => null)));
    if (!outcome.ok && outcome.rejection.code === 'DEVICE_CODE_USED') {
      this.check();
    }
    return outcome;
  }

  async decide(decision: Decision): Promise<Outcome<DeviceDetail>> {
    const id = this.chosen() ?? '';
    const outcome = await attempt<DeviceDetail>(
      decision === 'approve' ? this.api.approveDevice(id) : this.api.rejectDevice(id),
    );
    if (outcome.ok) {
      // Mientras respondía pudo elegir otro equipo
      if (id === this.chosen()) {
        this.reading?.unsubscribe();
        this.detailState.set({ status: 'ready', device: outcome.value });
      }
      this.readList();
    } else if (outcome.rejection.code === 'DEVICE_ALREADY_DECIDED') {
      this.refresh();
    }
    return outcome;
  }

  /** Trae lo nuevo sin vaciar lo que se ve. */
  private refresh(): void {
    if (this.listState().status === 'ready') {
      this.readList();
    }
    const id = this.chosen();
    if (id && this.detailState().status === 'ready') {
      this.readDetail(id);
    }
  }

  /** Si falla, sigue lo que había; si no había nada, lo dice. */
  private readList(): void {
    this.listing?.unsubscribe();
    this.listing = this.api
      .listDevices(this.page, PAGE_SIZE)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => this.listState.set({ status: 'ready', page }),
        error: (error: unknown) => {
          if (this.listState().status !== 'ready') {
            this.listState.set({ status: 'failed', failure: failureOf(error) });
          }
        },
      });
  }

  private readDetail(id: string): void {
    this.reading?.unsubscribe();
    this.reading = this.api
      .getDevice(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (device) => this.detailState.set({ status: 'ready', device }),
        error: (error: unknown) => {
          if (this.detailState().status !== 'ready') {
            this.detailState.set({ status: 'failed', failure: failureOf(error) });
          }
        },
      });
  }

  private askOwners(branchId: string, query: string): void {
    clearTimeout(this.typing);
    this.asking?.unsubscribe();
    this.ownersState.update(({ many }) => ({ status: 'loading', items: [], many }));
    this.asking = this.api
      .listDeviceOwners(branchId, query || undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) =>
          this.ownersState.update(({ many }) => ({
            status: 'ready',
            items,
            many: many || items.length >= OWNERS_MAX,
          })),
        error: () => this.ownersState.update((state) => ({ ...state, status: 'failed' })),
      });
  }

  /** Al vencer el código mira una última vez: pudo usarse en el último momento. */
  private scheduleCheck(): void {
    const left = Date.parse(this.watched?.expiresAt ?? '') - Date.now();
    clearTimeout(this.nextCheck);
    if (left > 0) {
      this.nextCheck = setTimeout(() => this.check(), Math.min(WATCH_MS, left));
    }
  }

  private check(): void {
    const code = this.watched;
    if (!code || this.arrivedDevice()) {
      return;
    }
    if (!this.visible()) {
      this.scheduleCheck();
      return;
    }
    clearTimeout(this.nextCheck);
    this.checking?.unsubscribe();
    this.checking = this.findDevice(code.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (device) => (device ? this.welcome(device) : this.scheduleCheck()),
        error: () => this.scheduleCheck(),
      });
  }

  /** Por la lista y no por su ficha: la ficha de un equipo que aún no llega sería un error. */
  private findDevice(id: string): Observable<DeviceDetail | null> {
    return this.api
      .listDevices(0, WATCH_SIZE)
      .pipe(
        switchMap(({ items }) =>
          items.some((item) => item.id === id) ? this.api.getDevice(id) : of(null),
        ),
      );
  }

  private welcome(device: DeviceDetail): void {
    this.reading?.unsubscribe();
    this.chosen.set(device.id);
    this.detailState.set({ status: 'ready', device });
    this.arrivedDevice.set(device);
    this.page = 0;
    this.readList();
  }

  private visible(): boolean {
    return this.document.visibilityState === 'visible';
  }
}
