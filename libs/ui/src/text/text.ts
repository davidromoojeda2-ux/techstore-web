import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Lo obligatorio no se cumple con espacios: `Validators.required` sí los acepta. */
export function notBlank(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    typeof control.value === 'string' && control.value.length > 0 && !control.value.trim()
      ? { required: true }
      : null;
}

/** Pone cada valor en su `{nombre}`. */
export function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));
}

/** «Centro, Miraflores y San Isidro». */
export function listOf(names: readonly string[]): string {
  return new Intl.ListFormat('es-PE', { type: 'conjunction' }).format(names);
}

/** «5 000»: los miles van separados por un espacio, como en los prototipos. */
export function thousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+$)/g, ' ');
}

const DATE = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'America/Lima',
});

/** «04/02», en hora de Lima. */
export function dayOf(instant: string): string {
  const parts = partsOf(instant);
  return `${parts['day']}/${parts['month']}`;
}

/** «08:05», en hora de Lima. */
export function timeOf(instant: string): string {
  const parts = partsOf(instant);
  return `${parts['hour']}:${parts['minute']}`;
}

function partsOf(instant: string): Record<string, string> {
  // Con dos cifras también donde el navegador no las da para es-PE
  return Object.fromEntries(
    DATE.formatToParts(new Date(instant)).map((part) => [part.type, part.value.padStart(2, '0')]),
  );
}
