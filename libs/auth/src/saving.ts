import { signal } from '@angular/core';
import { Outcome, Rejection } from './outcome';

/** Un guardado en curso: si espera al servidor y, si no se pudo, por qué. */
export class Saving {
  private readonly waiting = signal(false);
  private readonly refused = signal<Rejection | null>(null);

  readonly busy = this.waiting.asReadonly();
  readonly rejection = this.refused.asReadonly();

  /** @returns lo guardado, o nada si el servidor lo rechazó: el motivo queda en `rejection` */
  async run<T>(save: () => Promise<Outcome<T>>): Promise<T | null> {
    this.waiting.set(true);
    this.refused.set(null);
    try {
      const outcome = await save();
      if (outcome.ok) {
        return outcome.value;
      }
      this.refused.set(outcome.rejection);
      return null;
    } finally {
      this.waiting.set(false);
    }
  }

  clear(): void {
    this.refused.set(null);
  }
}
