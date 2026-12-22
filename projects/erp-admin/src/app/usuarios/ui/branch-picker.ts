import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import texts from '@techstore/i18n';
import { Switch } from '@techstore/ui';
import { Ref } from '../models';

/** Dónde vale un perfil: todas las sucursales, o las que se encienden (FR-018). */
@Component({
  selector: 'erp-branch-picker',
  imports: [Switch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <fieldset [attr.aria-describedby]="errorId() || null">
      <legend>{{ texts.form.branches }}</legend>
      <ts-switch [label]="texts.form.allBranches" [(checked)]="all" />
      @if (!all()) {
        @for (branch of branches(); track branch.id) {
          <ts-switch
            [label]="branch.name"
            [checked]="selected().includes(branch.id)"
            (checkedChange)="toggle(branch.id, $event)"
          />
        }
      }
    </fieldset>
  `,
  styleUrl: './branch-picker.scss',
})
export class BranchPicker {
  readonly branches = input.required<readonly Ref[]>();
  readonly all = model(false);
  readonly selected = model<readonly string[]>([]);
  /** El id del error que lo acompaña, si hay. */
  readonly errorId = input<string>();

  protected readonly texts = texts.users;

  protected toggle(branchId: string, on: boolean): void {
    this.selected.update((ids) =>
      on ? [...ids.filter((id) => id !== branchId), branchId] : ids.filter((id) => id !== branchId),
    );
  }
}
