import { DestroyRef, inject, Injectable } from '@angular/core';

/** Aviso entre las pestañas del ERP en el mismo navegador. No lleva datos. */
@Injectable({ providedIn: 'root' })
export class OtherTabs {
  private readonly channel = new BroadcastChannel('techstore-session');
  private left = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.channel.close());
  }

  /**
   * Avisa que esta pestaña se queda sin sesión. Desde aquí ya está saliendo y no escucha a las
   * demás: si lo hiciera, dos ventanas a la vista se interrumpirían la salida una a la otra.
   */
  leave(): void {
    if (!this.left) {
      this.left = true;
      this.channel.postMessage('closed');
      this.channel.close();
    }
  }

  onLeft(action: () => void): void {
    this.channel.addEventListener('message', action);
  }
}
