import { HttpResponse } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Assignment,
  UserDetail as ApiUserDetail,
  UserWithPassword as ApiUserWithPassword,
  ProfilesService,
  UsersService,
} from '@techstore/api-client';
import { attempt, failureOf, Outcome } from '@techstore/auth';
import { Subscription } from 'rxjs';
import {
  AssignmentDraft,
  DetailState,
  IssuedPassword,
  ListState,
  NewUser,
  ProfileOption,
  ProfilesPreview,
  UserData,
  UserDetail,
} from '../models';

export const PAGE_SIZE = 12;
/** Lo que espera la búsqueda a que la persona deje de escribir. */
const TYPING_MS = 300;
/** El usuario repetido llega como 409, pero se corrige en su campo. */
const CONFLICTS = { USERNAME_TAKEN: 'username' };

/**
 * Usuarios: la lista con primero quien necesita atención, la ficha de quien se elige y los cambios
 * de su cuenta (CU-19 historias 3 y 6). Lo que se corrige lleva la versión que vio la persona
 * (FR-030).
 */
@Injectable()
export class UsuariosStore {
  private readonly users = inject(UsersService);
  private readonly profilesApi = inject(ProfilesService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly listState = signal<ListState>({ status: 'loading' });
  private readonly detailState = signal<DetailState>({ status: 'none' });
  private readonly profileRows = signal<readonly ProfileOption[]>([]);
  private readonly filters = signal({ query: '', branchId: '', page: 0 });
  private readonly chosen = signal<string | null>(null);

  private listing?: Subscription;
  private reading?: Subscription;
  private typing?: ReturnType<typeof setTimeout>;

  readonly list = this.listState.asReadonly();
  readonly detail = this.detailState.asReadonly();
  /** Los que se pueden dar: un perfil apagado no se asigna (FR-017). */
  readonly profiles = this.profileRows.asReadonly();
  readonly criteria = this.filters.asReadonly();
  readonly selectedId = this.chosen.asReadonly();

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.typing));
  }

  load(): void {
    const { query, branchId, page } = this.filters();
    this.listState.set({ status: 'loading' });
    this.listing?.unsubscribe();
    this.listing = this.users
      .listUsers(query.trim() || undefined, branchId || undefined, page, PAGE_SIZE)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.listState.set({ status: 'ready', page: result }),
        error: (error: unknown) =>
          this.listState.set({ status: 'failed', failure: failureOf(error) }),
      });
  }

  loadProfiles(): void {
    this.profilesApi
      .listProfiles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) =>
          this.profileRows.set(
            rows.filter((row) => row.active).map(({ id, name }) => ({ id, name })),
          ),
        // Sin la lista, crear y asignar muestran el error del servidor al guardar
        error: () => this.profileRows.set([]),
      });
  }

  search(query: string): void {
    this.filters.update((current) => ({ ...current, query, page: 0 }));
    clearTimeout(this.typing);
    this.typing = setTimeout(() => this.load(), TYPING_MS);
  }

  filterBranch(branchId: string): void {
    this.filters.update((current) => ({ ...current, branchId, page: 0 }));
    this.load();
  }

  goTo(page: number): void {
    this.filters.update((current) => ({ ...current, page }));
    this.load();
  }

  choose(userId: string): void {
    this.chosen.set(userId);
    this.detailState.set({ status: 'loading' });
    this.reading?.unsubscribe();
    this.reading = this.users
      .getUser(userId, 'response')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.showDetail(response.body as ApiUserDetail, response),
        error: (error: unknown) =>
          this.detailState.set({ status: 'failed', failure: failureOf(error) }),
      });
  }

  /** @param key la misma en cada reintento del mismo formulario: nunca duplica (CU-19-E22) */
  async create(user: NewUser, key: string): Promise<Outcome<IssuedPassword>> {
    const outcome = await attempt(
      this.users.createUser(key, {
        displayName: user.displayName,
        username: user.username,
        email: user.email,
        assignment: toAssignment(user.assignment),
      }),
      CONFLICTS,
    );
    if (outcome.ok) {
      this.load();
      this.choose(outcome.value.user.id);
    }
    return outcome;
  }

  async updateData(data: UserData): Promise<Outcome<UserDetail>> {
    const { version, user } = this.opened();
    return this.saved(await attempt(this.users.updateUserData(version, user.id, data, 'response')));
  }

  async unlock(): Promise<Outcome<UserDetail>> {
    return this.saved(await attempt(this.users.unlockUser(this.opened().user.id, 'response')));
  }

  async closeSessions(): Promise<Outcome<UserDetail>> {
    return this.saved(
      await attempt(this.users.closeUserSessions(this.opened().user.id, 'response')),
    );
  }

  /** Solo después de comprobar que es la persona: el servidor guarda que se hizo (FR-026). */
  async removePhone(reason: string): Promise<Outcome<UserDetail>> {
    return this.saved(
      await attempt(
        this.users.removeUserPhone(
          this.opened().user.id,
          { identityChecked: true, reason },
          'response',
        ),
      ),
    );
  }

  async deactivate(reason: string): Promise<Outcome<UserDetail>> {
    const { version, user } = this.opened();
    return this.saved(
      await attempt(this.users.deactivateUser(version, user.id, { reason }, 'response')),
    );
  }

  async givePassword(): Promise<Outcome<IssuedPassword>> {
    return this.issued(
      await attempt(this.users.giveTemporaryPassword(this.opened().user.id, 'response')),
    );
  }

  async reactivate(): Promise<Outcome<IssuedPassword>> {
    const { version, user } = this.opened();
    return this.issued(await attempt(this.users.reactivateUser(version, user.id, 'response')));
  }

  async preview(assignments: readonly AssignmentDraft[]): Promise<Outcome<ProfilesPreview>> {
    return attempt(
      this.users.previewUserProfiles(this.opened().user.id, {
        assignments: assignments.map(toAssignment),
      }),
    );
  }

  async replaceProfiles(
    assignments: readonly AssignmentDraft[],
    reason: string,
  ): Promise<Outcome<UserDetail>> {
    const { version, user } = this.opened();
    return this.saved(
      await attempt(
        this.users.replaceUserProfiles(
          version,
          user.id,
          { assignments: assignments.map(toAssignment), reason },
          'response',
        ),
      ),
    );
  }

  private saved(outcome: Outcome<HttpResponse<ApiUserDetail>>): Outcome<UserDetail> {
    if (!outcome.ok) {
      return outcome;
    }
    const user = outcome.value.body as ApiUserDetail;
    this.refresh(user, outcome.value);
    return { ok: true, value: user };
  }

  /** La contraseña solo vuelve a quien la pidió: no se guarda en la ficha (FR-021). */
  private issued(outcome: Outcome<HttpResponse<ApiUserWithPassword>>): Outcome<IssuedPassword> {
    if (!outcome.ok) {
      return outcome;
    }
    const given = outcome.value.body as ApiUserWithPassword;
    this.refresh(given.user, outcome.value);
    return { ok: true, value: given };
  }

  private refresh(user: UserDetail, response: HttpResponse<unknown>): void {
    // Mientras respondía pudo elegir a otra persona
    if (user.id === this.chosen()) {
      this.showDetail(user, response);
    }
    this.load();
  }

  private showDetail(user: UserDetail, response: HttpResponse<unknown>): void {
    this.detailState.set({ status: 'ready', user, version: response.headers.get('ETag') ?? '' });
  }

  private opened(): Extract<DetailState, { status: 'ready' }> {
    const current = this.detailState();
    if (current.status !== 'ready') {
      throw new Error('Sin ficha abierta');
    }
    return current;
  }
}

/** El cliente generado declara las sucursales como conjunto, pero un Set no pasa a JSON. */
function toAssignment(draft: AssignmentDraft): Assignment {
  return {
    profileId: draft.profileId,
    allBranches: draft.allBranches,
    branchIds: (draft.allBranches ? [] : [...draft.branchIds]) as unknown as Set<string>,
  };
}
