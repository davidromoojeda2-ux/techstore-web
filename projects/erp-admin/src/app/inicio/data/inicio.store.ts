import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MeService } from '@techstore/api-client';
import { Failure, failureOf } from '@techstore/auth';
import { Subscription } from 'rxjs';

export interface Branch {
  readonly id: string;
  readonly name: string;
}

export type InicioState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly name: string; readonly branches: readonly Branch[] }
  | { readonly status: 'failed'; readonly failure: Failure };

/** Nombre y sucursales de quien ingresó. Se piden al abrir la pantalla y no se guardan (FR-003). */
@Injectable()
export class InicioStore {
  private readonly me = inject(MeService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly current = signal<InicioState>({ status: 'loading' });

  private asking?: Subscription;

  readonly state = this.current.asReadonly();

  load(): void {
    this.current.set({ status: 'loading' });
    // La respuesta de una consulta anterior no debe pisar a la última
    this.asking?.unsubscribe();
    this.asking = this.me
      .getMyProfile()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ displayName, branches }) =>
          this.current.set({ status: 'ready', name: displayName, branches }),
        error: (error: unknown) =>
          this.current.set({ status: 'failed', failure: failureOf(error) }),
      });
  }
}
