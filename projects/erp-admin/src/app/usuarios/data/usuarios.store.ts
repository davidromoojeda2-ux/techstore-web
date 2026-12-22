import { HttpResponse } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Assignment,
  ConflictProblem,
  UserDetail as ApiUserDetail,
  ProfilesService,
  UsersService,
  ValidationProblem,
} from '@techstore/api-client';
import { failureOf, problemOf } from '@techstore/auth';
import { firstValueFrom, Observable, Subscription } from 'rxjs';
import {
  AssignmentDraft,
  CreatedUser,
  DetailState,
  ListState,
  NewUser,
  Outcome,
  ProfileOption,
  ProfilesPreview,
  Rejection,
  UserData,
  UserDetail,
} from '../models';

export const PAGE_SIZE = 12;
/** Lo que espera la búsqueda a que la persona deje de escribir. */
const TYPING_MS = 300;

/**
 * Usuarios: la lista con primero quien necesita atención, la ficha de quien se elige y los cambios
 * de su cuenta (CU-19 historia 3). Cada cambio lleva la versión que vio la persona (FR-030).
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
        next: (response) => this.showDetail(response),
        error: (error: unknown) =>
          this.detailState.set({ status: 'failed', failure: failureOf(error) }),
      });
  }

  /** @param key la misma en cada reintento del mismo formulario: nunca duplica (CU-19-E22) */
  async create(user: NewUser, key: string): Promise<Outcome<CreatedUser>> {
    const outcome = await attempt(
      this.users.createUser(key, {
        displayName: user.displayName,
        username: user.username,
        email: user.email,
        assignment: toAssignment(user.assignment),
      }),
    );
    if (outcome.ok) {
      this.load();
      this.choose(outcome.value.user.id);
    }
    return outcome;
  }

  async updateData(data: UserData): Promise<Outcome<UserDetail>> {
    const current = this.detailState();
    if (current.status !== 'ready') {
      throw new Error('Sin ficha abierta');
    }
    return this.saved(
      await attempt(this.users.updateUserData(current.version, current.user.id, data, 'response')),
    );
  }

  async preview(assignments: readonly AssignmentDraft[]): Promise<ProfilesPreview | undefined> {
    const current = this.detailState();
    if (current.status !== 'ready') {
      return undefined;
    }
    const outcome = await attempt(
      this.users.previewUserProfiles(current.user.id, {
        assignments: assignments.map(toAssignment),
      }),
    );
    return outcome.ok ? outcome.value : undefined;
  }

  async replaceProfiles(
    assignments: readonly AssignmentDraft[],
    reason: string,
  ): Promise<Outcome<UserDetail>> {
    const current = this.detailState();
    if (current.status !== 'ready') {
      throw new Error('Sin ficha abierta');
    }
    return this.saved(
      await attempt(
        this.users.replaceUserProfiles(
          current.version,
          current.user.id,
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
    this.showDetail(outcome.value);
    this.load();
    return { ok: true, value: outcome.value.body as ApiUserDetail };
  }

  private showDetail(response: HttpResponse<ApiUserDetail>): void {
    this.detailState.set({
      status: 'ready',
      user: response.body as ApiUserDetail,
      version: response.headers.get('ETag') ?? '',
    });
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

async function attempt<T>(request: Observable<T>): Promise<Outcome<T>> {
  try {
    return { ok: true, value: await firstValueFrom(request) };
  } catch (error: unknown) {
    return { ok: false, rejection: rejectionOf(error) };
  }
}

export function rejectionOf(error: unknown): Rejection {
  const failure = failureOf(error);
  const problem = problemOf(error);
  if (!problem) {
    return { fields: {}, failure };
  }
  const fields: Record<string, string> = {};
  for (const { field, code } of (problem as ValidationProblem).errors ?? []) {
    fields[field] = code;
  }
  // El usuario repetido llega como 409, pero se corrige en su campo
  if (problem.code === 'USERNAME_TAKEN') {
    fields['username'] = problem.code;
  }
  const { changedBy, changedAt } = problem as ConflictProblem;
  return {
    fields,
    code: Object.keys(fields).length > 0 ? undefined : problem.code,
    changedBy,
    changedAt,
    failure,
  };
}
