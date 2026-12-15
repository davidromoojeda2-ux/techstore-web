# techstore-web

ERP web en Angular. Forma parte de TechStore, que tiene tres repositorios: `techstore` (base, con documentos, contratos y backend), `techstore-web` y `techstore-app`.

## Cómo se trabaja

- Se clona dentro de la carpeta de la base, con el nombre `web/`. Claude se abre en la carpeta de la base.
- Las especificaciones, los contratos y los prototipos están en la base.
- `contrato/` guarda una copia sin editar de `admin-api.yaml`. De ahí se genera el cliente de la API.
- Una historia se integra primero en la base y después aquí, con la misma rama `feat/<historia>`.

## Comandos

Con Node 24 y pnpm 12, en esta carpeta (ADR-021). No uses `npm install`: crearía otro archivo de versiones.

```powershell
pnpm install --frozen-lockfile
pnpm start                # http://localhost:4200; para ingresar, con el backend en el puerto 8080
pnpm lint                  # formato, límites, textos, tokens, complejidad y duplicación
pnpm test                 # aplicación y ejemplos que cada regla debe rechazar
pnpm build
pnpm format                # corrige el formato
pnpm storybook             # catálogo de libs/ui en http://localhost:6006
pnpm test:storybook        # accesibilidad de cada historia; usa Python con Playwright
```

Cuando cambia el contrato, con Java en el PATH:

```powershell
pnpm copiar:contrato       # trae admin-api.yaml de la base
pnpm generate:api          # vuelve a generar libs/api-client
```

El cliente generado se guarda en git y no se edita a mano. Los textos van en `projects/erp-admin/src/i18n/es-PE.json`, importado como `@techstore/i18n`.

Las reglas están en [CLAUDE.md](CLAUDE.md).
