#!/bin/bash
# Importa o JSON para a base de dados pubs2, coleção pubs

mongoimport --host localhost --db autoRepair --collection repairs --type json --file /docker-entrypoint-initdb.d/reparacoes.json --jsonArray
#mongoimport --host localhost --db autoRepair --collection viatures --type json --file /docker-entrypoint-initdb.d/viaturas.json --jsonArray
#mongoimport --host localhost --db autoRepair --collection interventions --type json --file /docker-entrypoint-initdb.d/intervencoes.json --jsonArray
