// Copia el contrato de la base (carpeta de arriba, ADR-019) con finales de línea LF.
import { readFileSync, writeFileSync } from 'node:fs';

const origen = new URL('../../contracts/openapi/admin-api.yaml', import.meta.url);
const destino = new URL('../contrato/admin-api.yaml', import.meta.url);

writeFileSync(destino, readFileSync(origen, 'utf8').replaceAll('\r\n', '\n'));
