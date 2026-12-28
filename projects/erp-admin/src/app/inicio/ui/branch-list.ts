import { Component, input } from '@angular/core';
import { EmptyState, RowIcon } from '@techstore/ui';
import texts from '@techstore/i18n';

/** Sucursales de la persona, o a quién avisar si todavía no tiene ninguna (H1-E6). */
@Component({
  selector: 'erp-branch-list',
  imports: [EmptyState, RowIcon],
  templateUrl: './branch-list.html',
  styleUrl: './branch-list.scss',
})
export class BranchList {
  readonly branches = input.required<readonly { readonly id: string; readonly name: string }[]>();
  protected readonly texts = texts.home;
}
