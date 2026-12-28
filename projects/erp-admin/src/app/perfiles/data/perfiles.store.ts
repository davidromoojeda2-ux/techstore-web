import { HttpResponse } from '@angular/common/http';
import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProfileDetail, ProfilesService } from '@techstore/api-client';
import { attempt, failureOf, Outcome } from '@techstore/auth';
import { forkJoin, map, Observable, Subscription } from 'rxjs';
import {
  EditorState,
  ListState,
  NewProfile,
  OpenProfile,
  ProfileContent,
  ProfilePreview,
  Ref,
} from '../models';

/** El nombre repetido llega como 409, pero se corrige en su campo (CU-19-E10). */
const CONFLICTS = { PROFILE_NAME_EXISTS: 'name' };

/**
 * Perfiles y permisos (CU-19 historia 2): la lista, el perfil abierto con el catálogo y los cambios.
 * Cada cambio lleva la versión que vio la persona (FR-030).
 */
@Injectable()
export class PerfilesStore {
  private readonly api = inject(ProfilesService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly listState = signal<ListState>({ status: 'loading' });
  private readonly editorState = signal<EditorState>({ status: 'loading' });
  private listing?: Subscription;
  private opening?: Subscription;

  readonly list = this.listState.asReadonly();
  readonly editor = this.editorState.asReadonly();

  load(): void {
    this.listState.set({ status: 'loading' });
    this.listing?.unsubscribe();
    this.listing = this.api
      .listProfiles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.listState.set({ status: 'ready', rows }),
        error: (error: unknown) =>
          this.listState.set({ status: 'failed', failure: failureOf(error) }),
      });
  }

  open(profileId: string): void {
    this.editorState.set({ status: 'loading' });
    this.opening?.unsubscribe();
    this.opening = forkJoin({
      open: this.api.getProfile(profileId, 'response').pipe(map(toOpen)),
      catalog: this.api.getPermissionCatalog(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ open, catalog }) => this.editorState.set({ status: 'ready', open, catalog }),
        error: (error: unknown) =>
          this.editorState.set({ status: 'failed', failure: failureOf(error) }),
      });
  }

  /** La ficha de ahora: la lista no trae la versión que pide cada cambio. */
  read(profileId: string): Promise<Outcome<OpenProfile>> {
    return this.answer(this.api.getProfile(profileId, 'response'));
  }

  /** @returns el id del perfil creado */
  create({ name, copyFromId }: NewProfile): Promise<Outcome<string>> {
    return attempt(
      this.api
        .createProfile(copyFromId ? { name, copyFromId } : { name })
        .pipe(map((created) => created.id)),
      CONFLICTS,
    );
  }

  preview(profile: ProfileContent & Ref): Promise<Outcome<ProfilePreview>> {
    return attempt(this.api.previewProfileChange(profile.id, toContent(profile)));
  }

  async save(
    { profile, version }: OpenProfile,
    content: ProfileContent,
    reason: string,
  ): Promise<Outcome<OpenProfile>> {
    const outcome = await this.answer(
      this.api.updateProfile(
        version,
        profile.id,
        { name: profile.name, ...toContent(content), reason },
        'response',
      ),
    );
    if (outcome.ok) {
      this.editorState.update((state) =>
        state.status === 'ready' ? { ...state, open: outcome.value } : state,
      );
    }
    return outcome;
  }

  deactivate({ profile, version }: OpenProfile, reason: string): Promise<Outcome<OpenProfile>> {
    return this.switched(this.api.deactivateProfile(version, profile.id, { reason }, 'response'));
  }

  activate({ profile, version }: OpenProfile): Promise<Outcome<OpenProfile>> {
    return this.switched(this.api.activateProfile(version, profile.id, 'response'));
  }

  /**
   * Quiénes pierden permisos si se apaga. La ficha trae también a quien está de baja; la vista previa,
   * solo a quien sigue activo, pero pide permiso para editar.
   */
  async affectedBy({ profile }: OpenProfile): Promise<readonly Ref[]> {
    const outcome = await this.preview(profile);
    return outcome.ok ? outcome.value.affectedUsers : profile.users;
  }

  /** Solo cambia su fila: volver a pedir la lista movería a la persona de donde está. */
  private async switched(
    request: Observable<HttpResponse<ProfileDetail>>,
  ): Promise<Outcome<OpenProfile>> {
    const outcome = await this.answer(request);
    if (outcome.ok) {
      const { id, active } = outcome.value.profile;
      this.listState.update((state) =>
        state.status === 'ready'
          ? { ...state, rows: state.rows.map((row) => (row.id === id ? { ...row, active } : row)) }
          : state,
      );
    }
    return outcome;
  }

  private answer(request: Observable<HttpResponse<ProfileDetail>>): Promise<Outcome<OpenProfile>> {
    return attempt(request.pipe(map(toOpen)), CONFLICTS);
  }
}

function toOpen(response: HttpResponse<ProfileDetail>): OpenProfile {
  return {
    // El cliente generado lo da como opcional; el contrato obliga a la respuesta 200 a traerlo
    profile: response.body as ProfileDetail as unknown as OpenProfile['profile'],
    version: response.headers.get('ETag') ?? '',
  };
}

/** El cliente generado declara los permisos como conjunto, pero un Set no pasa a JSON. */
function toContent({ permissions, limits }: ProfileContent) {
  return { permissions: [...permissions] as unknown as Set<string>, limits };
}
