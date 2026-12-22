import { Component, input } from '@angular/core';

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
  readonly label = input.required<string>();
  readonly heading = input.required<string>();
}
