import { Component, input } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive } from '@angular/router';

export interface TabItem {
  readonly label: string;
  readonly link: string;
}

/**
 * Las secciones de una pantalla, cada una con su dirección. Son enlaces: se recorren con Tab y se
 * abren con Enter, y el navegador guarda por dónde pasó la persona.
 */
@Component({
  selector: 'ts-tabs',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './tabs.html',
  styleUrl: './tabs.scss',
})
export class Tabs {
  readonly label = input.required<string>();
  readonly items = input.required<readonly TabItem[]>();

  /** La dirección exacta, sin contar filtros: `/perfiles` no es `/perfiles/comparar`. */
  protected readonly match: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };
}
