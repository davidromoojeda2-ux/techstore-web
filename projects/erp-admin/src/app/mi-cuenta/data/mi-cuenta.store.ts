import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MyAccountService } from '@techstore/api-client';
import { attempt, failureOf, Outcome, rejectionOf } from '@techstore/auth';
import { map, Subscription } from 'rxjs';
import { AccountState, Change, SessionsState } from '../models';

/** El servidor dice que lo que muestra la pantalla ya no es así. */
const STALE = ['PHONE_REQUIRED', 'PHONE_NOT_CONNECTED'];

/**
 * La cuenta de quien ingresó y sus sesiones (CU-08, historias 5 y 7). La contraseña y el celular nuevos se escriben en la
 * página de ingreso: aquí solo se pide su dirección y, al volver, qué cambió.
 */
@Injectable()
export class MiCuentaStore {
  private readonly api = inject(MyAccountService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly current = signal<AccountState>({ status: 'loading' });
  private readonly open = signal<SessionsState>({ status: 'loading' });
  private reading?: Subscription;
  private readingSessions?: Subscription;

  readonly state = this.current.asReadonly();
  readonly sessions = this.open.asReadonly();

  load(): void {
    this.current.set({ status: 'loading' });
    this.read();
  }

  /** Aparte de la cuenta: necesita que el servicio de ingreso responda. Si falla, sigue lo que había. */
  loadSessions(): void {
    if (this.open().status === 'failed') {
      this.open.set({ status: 'loading' });
    }
    this.readingSessions?.unsubscribe();
    this.readingSessions = this.api
      .listMySessions()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ sessions }) => this.open.set({ status: 'ready', sessions }),
        error: (error: unknown) => {
          if (this.open().status !== 'ready') {
            this.open.set({ status: 'failed', rejection: rejectionOf(error) });
          }
        },
      });
  }

  /** La que ya estaba cerrada también sale de la lista. */
  async closeSession(key: string): Promise<Outcome<true>> {
    const outcome = await attempt(this.api.closeMySession(key).pipe(map((): true => true)));
    if (!outcome.ok && outcome.rejection.code !== 'SESSION_NOT_FOUND') {
      return outcome;
    }
    this.open.update((state) =>
      state.status === 'ready'
        ? { ...state, sessions: state.sessions.filter((session) => session.key !== key) }
        : state,
    );
    return { ok: true, value: true };
  }

  confirmClient(noticeId: string): Promise<Outcome<true>> {
    return attempt(this.api.confirmMyNewClient(noticeId).pipe(map((): true => true)));
  }

  /** @returns la dirección donde se cambia la contraseña */
  rejectClient(noticeId: string): Promise<Outcome<string>> {
    return attempt(this.api.rejectMyNewClient(noticeId).pipe(map((step) => step.continueUrl)));
  }

  /** @returns la dirección donde se cambia */
  startPassword(): Promise<Outcome<string>> {
    return attempt(this.api.startMyPasswordChange().pipe(map((step) => step.continueUrl)));
  }

  /** @param code el del celular conectado, si ya hay uno */
  async startPhone(code?: string): Promise<Outcome<string>> {
    const body = code === undefined ? {} : { code };
    const outcome = await attempt(
      this.api.startMyPhoneConnection(body).pipe(map((step) => step.continueUrl)),
    );
    // Sin código solo se enciende: si lo pide, otra ventana ya conectó un celular
    return this.settled(outcome, code === undefined ? 'code' : undefined);
  }

  async turnOffCode(code: string): Promise<Outcome<true>> {
    const outcome = await attempt(this.api.disconnectMyPhone({ code }).pipe(map((): true => true)));
    if (outcome.ok) {
      this.read();
    }
    return this.settled(outcome);
  }

  /** Lo que cambió en la página de ingreso, del más antiguo al más nuevo; nada si canceló. */
  settle(): Promise<Outcome<readonly Change[]>> {
    return attempt(this.api.settleMyAccountChanges().pipe(map(({ changes }) => changes)));
  }

  private settled<T>(outcome: Outcome<T>, field?: string): Outcome<T> {
    if (!outcome.ok) {
      const { code, fields } = outcome.rejection;
      if (STALE.includes(code ?? '') || (field && field in fields)) {
        this.read();
      }
    }
    return outcome;
  }

  /** Si falla, sigue lo que había; si no había nada, lo dice. */
  private read(): void {
    this.reading?.unsubscribe();
    this.reading = this.api
      .getMyAccount()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (account) => this.current.set({ status: 'ready', account }),
        error: (error: unknown) => {
          if (this.current().status !== 'ready') {
            this.current.set({ status: 'failed', failure: failureOf(error) });
          }
        },
      });
  }
}
