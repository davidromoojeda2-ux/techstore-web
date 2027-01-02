import { FormControl } from '@angular/forms';
import { dayOf, fill, listOf, momentOf, notBlank, thousands, timeOf } from '@techstore/ui';

describe('textos', () => {
  it('pone cada valor en su lugar', () => {
    expect(fill('Página {page} de {pages}', { page: 1, pages: 2 })).toBe('Página 1 de 2');
  });

  it('une los nombres como se dicen', () => {
    expect(listOf(['Hugo Salas', 'Patricia León'])).toBe('Hugo Salas y Patricia León');
  });

  it('los miles van separados por un espacio', () => {
    expect(thousands(500)).toBe('500');
    expect(thousands(1500000)).toBe('1 500 000');
  });

  it('la fecha y la hora van en Lima', () => {
    expect(dayOf('2027-02-04T03:05:00Z')).toBe('03/02');
    expect(timeOf('2027-02-04T13:05:00Z')).toBe('08:05');
  });

  it('hoy y ayer se dicen por su nombre, según el día en Lima', () => {
    const phrases = {
      today: 'hoy {date}, {time}',
      yesterday: 'ayer {date}, {time}',
      other: 'el {date}, {time}',
    };
    // En Lima son las 23:30 del 22 de febrero; en UTC ya es 23
    const now = new Date('2027-02-23T04:30:00Z');
    expect(momentOf('2027-02-22T15:12:00Z', phrases, now)).toBe('hoy 22/02, 10:12');
    expect(momentOf('2027-02-22T04:59:00Z', phrases, now)).toBe('ayer 21/02, 23:59');
    expect(momentOf('2027-02-21T04:59:00Z', phrases, now)).toBe('el 20/02, 23:59');
    // El mismo día de otro año no es hoy
    expect(momentOf('2026-02-22T15:12:00Z', phrases, now)).toBe('el 22/02, 10:12');
  });

  it('solo espacios no es un dato', () => {
    expect(notBlank()(new FormControl('   '))).toEqual({ required: true });
    expect(notBlank()(new FormControl('Cajero'))).toBeNull();
  });
});
