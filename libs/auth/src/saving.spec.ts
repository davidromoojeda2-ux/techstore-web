import { Outcome, Saving } from '@techstore/auth';

describe('Saving', () => {
  it('espera, y al terminar da lo guardado', async () => {
    const saving = new Saving();
    let answer: (outcome: Outcome<string>) => void = () => undefined;
    const run = saving.run(() => new Promise<Outcome<string>>((resolve) => (answer = resolve)));
    expect(saving.busy()).toBe(true);
    answer({ ok: true, value: 'listo' });
    expect(await run).toBe('listo');
    expect(saving.busy()).toBe(false);
    expect(saving.rejection()).toBeNull();
  });

  it('guarda por qué no se pudo hasta el siguiente intento', async () => {
    const saving = new Saving();
    const rejection = { fields: {}, failure: { reason: 'unreachable' as const } };
    expect(await saving.run(async () => ({ ok: false, rejection }))).toBeNull();
    expect(saving.rejection()).toBe(rejection);
    saving.clear();
    expect(saving.rejection()).toBeNull();
  });
});
