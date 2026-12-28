import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  OnInit,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import texts from '@techstore/i18n';
import { ActionButton, Banner, Button, FieldControl, FormField, fill, listOf } from '@techstore/ui';
import { AssignmentDraft, ProfileOption, ProfilesPreview, Ref, UserDetail } from '../models';
import { BranchPicker } from './branch-picker';
import { messageFor, RULES } from './rules';

interface Row extends AssignmentDraft {
  readonly name: string;
}

/**
 * Los perfiles que tendrá una persona, cada uno en sus sucursales, con lo que eso le abre antes
 * de guardar (FR-017, CU-19-E23).
 */
@Component({
  selector: 'erp-assign-profiles-form',
  imports: [
    Banner,
    ReactiveFormsModule,
    FormField,
    FieldControl,
    BranchPicker,
    ActionButton,
    Button,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assign-profiles-form.html',
  styleUrls: ['./forms.scss', './assign-profiles-form.scss'],
})
export class AssignProfilesForm implements OnInit {
  readonly user = input.required<UserDetail>();
  readonly profiles = input.required<readonly ProfileOption[]>();
  readonly branches = input.required<readonly Ref[]>();
  /** `undefined` mientras se revisa. */
  readonly preview = input<ProfilesPreview | null | undefined>(null);
  /** Por qué no se podrían guardar: mientras lo diga, no se envía. */
  readonly blocked = input<string | null>(null);
  readonly serverErrors = input<Readonly<Record<string, string>>>({});
  readonly problem = input<string | null>(null);
  readonly busy = input(false);
  /** Cada cambio de la lista, para revisar a qué entrará. */
  readonly changed = output<readonly AssignmentDraft[]>();
  readonly submitted = output<{ assignments: readonly AssignmentDraft[]; reason: string }>();
  readonly cancelled = output();

  protected readonly texts = texts.users;
  protected readonly rows = signal<readonly Row[]>([]);
  protected readonly adding = new FormControl('', { nonNullable: true });
  protected readonly addAll = signal(false);
  protected readonly addBranches = signal<readonly string[]>([]);
  protected readonly reason = new FormControl('', { nonNullable: true, validators: RULES.reason });
  /** Sin él Angular no toma el formulario y el navegador lo enviaría de verdad. */
  protected readonly form = new FormGroup({ adding: this.adding, reason: this.reason });
  protected readonly tried = signal(false);
  protected readonly addTried = signal(false);
  private readonly reasonLeft = signal(false);
  private readonly version = signal(0);

  protected readonly branchNames = computed(
    () => new Map(this.branches().map((branch) => [branch.id, branch.name])),
  );

  protected readonly effect = computed(() => {
    const preview = this.preview();
    if (preview === undefined) {
      return this.texts.assignDialog.checking;
    }
    if (!preview) {
      return null;
    }
    const modules = preview.newModules.map((module) => module.name);
    const opens = modules.length
      ? fill(this.texts.assignDialog.newModules, { modules: listOf(modules) })
      : this.texts.assignDialog.noNewModules;
    return preview.needsCode ? `${opens} ${this.texts.assignDialog.needsCode}` : opens;
  });

  protected readonly messages = computed(() => {
    this.version();
    const server = this.serverErrors();
    return {
      reason: messageFor('reason', this.reason, server, this.tried() || this.reasonLeft()),
      branches:
        messageFor('branches', null, server, false) ??
        (this.addTried() && !this.addAll() && this.addBranches().length === 0
          ? this.texts.errors.branches
          : null),
      profile:
        messageFor('profile', null, server, false) ??
        (this.addTried() && !this.adding.value ? this.texts.errors.profile : null),
    };
  });

  constructor() {
    effect(() => {
      const rows = this.rows();
      untracked(() =>
        this.changed.emit(
          rows.map(({ profileId, allBranches, branchIds }) => ({
            profileId,
            allBranches,
            branchIds,
          })),
        ),
      );
    });
  }

  ngOnInit(): void {
    this.rows.set(
      this.user().profiles.map((profile) => ({
        profileId: profile.profileId,
        name: profile.name,
        allBranches: profile.allBranches,
        branchIds: profile.branches.map((branch) => branch.id),
      })),
    );
    this.reason.valueChanges.subscribe(() => this.version.update((n) => n + 1));
    this.adding.valueChanges.subscribe(() => this.version.update((n) => n + 1));
  }

  protected where(row: Row): string {
    if (row.allBranches) {
      return this.texts.panel.allBranches;
    }
    const names = this.branchNames();
    return listOf(row.branchIds.map((id) => names.get(id) ?? '').filter(Boolean));
  }

  protected removeLabel(row: Row): string {
    return fill(this.texts.assignDialog.remove, { profile: row.name });
  }

  protected remove(profileId: string): void {
    this.rows.update((rows) => rows.filter((row) => row.profileId !== profileId));
  }

  /** Agregar un perfil que ya tiene cambia sus sucursales. */
  protected add(): void {
    this.addTried.set(true);
    const profile = this.profiles().find((option) => option.id === this.adding.value);
    if (!profile || (!this.addAll() && this.addBranches().length === 0)) {
      return;
    }
    const row: Row = {
      profileId: profile.id,
      name: profile.name,
      allBranches: this.addAll(),
      branchIds: this.addAll() ? [] : this.addBranches(),
    };
    this.rows.update((rows) => [
      ...rows.filter((current) => current.profileId !== row.profileId),
      row,
    ]);
    this.adding.setValue('');
    this.addAll.set(false);
    this.addBranches.set([]);
    this.addTried.set(false);
  }

  protected leaveReason(): void {
    this.reasonLeft.set(true);
  }

  protected submit(): void {
    this.tried.set(true);
    if (this.reason.invalid || this.blocked()) {
      return;
    }
    this.submitted.emit({
      assignments: this.rows().map(({ profileId, allBranches, branchIds }) => ({
        profileId,
        allBranches,
        branchIds,
      })),
      reason: this.reason.value.trim(),
    });
  }
}
