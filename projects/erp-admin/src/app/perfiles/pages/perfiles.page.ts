import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { Access, HasPermission, Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Banner, Button, fill, FilterBar, PageHeader } from '@techstore/ui';
import { PerfilesStore } from '../data/perfiles.store';
import { OpenProfile, ProfileRow } from '../models';
import { ProfileList } from '../ui/profile-list';
import { ProfileNotices } from '../ui/profile-notices';
import { outdatedBy, problemOf } from '../ui/rules';
import { CreateProfileDialog } from './create-profile-dialog';
import { DeactivateProfileDialog } from './deactivate-profile-dialog';
import { focusOnArrival } from './focus-on-arrival';

/**
 * Perfiles y permisos (CU-19 historia 2): todos los perfiles, con su interruptor. El servidor decide
 * cada acción; aquí solo se ocultan las que la persona no tiene.
 */
@Component({
  selector: 'erp-perfiles-page',
  imports: [
    HasPermission,
    Banner,
    Button,
    FilterBar,
    PageHeader,
    ProfileList,
    ProfileNotices,
    CreateProfileDialog,
    DeactivateProfileDialog,
  ],
  providers: [PerfilesStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './perfiles.page.html',
  styleUrl: './perfiles.page.scss',
})
export class PerfilesPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly access = inject(Access);
  private readonly router = inject(Router);

  protected readonly store = inject(PerfilesStore);
  protected readonly texts = texts.profiles;
  protected readonly query = signal('');
  protected readonly creating = signal(false);
  protected readonly target = signal<OpenProfile | null>(null);
  /** El nombre del perfil que se quiso apagar y siempre está activo. */
  private readonly always = signal<string | null>(null);
  private readonly saving = new Saving();

  protected readonly canSwitch = computed(() => this.access.can('profile:deactivate'));
  protected readonly notice = computed(() => {
    const name = this.always();
    return name === null ? null : fill(this.texts.alwaysActive, { name });
  });
  /** Quién cambió antes el perfil que se quiso apagar o encender (CU-19-E31). */
  protected readonly outdated = signal<string | null>(null);
  protected readonly problem = computed(() => problemOf(this.saving.rejection()));

  constructor() {
    this.store.load();
    focusOnArrival(this.header);
  }

  protected reload(): void {
    this.outdated.set(null);
    this.store.load();
    this.header().focus();
  }

  protected open(profileId: string): void {
    void this.router.navigate(['/perfiles', profileId]);
  }

  /** Apagar pide motivo; encender, no (FR-036). */
  protected async switch({ profile, on }: { profile: ProfileRow; on: boolean }): Promise<void> {
    if (this.saving.busy()) {
      return;
    }
    this.always.set(null);
    this.outdated.set(null);
    const current = await this.saving.run(() => this.store.read(profile.id));
    if (!current) {
      return;
    }
    if (on) {
      if (await this.saving.run(() => this.store.activate(current))) {
        void this.access.refresh();
        return;
      }
      const outdated = outdatedBy(this.saving.rejection());
      if (outdated) {
        this.saving.clear();
        this.outdated.set(outdated);
      }
    } else if (current.profile.administrator) {
      this.always.set(current.profile.name);
    } else {
      this.target.set(current);
    }
  }
}
