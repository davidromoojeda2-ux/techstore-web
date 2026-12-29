import { Component, ElementRef, input, viewChild } from '@angular/core';

/**
 * La ficha de lo elegido en la lista. Al lado del título va lo marcado con `panelStatus`, y abajo
 * las acciones marcadas con `panelActions`.
 */
@Component({
  selector: 'ts-side-panel',
  templateUrl: './side-panel.html',
  styleUrl: './side-panel.scss',
})
export class SidePanel {
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  readonly label = input.required<string>();
  readonly heading = input.required<string>();

  /** Para dejar el teclado en la ficha cuando desaparece el botón que lo tenía. */
  focus(): void {
    this.title().nativeElement.focus();
  }
}
