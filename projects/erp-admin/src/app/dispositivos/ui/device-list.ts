import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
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
import { DevicePage, DeviceRow, ListState } from '../models';
import { isOut, nameOf, statusOf, whenOf } from './rules';

/** Los equipos de sus sucursales, primero los que esperan aprobación (FR-007). */
@Component({
  selector: 'erp-device-list',
  imports: [DataTable, TableCells, Badge, Paginator, Loading, ErrorState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './device-list.html',
  styleUrl: './device-list.scss',
})
export class DeviceList {
  readonly state = input.required<ListState>();
  readonly selectedId = input<string | null>(null);
  readonly choose = output<string>();
  readonly pageChange = output<number>();
  readonly retry = output();

  protected readonly texts = texts.devices;
  protected readonly failures = texts.failures;
  protected readonly columns: readonly TableColumn[] = [
    { label: this.texts.columns.name, size: 'wide' },
    { label: this.texts.columns.branch },
    { label: this.texts.columns.lastSeen },
    { label: this.texts.columns.status, size: 'narrow' },
  ];

  protected readonly rowId = (row: DeviceRow) => row.id;
  protected readonly nameOf = nameOf;
  protected readonly rowMuted = (row: DeviceRow) => isOut(row.status);
  protected readonly statusOf = statusOf;
  protected readonly whenOf = whenOf;

  protected summaryOf({ total }: DevicePage): string {
    return `${total} ${total === 1 ? this.texts.one : this.texts.many}`;
  }

  protected positionOf({ page, size, total }: DevicePage): string {
    return fill(this.texts.page, {
      page: page + 1,
      pages: Math.max(1, Math.ceil(total / size)),
    });
  }
}
