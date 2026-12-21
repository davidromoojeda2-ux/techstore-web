import { Component, input } from '@angular/core';

/**
 * Página completa de quien no ha entrado: la placa de Tech Solutions y, al lado, qué pasó y cómo seguir.
 * La página de ingreso la dibuja Keycloak con el mismo diseño (`infra/keycloak/themes` en la base).
 */
@Component({
  selector: 'ts-access-panel',
  templateUrl: './access-panel.html',
  styleUrl: './access-panel.scss',
})
export class AccessPanel {
  readonly brand = input.required<string>();
  readonly note = input.required<string>();
  readonly heading = input.required<string>();
  readonly message = input<string>();
}
