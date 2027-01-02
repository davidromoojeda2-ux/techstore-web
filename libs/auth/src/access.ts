import { computed, DestroyRef, DOCUMENT, inject, Injectable, signal } from '@angular/core';
import { AuthorizationService, MyAuthorization } from '@techstore/api-client';
import { timeout } from 'rxjs';
import { Failure, failureOf } from './failure';

/** Un cambio de permisos debe regir en 60 segundos como máximo (FR-004). */
const REFRESH_MS = 50_000;
/** Sin este límite, una consulta que la red deja colgada retendría a todas las siguientes. */
const ANSWER_MS = 10_000;
const ACTIVITY = ['pointerdown', 'keydown'] as const;

/**
 * Lo que la persona puede ver y hacer, según el servidor (research R17). Sirve para mostrar u
 * ocultar: cada solicitud la decide el servidor.
 *
 * Se vuelve a pedir solo cuando alguien usa la pantalla. Si preguntara sin nadie delante, la
 * sesión nunca cumpliría los 30 minutos sin uso.
 */
@Injectable({ providedIn: 'root' })
export class Access {
  private readonly api = inject(AuthorizationService);
  private readonly document = inject(DOCUMENT);

  private asking?: Promise<void>;
  private askedAt?: number;
  private next?: ReturnType<typeof setTimeout>;
  private readonly current = signal<MyAuthorization | undefined>(undefined, {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  private readonly failureState = signal<Failure | undefined>(undefined);

  /** Cambia solo si cambió algo: la misma respuesta no vuelve a dibujar la pantalla. */
  readonly authorization = this.current.asReadonly();
  /** Por qué falló la última consulta. Los accesos anteriores siguen en uso. */
  readonly failure = this.failureState.asReadonly();
  /** Módulos que puede abrir, en el orden del menú. */
  readonly modules = computed(() => this.current()?.modules ?? []);
  readonly withoutProfile = computed(() => {
    const known = this.current();
    return !!known && !known.administrator && known.branches.length === 0;
  });

  constructor() {
    const onActivity = () => this.refreshSoon();
    const onVisible = () => {
      if (this.askedAt !== undefined && this.document.visibilityState === 'visible') {
        void this.refresh();
      }
    };
    ACTIVITY.forEach((type) => this.document.addEventListener(type, onActivity));
    this.document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.next);
      ACTIVITY.forEach((type) => this.document.removeEventListener(type, onActivity));
      this.document.removeEventListener('visibilitychange', onVisible);
    });
  }

  /** Si tiene el permiso en esa sucursal o, sin indicarla, en alguna de las suyas (FR-002). */
  can(permission: string, branchId?: string): boolean {
    const branches = this.current()?.branches ?? [];
    return branches.some(
      (branch) =>
        (branchId === undefined || branch.id === branchId) &&
        // El cliente generado lo declara como conjunto, pero llega como lista
        Array.from(branch.permissions).includes(permission),
    );
  }

  /**
   * Si la instalación tiene el módulo, aunque la persona no pueda abrirlo (RF-LIC-03). Mientras no se
   * sepa, dice que sí: la dirección pedida se conserva y el marco explica qué pasó.
   */
  has(moduleCode: string): boolean {
    return this.current()?.availableModules.includes(moduleCode) ?? true;
  }

  /** Espera a conocer los accesos, sin pedirlos otra vez si ya los tiene. */
  ready(): Promise<void> {
    return this.current() ? Promise.resolve() : this.refresh();
  }

  /** Termina también si falla; no termina si ya no hay sesión, porque la página se va. */
  refresh(): Promise<void> {
    this.asking ??= new Promise<void>((resolve) => {
      clearTimeout(this.next);
      this.next = undefined;
      this.askedAt = Date.now();
      const finish = (failure?: Failure) => {
        this.asking = undefined;
        this.failureState.set(failure);
        resolve();
      };
      this.api
        .getMyAuthorization()
        .pipe(timeout(ANSWER_MS))
        .subscribe({
          next: (authorization) => {
            this.current.set(authorization);
            finish();
          },
          error: (error: unknown) => finish(failureOf(error)),
        });
    });
    return this.asking;
  }

  /** Tras un cambio propio: la respuesta que ya venía en camino puede ser de antes. */
  async renew(): Promise<void> {
    await this.asking;
    await this.refresh();
  }

  private refreshSoon(): void {
    if (this.askedAt === undefined || this.next !== undefined) {
      return;
    }
    const wait = this.askedAt + REFRESH_MS - Date.now();
    if (wait <= 0) {
      void this.refresh();
    } else {
      this.next = setTimeout(() => void this.refresh(), wait);
    }
  }
}
