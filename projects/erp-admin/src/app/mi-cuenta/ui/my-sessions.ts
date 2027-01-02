import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  output,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Rejection } from '@techstore/auth';
import texts from '@techstore/i18n';
import { ActionButton, Banner, Button, fill, Loading, momentOf } from '@techstore/ui';
import { MySession, SessionsState } from '../models';
import { problemOf } from './rules';

/**
 * Dónde tiene abierta su cuenta, en la web y en la app; cierra cualquiera menos la que usa
 * (CU-08-E50 y E51). Lo que se le pone dentro, como la pregunta del equipo nuevo, va antes de la lista.
 */
@Component({
  selector: 'erp-my-sessions',
  imports: [ActionButton, Banner, Button, Loading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-sessions.html',
  styleUrl: './my-sessions.scss',
})
export class MySessions {
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly closers = viewChildren('closer', { read: ElementRef<HTMLButtonElement> });

  readonly state = input.required<SessionsState>();
  /** La que se está cerrando. */
  readonly closing = input<string | null>(null);
  /** Otra acción de la pantalla espera al servidor. */
  readonly waiting = input(false);
  readonly rejection = input<Rejection | null>(null);
  readonly closed = output<MySession>();
  readonly retried = output();

  protected readonly texts = texts.account.sessions;
  protected readonly retry = texts.failures.retry;
  protected readonly problemOf = problemOf;
  protected readonly problem = computed(() => problemOf(this.rejection()));

  /** El teclado pasa al botón que ocupó ese lugar; si no queda ninguno, al título. */
  focus(index?: number): void {
    const closers = this.closers();
    const next = index === undefined ? undefined : (closers[index] ?? closers.at(-1));
    ((next ?? this.title()).nativeElement as HTMLElement).focus();
  }

  protected labelOf({ client }: MySession): string {
    return fill(this.texts.closeOne, { client });
  }

  protected lastUse({ current, lastUsedAt }: MySession): string {
    return current ? this.texts.current : momentOf(lastUsedAt, this.texts.when);
  }
}
