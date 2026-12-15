import { DestroyRef, inject, Injectable } from '@angular/core';

/** Aviso entre las pestañas del ERP en el mismo navegador. No lleva datos. */
@Injectable({ providedIn: 'root' })
export class OtherTabs {
  private readonly channel = new BroadcastChannel('techstore-session');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.channel.close());
  }

  tellClosed(): void {
    this.channel.postMessage('closed');
  }

  onClosed(action: () => void): void {
    this.channel.addEventListener('message', action);
  }
}
