import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import {
  Badge,
  DataTable,
  ErrorState,
  Loading,
  Paginator,
  TableCells,
  TableColumn,
  fill,
} from '@techstore/ui';
import { ListState, UserRow } from '../models';
import { branchesOf, statusOf } from './rules';

/** La lista de cuentas con su estado, primero quien necesita atención (FR-019). */
@Component({
  selector: 'erp-user-list',
  imports: [DataTable, TableCells, Badge, Paginator, Loading, ErrorState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss',
})
export class UserList {
  readonly state = input.required<ListState>();
  readonly selectedId = input<string | null>(null);
  readonly size = input.required<number>();
  readonly choose = output<string>();
  readonly pageChange = output<number>();
  readonly retry = output();

  protected readonly texts = texts.users;
  protected readonly failures = texts.failures;
  protected readonly columns: readonly TableColumn[] = [
    { label: this.texts.columns.name, size: 'wide' },
    { label: this.texts.columns.profiles },
    { label: this.texts.columns.branches },
    { label: this.texts.columns.status, size: 'narrow' },
  ];

  protected readonly rowId = (row: UserRow) => row.id;
  protected readonly rowName = (row: UserRow) => row.displayName;
  protected readonly rowMuted = (row: UserRow) => row.status === 'INACTIVE';
  protected readonly profilesOf = (row: UserRow) =>
    row.profiles.map((profile) => profile.name).join(', ');
  protected readonly branchesOf = (row: UserRow) => branchesOf(row.profiles);
  protected readonly statusOf = statusOf;

  private readonly total = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? state.page.total : 0;
  });

  protected readonly summary = computed(
    () => `${this.total()} ${this.total() === 1 ? this.texts.one : this.texts.many}`,
  );

  protected readonly position = computed(() => {
    const state = this.state();
    const page = state.status === 'ready' ? state.page.page : 0;
    return fill(this.texts.page, {
      page: page + 1,
      pages: Math.max(1, Math.ceil(this.total() / this.size())),
    });
  });
}
