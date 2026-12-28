import { FormControl } from '@angular/forms';
import { dayOf, fill, listOf, notBlank, timeOf } from '@techstore/ui';

describe('textos', () => {
  it('pone cada valor en su lugar', () => {
    expect(fill('Página {page} de {pages}', { page: 1, pages: 2 })).toBe('Página 1 de 2');
  });

  it('une los nombres como se dicen', () => {
    expect(listOf(['Hugo Salas', 'Patricia León'])).toBe('Hugo Salas y Patricia León');
  });

  it('la fecha y la hora van en Lima', () => {
    expect(dayOf('2027-02-04T03:05:00Z')).toBe('03/02');
    expect(timeOf('2027-02-04T13:05:00Z')).toBe('08:05');
  });

  it('solo espacios no es un dato', () => {
    expect(notBlank()(new FormControl('   '))).toEqual({ required: true });
    expect(notBlank()(new FormControl('Cajero'))).toBeNull();
  });
});
