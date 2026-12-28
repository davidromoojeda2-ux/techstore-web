import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  contentChild,
  Directive,
  ElementRef,
  input,
  output,
  TemplateRef,
  viewChildren,
  ViewEncapsulation,
} from '@angular/core';

export interface TableColumn {
  readonly label: string;
  /** Angosta para un estado, ancha para un nombre; sin ella, reparte lo que sobra. */
  readonly size?: 'narrow' | 'wide';
}

/** Las celdas que siguen a la primera, con la fila como `let-row`. */
@Directive({ selector: 'ng-template[tsCells]' })
export class TableCells {}

/**
 * Lista con una fila elegida, como la de Usuarios. La primera celda es un botón con el nombre: se
 * elige con el ratón en cualquier parte de la fila, o con Tab, flechas y Enter.
 *
 * Si la lista queda angosta, cada fila pasa a ficha: nombre y última celda arriba, lo demás debajo. Los
 * `role` hacen que el lector de pantalla la siga leyendo como tabla; las celdas llevan `role="cell"`.
 */
@Component({
  selector: 'ts-data-table',
  imports: [NgTemplateOutlet],
  templateUrl: './data-table.html',
  styleUrl: './data-table.scss',
  encapsulation: ViewEncapsulation.None,
})
export class DataTable<T> {
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('pick');

  readonly label = input.required<string>();
  readonly columns = input.required<readonly TableColumn[]>();
  readonly rows = input.required<readonly T[]>();
  readonly rowId = input.required<(row: T) => string>();
  /** El texto de la primera celda, que elige la fila. */
  readonly primary = input.required<(row: T) => string>();
  readonly selectedId = input<string | null>();
  /** Filas apagadas, como una cuenta de baja. */
  readonly muted = input<(row: T) => boolean>(() => false);
  readonly emptyText = input.required<string>();
  readonly choose = output<T>();

  protected readonly cells = contentChild(TableCells, { read: TemplateRef });

  protected onKey(event: KeyboardEvent, index: number): void {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step === undefined) {
      return;
    }
    event.preventDefault();
    const buttons = this.buttons();
    buttons[Math.min(Math.max(index + step, 0), buttons.length - 1)]?.nativeElement.focus();
  }
}
