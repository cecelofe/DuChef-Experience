# Exportação, importação e dry-run

## Central no app

Admin → **Dados & Migração** (`app/admin?module=data_migration`):

- Inventário das coleções locais e contagens.
- Validação (57 checagens) antes de exportar.
- Exportar **JSON** consolidado, **CSV** por coleção e **SQL** demonstrativo.
- **Dry-run**: valida o bundle e mostra contagens/erros sem gravar.
- Histórico local de exportações (arquivo, data, checksum, registros).
- Guia de instalação e matriz de APIs futuras.
- Banner permanente: “Nenhum banco externo está conectado”.

## Formato JSON

`buildDemoExport` gera:

```json
{
  "metadata": {
    "schemaVersion": "4.0.0-demo",
    "exportedAt": "...",
    "mode": "offline-demo",
    "noExternalConnection": true
  },
  "idMap": { "chef:chef-1": "uuid..." },
  "counts": { "chefs": 150 },
  "collections": { "chefs": [], "bookings": [] }
}
```

- ~40 coleções, incluindo perfil, chefs, pratos, reservas, propostas, sacola, empresas, eventos, equipes, campanhas, vales, fidelidade, estoque, receitas, entregadores, tickets, settings e auditoria.
- IDs convertidos para **UUID determinístico** via `stableUuid(namespace, id)`.
- Referências também são convertidas (chef, menu, booking, empresa, equipe).
- `validateExportBundle` detecta IDs duplicados, referências quebradas, valores não inteiros e colisão de UUID.

## CSV

- Um arquivo por coleção.
- Cabeçalho com união estável de colunas.
- Valores JSON aninhados serializados em célula.
- Download no Web via Blob; no nativo via Share. **Nada é enviado a servidor.**

## SQL

- `bundleToSql` gera `BEGIN; INSERT … SELECT * FROM jsonb_populate_recordset(NULL::public.tabela, '<json>'::jsonb) ON CONFLICT (id) DO NOTHING; COMMIT;`.
- Depende de `FULL_SCHEMA.sql`, `REFERENCE_DATA.sql` e triggers/funções instalados.
- Tabelas com referências não mapeáveis são excluídas ou usam campos legados explícitos.
- Reviews sem `booking_id` elegível não são exportadas para SQL.
- O SQL gerado é **demonstrativo**; revise antes de executar em ambiente descartável.

## Checksum e arquivos

- `bundleChecksum` (SHA-256 do JSON canônico).
- `bundleFilename` com data/hora e modo demo.
- `saveTextFile` só grava localmente (download/Share).
- Histórico fica no AsyncStorage; não há upload.

## Importação

A importação automática **não** é executada pelo app. O fluxo é deliberadamente manual:

1. Exportar JSON/CSV/SQL.
2. Validar o bundle.
3. Subir o schema e as referências em PostgreSQL/Supabase descartável.
4. Executar o SQL em transação.
5. Rodar os testes SQL.
6. Comparar contagens/checksum.
7. Só então planejar dados reais.

Nenhum banco remoto é conectado, nenhuma migração é aplicada e nenhum segredo é incluído.
