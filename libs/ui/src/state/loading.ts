import { Component, input } from '@angular/core';

/** Filas vacías mientras llegan los datos. El lector de pantalla oye `label`. */
@Component({
  selector: 'ts-loading',
  templateUrl: './loading.html',
  styleUrl: './loading.scss',
})
export class Loading {
  readonly label = input.required<string>();
  protected readonly rows = [1, 2, 3];
}
