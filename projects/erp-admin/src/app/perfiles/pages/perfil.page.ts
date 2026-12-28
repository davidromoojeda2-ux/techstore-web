import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Access, Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  ActionButton,
  Button,
  Dialog,
  ErrorState,
  fill,
  Icon,
  Loading,
  PageHeader,
  Switch,
} from '@techstore/ui';
import { PerfilesStore } from '../data/perfiles.store';
import { ProfileDraft, viewOf } from '../draft';
import { EditorState, LimitName, OpenProfile, ProfilePreview } from '../models';
import { ModuleEditor } from '../ui/module-editor';
import { ModuleList } from '../ui/module-list';
import { ProfileNotices } from '../ui/profile-notices';
import { ReasonForm } from '../ui/reason-form';
import { ReviewChanges } from '../ui/review-changes';
import { careOf, changedSince, outdatedBy, problemOf, usersOf } from '../ui/rules';
import { CreateProfileDialog } from './create-profile-dialog';
import { DeactivateProfileDialog } from './deactivate-profile-dialog';
import { focusOnArrival } from './focus-on-arrival';

/**
 * Un perfil, un módulo a la vez (CU-19-E11 a E16). Los cambios viven en el borrador hasta guardarlos
 * con un motivo; salir de la página los descarta (CU-19-E15).
 */
@Component({
  selector: 'erp-perfil-page',
  imports: [
    RouterLink,
    ActionButton,
    Button,
    Dialog,
    ErrorState,
    Icon,
    Loading,
    PageHeader,
    Switch,
    ModuleEditor,
    ModuleList,
    ProfileNotices,
    ReasonForm,
    ReviewChanges,
    CreateProfileDialog,
    DeactivateProfileDialog,
  ],
  providers: [PerfilesStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './perfil.page.html',
  styleUrl: './perfil.page.scss',
})
export class PerfilPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly editor = viewChild(ModuleEditor);
  private readonly reviewButton = viewChild<unknown, ElementRef<HTMLElement>>('reviewButton', {
    read: ElementRef,
  });
  private readonly access = inject(Access);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** De la dirección. */
  readonly profileId = input.required<string>();

  protected readonly store = inject(PerfilesStore);
  protected readonly texts = texts.profiles;
  protected readonly failures = texts.failures;
  protected readonly saving = new Saving();

  /** El perfil con su última versión: apagarlo la cambia, pero no toca el borrador. */
  protected readonly current = linkedSignal<OpenProfile | null>(() => {
    const state = this.store.editor();
    return state.status === 'ready' ? state.open : null;
  });
  protected readonly draft = computed(() => {
    const state = this.store.editor();
    return state.status === 'ready' ? new ProfileDraft(state.open.profile, state.catalog) : null;
  });
  protected readonly selected = linkedSignal<EditorState, string>({
    source: this.store.editor,
    computation: (state, previous) => previous?.value || firstModule(state),
  });
  /** El módulo abierto, solo. */
  protected readonly shown = computed(
    () => this.draft()?.catalog.modules.filter((module) => module.code === this.selected()) ?? [],
  );

  protected readonly preview = signal<ProfilePreview | null>(null);
  protected readonly duplicating = signal(false);
  protected readonly target = signal<OpenProfile | null>(null);
  private readonly saved = linkedSignal<string, boolean>({
    source: this.profileId,
    computation: () => false,
  });
  /** Quién lo cambió antes: hasta cargar su versión no se guarda nada encima (CU-19-E31). */
  protected readonly outdated = linkedSignal<string, string | null>({
    source: this.profileId,
    computation: () => null,
  });

  protected readonly heading = computed(() => this.current()?.profile.name ?? this.texts.title);
  protected readonly canEdit = computed(() => this.allowed('profile:edit', 'EDIT'));
  protected readonly canDuplicate = computed(() => this.allowed('profile:create', 'DUPLICATE'));
  protected readonly canSwitch = computed(
    () =>
      this.allowed('profile:deactivate', 'DEACTIVATE') && !this.current()?.profile.administrator,
  );
  protected readonly activeLabel = computed(() => {
    const profile = this.current()?.profile;
    return fill(profile?.active ? this.texts.editor.active : this.texts.editor.inactive, {
      users: usersOf(profile?.users.length ?? 0),
    });
  });
  protected readonly status = computed(() => {
    const count = this.draft()?.changes() ?? 0;
    const { change, changes, saved, unchanged } = this.texts.editor;
    if (count > 0) {
      return fill(count === 1 ? change : changes, { count });
    }
    return this.saved() ? saved : unchanged;
  });
  protected readonly reviewHeading = computed(() =>
    fill(this.texts.reviewDialog.heading, { name: this.heading() }),
  );
  protected readonly care = computed(() => careOf(this.draft()?.risks() ?? []));
  protected readonly problem = computed(() => problemOf(this.saving.rejection(), 'reason'));

  constructor() {
    // Al duplicar, la misma pantalla pasa a otro perfil: no hereda nada del anterior
    effect(() => {
      this.saving.clear();
      this.store.open(this.profileId());
    });
    focusOnArrival(this.header);
  }

  protected reload(): void {
    this.outdated.set(null);
    this.saved.set(false);
    this.store.open(this.profileId());
    this.header().focus();
  }

  protected discard(draft: ProfileDraft): void {
    draft.reset();
    this.saved.set(false);
    this.saving.clear();
    // «Descartar» se apaga: el teclado no puede quedarse en él
    this.header().focus();
  }

  protected async review(draft: ProfileDraft): Promise<void> {
    const [wrong] = draft.wrong();
    if (wrong) {
      this.correct(draft, wrong);
      return;
    }
    const { id, name } = draft.profile;
    this.preview.set(
      await this.saving.run(() => this.store.preview({ id, name, ...draft.content() })),
    );
  }

  /** Mientras revisaba, el botón estuvo apagado y perdió el foco: la ventana no puede devolvérselo. */
  protected cancelReview(): void {
    if (this.saving.busy()) {
      return;
    }
    this.closeReview();
    afterNextRender(() => this.reviewButton()?.nativeElement.focus(), { injector: this.injector });
  }

  /** Mientras la ventana se ve, nada de fuera puede recibir el foco: el título espera a que se cierre. */
  private leaveReview(): void {
    this.closeReview();
    // Pudo salir de la página mientras llegaba la respuesta
    if (!this.destroyRef.destroyed) {
      afterNextRender(() => this.header().focus(), { injector: this.injector });
    }
  }

  private closeReview(): void {
    this.preview.set(null);
    this.saving.clear();
  }

  protected async save(draft: ProfileDraft, reason: string): Promise<void> {
    const open = this.current();
    if (open && (await this.saving.run(() => this.store.save(open, draft.content(), reason)))) {
      void this.access.refresh();
      this.saved.set(true);
      this.leaveReview();
      return;
    }
    this.checkVersion();
  }

  /** Lo dice la pantalla y no la ventana: detrás sigue a la vista lo que había cambiado. */
  private checkVersion(): void {
    const outdated = outdatedBy(this.saving.rejection());
    if (outdated) {
      this.outdated.set(outdated);
      this.leaveReview();
    }
  }

  protected duplicate(): void {
    this.store.load();
    this.duplicating.set(true);
  }

  /** Apagar pide motivo; encender, no (FR-036). */
  protected async switch(open: OpenProfile, on: boolean): Promise<void> {
    if (!on) {
      this.target.set(open);
      return;
    }
    const changed = await this.saving.run(() => this.store.activate(open));
    if (open.profile.id !== this.profileId()) {
      this.saving.clear();
      return;
    }
    if (changed) {
      this.adopt(changed);
      void this.access.refresh();
      return;
    }
    this.checkVersion();
  }

  /** Con su versión nueva se guarda después el borrador: solo vale si parte del mismo contenido. */
  protected adopt(changed: OpenProfile): void {
    const seen = this.draft()?.profile;
    this.outdated.set(seen ? changedSince(seen, changed.profile) : null);
    this.current.set(changed);
  }

  private correct(draft: ProfileDraft, wrong: LimitName): void {
    draft.wrong().forEach((limit) => draft.leave(limit));
    const owner = draft.catalog.modules.find((module) => module.limits.includes(wrong));
    this.selected.set(owner?.code ?? this.selected());
    afterNextRender(() => this.editor()?.focusLimit(wrong), { injector: this.injector });
  }

  private allowed(permission: string, action: 'EDIT' | 'DEACTIVATE' | 'DUPLICATE'): boolean {
    const blocked = this.current()?.profile.blockedActions ?? [];
    return this.access.can(permission) && !blocked.some((item) => item.action === action);
  }
}

/** El primero al que entra el perfil o, si está vacío, el primero de la tienda. */
function firstModule(state: EditorState): string {
  if (state.status !== 'ready') {
    return '';
  }
  const { modules } = state.catalog;
  const { permissions } = state.open.profile;
  const open = modules.find((module) => permissions.includes(viewOf(module) ?? ''));
  return (open ?? modules[0])?.code ?? '';
}
