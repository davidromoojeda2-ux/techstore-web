import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Access, HasPermission, Outcome, Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  Banner,
  Button,
  Dialog,
  FieldControl,
  FilterBar,
  FormField,
  Loading,
  PageHeader,
  ReasonForm,
  Toasts,
  fill,
} from '@techstore/ui';
import { PAGE_SIZE, UsuariosStore } from '../data/usuarios.store';
import {
  AssignmentDraft,
  IssuedPassword,
  NewUser,
  ProfilesPreview,
  Ref,
  UserData,
  UserDetail,
} from '../models';
import { AssignProfilesForm } from '../ui/assign-profiles-form';
import { ChangePhoneForm } from '../ui/change-phone-form';
import { CreateUserForm } from '../ui/create-user-form';
import { CreatedPassword } from '../ui/created-password';
import { blockedBy, outdatedBy, problemOf } from '../ui/rules';
import { UserDataForm } from '../ui/user-data-form';
import { UserList } from '../ui/user-list';
import { PanelAction, UserPanel } from '../ui/user-panel';

type Open = 'none' | 'create' | 'password' | 'data' | 'assign' | 'phone' | 'deactivate';

/**
 * Usuarios (CU-19 historias 3 y 6): la lista, la ficha de quien se elige y, según los permisos de
 * cada persona, crear una cuenta, corregirla, cambiar sus perfiles o cuidarla: desbloquear, dar
 * contraseña, quitar el celular, cerrar sesiones y dar de baja. El servidor decide cada acción;
 * aquí solo se ocultan las que no tiene.
 */
@Component({
  selector: 'erp-usuarios-page',
  imports: [
    NgTemplateOutlet,
    Banner,
    HasPermission,
    PageHeader,
    FilterBar,
    FormField,
    FieldControl,
    Button,
    Dialog,
    Loading,
    ReasonForm,
    UserList,
    UserPanel,
    CreatedPassword,
    CreateUserForm,
    UserDataForm,
    AssignProfilesForm,
    ChangePhoneForm,
  ],
  providers: [UsuariosStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuarios.page.html',
  styleUrl: './usuarios.page.scss',
})
export class UsuariosPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly loadButton = viewChild<unknown, ElementRef<HTMLElement>>('loadButton', {
    read: ElementRef,
  });
  private readonly panel = viewChild.required(UserPanel);
  private readonly access = inject(Access);
  private readonly toasts = inject(Toasts);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  protected readonly store = inject(UsuariosStore);
  protected readonly texts = texts.users;
  protected readonly size = PAGE_SIZE;

  /** Las sucursales de quien usa la pantalla: solo en ellas puede dar perfiles (RN-28). */
  protected readonly branches = computed<readonly Ref[]>(() =>
    (this.access.authorization()?.branches ?? [])
      .map(({ id, name }) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es')),
  );

  protected readonly open = signal<Open>('none');
  protected readonly saving = new Saving();
  /** De quién es la contraseña que se muestra o se espera, y qué contar antes de ella. */
  protected readonly passwordFor = signal('');
  protected readonly created = signal<IssuedPassword | null>(null);
  protected readonly passwordIntro = signal<string | null>(null);
  protected readonly preview = signal<ProfilesPreview | null | undefined>(null);
  /** Por qué el servidor no aceptaría los perfiles elegidos (CU-19-E27, CU-19-E28). */
  protected readonly blocked = signal<string | null>(null);
  /** La misma en cada intento del mismo formulario: un reintento nunca duplica (CU-19-E22). */
  private creationKey = crypto.randomUUID();
  private previewing = 0;

  protected readonly selected = computed(() => {
    const state = this.store.detail();
    return state.status === 'ready' ? state.user : null;
  });

  protected readonly createdHeading = computed(() =>
    fill(this.texts.created.heading, { name: this.passwordFor() }),
  );

  /** Quién guardó antes esta cuenta: la ventana ofrece cargar su versión (CU-19-E31). */
  protected readonly outdated = computed(() => outdatedBy(this.saving.rejection()));
  protected readonly loadTheirs = texts.failures.loadTheirs;

  protected readonly problem = computed(() =>
    problemOf(this.saving.rejection(), this.open() === 'assign'),
  );

  /** Lo que se hace desde la ficha, sin ventana, y con quién: su error no sale en la de otra. */
  protected readonly care = new Saving();
  private readonly caring = signal<{ action: PanelAction; userId: string } | null>(null);
  private readonly caringHere = computed(() => {
    const caring = this.caring();
    return caring?.userId === this.selected()?.id ? caring : null;
  });
  protected readonly acting = computed(() =>
    this.care.busy() ? (this.caringHere()?.action ?? null) : null,
  );
  protected readonly careProblem = computed(() =>
    this.caringHere() ? problemOf(this.care.rejection(), false) : null,
  );

  protected readonly fieldErrors = computed(() => this.saving.rejection()?.fields ?? {});

  constructor() {
    this.store.load();
    this.store.loadProfiles();
  }

  protected retry(): void {
    this.store.load();
    this.header().focus();
  }

  /** Cierra la ventana y muestra la cuenta como la dejó la otra persona. */
  protected reload(): void {
    this.close();
    this.store.choose(this.store.selectedId() ?? '');
    this.store.load();
    // Mientras la ventana se ve, nada de fuera puede recibir el foco
    afterNextRender(() => this.header().focus(), { injector: this.injector });
  }

  protected openCreate(): void {
    this.creationKey = crypto.randomUUID();
    this.show('create');
  }

  protected openAssign(): void {
    this.preview.set(null);
    this.show('assign');
  }

  /** Mientras guarda no se cierra: la respuesta caería en la ficha de otra persona. */
  protected close(): void {
    if (this.saving.busy()) {
      return;
    }
    this.open.set('none');
    this.saving.clear();
    this.created.set(null);
    this.passwordIntro.set(null);
  }

  protected async create(user: NewUser): Promise<void> {
    const outcome = await this.saving.run(() => this.store.create(user, this.creationKey));
    if (outcome) {
      this.passwordFor.set(outcome.user.displayName);
      this.created.set(outcome);
      this.open.set('password');
    }
  }

  protected unlock(user: UserDetail): Promise<void> {
    return this.act('unlock', user, () => this.store.unlock(), this.texts.panel.unlocked);
  }

  protected closeSessions(user: UserDetail): Promise<void> {
    return this.act(
      'sessions',
      user,
      () => this.store.closeSessions(),
      this.texts.panel.sessionsClosed,
    );
  }

  protected async givePassword(user: UserDetail): Promise<void> {
    await this.issue(user, () => this.store.givePassword());
  }

  /** Dar de baja pide su motivo; activar no, pero trae una contraseña nueva (FR-020, FR-036). */
  protected async activate(user: UserDetail, active: boolean): Promise<void> {
    if (!active) {
      this.show('deactivate');
      return;
    }
    const given = await this.issue(user, () => this.store.reactivate());
    if (given) {
      const { restored, noProfiles } = this.texts.passwordDialog;
      const some = given.user.profiles.some((profile) => profile.active);
      this.passwordIntro.set(fill(some ? restored : noProfiles, { name: given.user.displayName }));
    }
  }

  protected async removePhone(reason: string): Promise<void> {
    await this.confirm(() => this.store.removePhone(reason), this.texts.phoneDialog.saved);
  }

  protected async deactivate(reason: string): Promise<void> {
    await this.confirm(() => this.store.deactivate(reason), this.texts.deactivateDialog.saved);
  }

  protected async saveData(data: UserData): Promise<void> {
    await this.confirm(() => this.store.updateData(data), this.texts.dataDialog.saved);
  }

  protected async checkProfiles(assignments: readonly AssignmentDraft[]): Promise<void> {
    const ask = ++this.previewing;
    // Lo que se rechazó ya no es lo elegido; un choque sigue hasta cargar la otra versión
    if (!this.outdated()) {
      this.saving.clear();
    }
    this.preview.set(undefined);
    this.blocked.set(null);
    const outcome = await this.store.preview(assignments);
    // Solo la última revisión cuenta: una anterior pudo llegar después
    if (ask === this.previewing) {
      this.preview.set(outcome.ok ? outcome.value : null);
      this.blocked.set(outcome.ok ? null : blockedBy(outcome.rejection));
    }
  }

  protected async saveProfiles(change: {
    assignments: readonly AssignmentDraft[];
    reason: string;
  }): Promise<void> {
    await this.confirm(
      () => this.store.replaceProfiles(change.assignments, change.reason),
      this.texts.assignDialog.saved,
    );
  }

  /** Lo que se guarda desde una ventana: si se pudo, se cierra y lo avisa (RNF-30). */
  private async confirm(save: () => Promise<Outcome<UserDetail>>, done: string): Promise<void> {
    const user = await this.saving.run(save);
    if (user) {
      this.close();
      this.toasts.show(fill(done, { name: user.displayName }));
      this.keepFocus();
    } else {
      this.showConflict();
    }
  }

  /** Lo que se hace con un toque en la ficha: el error se queda en ella. */
  private async act(
    action: PanelAction,
    { id, displayName }: UserDetail,
    run: () => Promise<Outcome<UserDetail>>,
    done: string,
  ): Promise<void> {
    this.caring.set({ action, userId: id });
    if (await this.care.run(run)) {
      this.toasts.show(fill(done, { name: displayName }));
    }
    this.keepFocus();
  }

  /** La ventana se abre antes de pedirla: así nadie la pierde al pasar a otra cosa. */
  private async issue(
    { displayName }: UserDetail,
    request: () => Promise<Outcome<IssuedPassword>>,
  ): Promise<IssuedPassword | null> {
    this.show('password');
    this.passwordFor.set(displayName);
    const given = await this.saving.run(request);
    this.created.set(given);
    if (!given) {
      this.showConflict();
    }
    return given;
  }

  /** Si el botón que tenía el teclado ya no está, sigue en la ficha. */
  private keepFocus(): void {
    if (this.destroyRef.destroyed) {
      return;
    }
    afterNextRender(
      () => {
        if (this.document.activeElement === this.document.body) {
          this.panel().focus();
        }
      },
      { injector: this.injector },
    );
  }

  /** El aviso va arriba y la ventana es larga: el foco la lleva hasta él. */
  private showConflict(): void {
    if (this.outdated() && !this.destroyRef.destroyed) {
      afterNextRender(() => this.loadButton()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  protected headingFor(template: string, user: UserDetail): string {
    return fill(template, { name: user.displayName });
  }

  protected show(dialog: Open): void {
    this.saving.clear();
    this.care.clear();
    this.open.set(dialog);
  }
}
