import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';

/** Las tres palabras que también muestra el equipo: por teléfono se comprueba que es ese (FR-005). */
@Component({
  selector: 'erp-device-words',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #news tabindex="-1">
      <p>{{ texts.compare }}</p>
      <p class="words">{{ words().join(' ') }}</p>
    </div>
    @if (!canDecide()) {
      <p>{{ texts.waiting }}</p>
    }
  `,
  styleUrl: './device-words.scss',
})
export class DeviceWords {
  private readonly news = viewChild.required<ElementRef<HTMLElement>>('news');

  readonly words = input.required<readonly string[]>();
  /** Si no puede aprobarlo ni rechazarlo, dice que falta otra persona. */
  readonly canDecide = input(false, { transform: booleanAttribute });

  protected readonly texts = texts.devices.words;

  /** Para que el lector de pantalla las lea si aparecen solas. */
  focus(): void {
    this.news().nativeElement.focus();
  }
}
