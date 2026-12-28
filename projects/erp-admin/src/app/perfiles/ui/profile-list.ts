import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import texts from '@techstore/i18n';
import {
  DataTable,
  ErrorState,
  fill,
  listOf,
  Loading,
  Paginator,
  Switch,
  TableCells,
  TableColumn,
} from '@techstore/ui';
import { ListState, ProfileRow } from '../models';
import { searchKey } from './rules';

const PAGE_SIZE = 12;

/** Los perfiles con los módulos a los que entran, cuántos los usan y si están activos (CU-19-E8). */
@Component({
  selector: 'erp-profile-list',
  imports: [DataTable, TableCells, Switch, Paginator, Loading, ErrorState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile-list.html',
  styleUrl: './profile-list.scss',
})
export class ProfileList {
  readonly state = input.required<ListState>();
  /** Lo que se busca: un perfil o un módulo. */
  readonly query = input('');
  /** Si la persona puede apagar y encender perfiles. */
  readonly canSwitch = input(false);
  readonly choose = output<string>();
  readonly switched = output<{ readonly profile: ProfileRow; readonly on: boolean }>();
  readonly retry = output();

  protected readonly texts = texts.profiles;
  protected readonly failures = texts.failures;
  protected readonly size = PAGE_SIZE;
  protected readonly columns: readonly TableColumn[] = [
    { label: this.texts.columns.name, size: 'wide' },
    { label: this.texts.columns.modules },
    { label: this.texts.columns.users, size: 'narrow' },
    { label: this.texts.columns.active, size: 'narrow' },
  ];

  private readonly found = computed(() => {
    const state = this.state();
    const query = searchKey(this.query());
    return state.status === 'ready'
      ? state.rows.filter((row) =>
          searchKey([row.name, ...row.modules.map((m) => m.name)].join(' ')).includes(query),
        )
      : [];
  });
  protected readonly total = computed(() => this.found().length);
  /** Otra búsqueda empieza en la primera página. */
  protected readonly page = linkedSignal({ source: this.query, computation: () => 0 });
  protected readonly rows = computed(() =>
    this.found().slice(this.page() * PAGE_SIZE, (this.page() + 1) * PAGE_SIZE),
  );
  protected readonly summary = computed(
    () => `${this.total()} ${this.total() === 1 ? this.texts.one : this.texts.many}`,
  );
  protected readonly position = computed(() =>
    fill(this.texts.page, {
      page: this.page() + 1,
      pages: Math.max(1, Math.ceil(this.total() / PAGE_SIZE)),
    }),
  );

  protected readonly rowId = (row: ProfileRow) => row.id;
  protected readonly rowName = (row: ProfileRow) => row.name;
  protected readonly rowMuted = (row: ProfileRow) => !row.active;
  protected readonly modulesOf = (row: ProfileRow) =>
    listOf(row.modules.map((module) => module.name)) || this.texts.noModules;
  protected readonly usersWord = (row: ProfileRow) =>
    row.userCount === 1 ? this.texts.userWord : this.texts.usersWord;
  protected readonly switchLabel = (row: ProfileRow) =>
    fill(this.texts.activeSwitch, { name: row.name });
  protected readonly locked = (row: ProfileRow) =>
    !this.canSwitch() || row.blockedActions.some(({ action }) => action === 'DEACTIVATE');
}
