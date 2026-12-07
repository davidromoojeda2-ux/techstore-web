# techstore-web

ERP web en Angular. Forma parte de TechStore, que tiene tres repositorios: `techstore` (base, con documentos, contratos y backend), `techstore-web` y `techstore-app`.

## Cómo se trabaja
- Se clona dentro de la carpeta de la base, con el nombre `web/`. Claude se abre en la carpeta de la base.
- Las especificaciones, los contratos y los prototipos están en la base.
- `contrato/` guarda una copia sin editar de `admin-api.yaml`. De ahí se genera el cliente de la API.
- Una historia se integra primero en la base y después aquí, con la misma rama `feat/<historia>`.

Las reglas están en [CLAUDE.md](CLAUDE.md). El esqueleto de compilación se crea en el Sprint 2.
