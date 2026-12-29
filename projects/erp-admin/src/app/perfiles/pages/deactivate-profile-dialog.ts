import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Access, Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Dialog, fill, ReasonForm } from '@techstore/ui';
import { PerfilesStore } from '../data/perfiles.store';
import { OpenProfile, Ref } from '../models';
import { namesOf, outdatedBy, problemOf } from '../ui/rules';

/** Antes de apagar un perfil, dice quiénes pierden sus permisos y pide el motivo (FR-013). */
@Component({
  selector: 'erp-deactivate-profile-dialog',
  imports: [Dialog, ReasonForm],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ts-dialog [heading]="heading()" [open]="people() !== null" (closed)="close()">
    @if (people() !== null) {
      <ts-reason-form
        variant="danger"
        [label]="form.reason"
        [missingText]="form.errors.reason"
        [cancelLabel]="form.cancel"
        [example]="texts.example"
        [submitLabel]="texts.submit"
        [busyLabel]="texts.busy"
        [busy]="saving.busy()"
        [problem]="problem()"
        (submitted)="save($event)"
        (cancelled)="close()"
      >
        <p>{{ affects() }}</p>
      </ts-reason-form>
    }
  </ts-dialog>`,
})
export class DeactivateProfileDialog {
  private readonly store = inject(PerfilesStore);
  private readonly access = inject(Access);
  private readonly destroyRef = inject(DestroyRef);

  /** El perfil por apagar, con la versión que se vio. */
  readonly target = input<OpenProfile | null>(null);
  readonly closed = output();
  readonly done = output<OpenProfile>();
  /** Otra persona lo cambió antes: quién y a qué hora. */
  readonly outdated = output<string>();

  protected readonly texts = texts.profiles.deactivateDialog;
  protected readonly form = texts.profiles;
  protected readonly saving = new Saving();
  /** Nada mientras no se sabe a quiénes afecta: la ventana espera a decirlo. */
  protected readonly people = signal<readonly Ref[] | null>(null);
  protected readonly problem = computed(() => problemOf(this.saving.rejection()));
  protected readonly heading = computed(() =>
    fill(this.texts.heading, { name: this.target()?.profile.name ?? '' }),
  );
  protected readonly affects = computed(() => {
    const people = this.people() ?? [];
    return people.length === 0
      ? this.texts.nobody
      : fill(people.length === 1 ? this.texts.one : this.texts.many, { names: namesOf(people) });
  });

  constructor() {
    effect(() => void this.ask(this.target()));
  }

  /** Mientras guarda no se cierra: la respuesta caería en otra ventana. */
  protected close(): void {
    if (this.saving.busy()) {
      return;
    }
    this.saving.clear();
    this.closed.emit();
  }

  protected async save(reason: string): Promise<void> {
    const target = this.target();
    const changed = target && (await this.saving.run(() => this.store.deactivate(target, reason)));
    if (changed) {
      void this.access.refresh();
    }
    // Pudo salir de la página mientras llegaba la respuesta
    if (this.destroyRef.destroyed) {
      return;
    }
    if (changed) {
      this.done.emit(changed);
      this.close();
      return;
    }
    const outdated = outdatedBy(this.saving.rejection());
    if (outdated) {
      this.outdated.emit(outdated);
      this.close();
    }
  }

  private async ask(target: OpenProfile | null): Promise<void> {
    this.people.set(null);
    if (target) {
      const people = await this.store.affectedBy(target);
      // Pudo cerrarse o cambiar de perfil mientras llegaba la respuesta
      if (target === this.target()) {
        this.people.set(people);
      }
    }
  }
}
