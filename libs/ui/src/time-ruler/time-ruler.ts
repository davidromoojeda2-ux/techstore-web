import { Component, computed, input } from '@angular/core';

/**
 * Regla de tiempo: cuánto pasó de un plazo, con una marca por unidad. Es un apoyo: quien la usa
 * dice lo mismo en texto.
 */
@Component({
  selector: 'ts-time-ruler',
  templateUrl: './time-ruler.html',
  styleUrl: './time-ruler.scss',
  host: { '[class.over]': 'elapsed() >= total()' },
})
export class TimeRuler {
  readonly total = input.required<number>();
  readonly elapsed = input.required<number>();
  /** Cada cuántas unidades va una marca larga. */
  readonly step = input(5);
  readonly startLabel = input.required<string>();
  readonly endLabel = input.required<string>();

  protected readonly filled = computed(() => Math.min((this.elapsed() / this.total()) * 100, 100));
  protected readonly ticks = computed(() =>
    Array.from({ length: this.total() + 1 }, (_, unit) => ({
      at: `${(unit / this.total()) * 100}%`,
      long: unit % this.step() === 0,
    })),
  );
}
