import { Component, ElementRef, input, viewChild } from '@angular/core';

/**
 * El título de la pantalla y, a su lado, sus filtros y su acción principal. Es grafito: dentro, el
 * botón principal va en amarillo y el secundario en oscuro (docs/04, «Jerarquía del color»).
 * Con `headerBack`, el enlace para volver queda antes del título.
 */
@Component({
  selector: 'ts-page-header',
  template: `<ng-content select="[headerBack]" />
    <h1 #title tabindex="-1">{{ heading() }}</h1>
    <ng-content />`,
  styleUrl: './page-header.scss',
})
export class PageHeader {
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  readonly heading = input.required<string>();

  /** Para dejar el teclado en un lugar conocido cuando desaparece lo que tenía el foco. */
  focus(): void {
    this.title().nativeElement.focus();
  }
}
