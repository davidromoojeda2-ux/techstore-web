import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
} from '@angular/core';
import { Router } from '@angular/router';
import { Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Dialog } from '@techstore/ui';
import { PerfilesStore } from '../data/perfiles.store';
import { NewProfile, Ref } from '../models';
import { CreateProfileForm } from '../ui/create-profile-form';
import { problemOf } from '../ui/rules';

/** Crea un perfil y lo abre para darle sus permisos (CU-19-E9). */
@Component({
  selector: 'erp-create-profile-dialog',
  imports: [Dialog, CreateProfileForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ts-dialog [heading]="texts.heading" [open]="open()" (closed)="close()">
    @if (open()) {
      <erp-create-profile-form
        [profiles]="profiles()"
        [source]="source()"
        [serverErrors]="saving.rejection()?.fields ?? {}"
        [problem]="problem()"
        [busy]="saving.busy()"
        (submitted)="create($event)"
        (cancelled)="close()"
      />
    }
  </ts-dialog>`,
})
export class CreateProfileDialog {
  private readonly store = inject(PerfilesStore);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly open = input(false, { transform: booleanAttribute });
  /** El perfil que se duplica. */
  readonly source = input<Ref | null>(null);
  readonly closed = output();

  protected readonly texts = texts.profiles.createDialog;
  protected readonly saving = new Saving();
  protected readonly profiles = computed(() => {
    const list = this.store.list();
    return list.status === 'ready' ? list.rows : [];
  });
  protected readonly problem = computed(() =>
    problemOf(this.saving.rejection(), 'name', 'copyFromId'),
  );

  /** Mientras guarda no se cierra: la respuesta caería en otra ventana. */
  protected close(): void {
    if (this.saving.busy()) {
      return;
    }
    this.saving.clear();
    this.closed.emit();
  }

  protected async create(profile: NewProfile): Promise<void> {
    const id = await this.saving.run(() => this.store.create(profile));
    // Si salió de la página mientras llegaba la respuesta, no se le trae de vuelta
    if (id && !this.destroyRef.destroyed) {
      this.close();
      await this.router.navigate(['/perfiles', id]);
    }
  }
}
