# pocketbase-dw-parcial

Servidor MCP local para la instancia PocketBase del proyecto.

## Uso directo

```powershell
node tools/pocketbase-mcp/server.mjs
```

Tambien se puede ejecutar desde npm:

```powershell
npm run mcp:pocketbase
```

El servidor lee `.env.local` desde la raiz del proyecto.

Variables esperadas:

- `NEXT_PUBLIC_POCKETBASE_URL`
- `POCKETBASE_URL`
- `POCKETBASE_ADMIN_EMAIL`
- `POCKETBASE_ADMIN_PASSWORD`

Las credenciales admin se usan solo dentro del proceso MCP.

## Herramientas

- `health`
- `whoami`
- `list_collections`
- `get_collection`
- `list_records`
- `get_record`
- `create_record`
- `update_record`
- `delete_record`
- `create_collection`
- `update_collection`
- `delete_collection`
- `validate_exam_schema`

Las operaciones destructivas deben quedar con aprobacion explicita en Codex.

## Crear colecciones del proyecto

```powershell
npm run pb:create-schema
```

El script es idempotente: crea las colecciones faltantes y agrega campos esperados sin borrar datos existentes.
