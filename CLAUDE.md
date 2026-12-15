# web/, reglas para agentes

Workspace Angular del ERP (`docs/02` §9). Lo hace el agente `angular-implementer` con las skills `/pantalla-crud`, `frontend-design` y `webapp-testing`. Las reglas de la raíz (`CLAUDE.md`) también aplican.

Este es el repositorio `techstore-web`, clonado dentro de la carpeta de la base `techstore` (ADR-019). Las rutas `docs/`, `contracts/`, `prototipos-v2/` y `tests/` son de la base.

## Estructura
```text
web/
├── contrato/             copia de contracts/openapi/admin-api.yaml de la base; nunca se edita a mano
├── projects/
│   ├── erp-admin/        ERP y back-office (fase 1)
│   └── storefront/       tienda en línea con SSR (fase 3, todavía no se crea)
└── libs/
    ├── ui/               componentes compartidos `ts-*` con Tailwind CSS, Angular CDK y los tokens v2 (ADR-020)
    ├── api-client/       cliente generado desde contrato/admin-api.yaml
    └── auth/             sesión del BFF y errores de la API; guardas y *hasPermission llegan con los perfiles (Sprint 3)
```

## Reglas
- Límites por función (`docs/02` §9): `data/`, `ui/` y `pages/`. Solo `data/` usa `libs/api-client`; `ui/` no inyecta servicios ni importa `data/`; una función no importa otra. Lo verifica angular-eslint con `no-restricted-imports`.
- Angular 22 (ADR-002) con componentes standalone, signals y control de flujo nativo. Contenedor (ruta, datos, permisos) + presentación sin lógica de negocio (`input`/`output`, `OnPush`).
- Las pantallas usan `libs/ui`, nunca CDK directo; Angular Material no se usa (ADR-020). Los estilos nuevos usan utilidades de Tailwind; su tema solo expone los tokens v2 (`docs/04-direccion-visual-v2.md`), sin valores arbitrarios como `p-[13px]`. Lo repetido pasa a `ui`.
- Llamadas a la API solo con `libs/api-client`; si falta una operación, se pide a `contract-designer`.
- Sin tokens en el navegador: la sesión es del BFF. `provideSession()` atiende en un solo lugar la falta de sesión o de acceso; ninguna pantalla la trata aparte ni consulta en segundo plano. `*hasPermission` y las guardas ocultan lo no permitido, pero el servidor decide.
- Textos en español de Perú desde archivos de traducción; montos en PEN y fechas con `Intl` (`es-PE`).
- Accesibilidad: foco visible, etiquetas, contraste AA y teclado.
- Cada pantalla sigue su prototipo de `prototipos-v2/` y su nodo de Figma (`docs/README.md`).

## Paquetes
Solo pnpm, con la versión de `packageManager` (ADR-021). Las versiones van exactas y `pnpm-lock.yaml` se guarda en git. Una dependencia nueva no ejecuta scripts al instalarse salvo que `pnpm-workspace.yaml` lo permita.

## Calidad (`docs/02` §11.1, RNF-24)
angular-eslint, Prettier y Stylelint con regla de solo tokens; Storybook con pruebas de accesibilidad para `ui`.

## Antes de terminar
`pnpm lint` y `pnpm test` en verde, y la prueba de navegador de `tests/e2e/` si cambió una pantalla.
