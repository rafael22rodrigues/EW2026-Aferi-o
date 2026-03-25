import json

def open_json(filename):
    with open(filename, encoding="utf-8") as f:
        data = json.load(f)
    return data


dataset = open_json("dataset_reparacoes.json")

i = 1
j = 1
k = 1
veiculos = []
intervencoes = []
veiculos_adicionados = {}   # matrícula -> _id, para rastrear viaturas já vistas
intervencoes_adicionadas = {}  # nome/id da intervenção -> _id

for s in dataset["reparacoes"]:
    #s["_id"] = f"reparacaonr{i}"
    i += 1

    # Usar uma chave única da viatura (ex: matrícula) para evitar duplicados
    chave_viatura = s["viatura"].get("matricula") or s["viatura"].get("_id") or str(s["viatura"])
    if chave_viatura not in veiculos_adicionados:
        veiculo = dict(s["viatura"])  # cópia para não modificar o original
        veiculo["_id"] = s["viatura"]["matricula"]
        veiculos_adicionados[chave_viatura] = veiculo["_id"]
        veiculos.append(veiculo)
        j += 1



    for g in s["intervencoes"]:
        # Usar uma chave única da intervenção (ex: nome ou descrição)
        chave_intervencao = g.get("codigo") or g.get("nome") or str(g)
        if chave_intervencao not in intervencoes_adicionadas:
            intervencao = dict(g)  # cópia
            intervencao["_id"] = g["codigo"]
            intervencoes_adicionadas[chave_intervencao] = intervencao["_id"]
            intervencoes.append(intervencao)
            k += 1

dataset["viaturas"] = veiculos
dataset["intervencoes"] = intervencoes

with open('ex1/reparacoes.json', 'w', encoding='utf-8') as arquivo:
    json.dump(dataset["reparacoes"], arquivo, ensure_ascii=False, indent=2)

with open('ex1/viaturas.json', 'w', encoding='utf-8') as arquivo:
    json.dump(dataset["viaturas"], arquivo, ensure_ascii=False, indent=2)

with open('ex1/intervencoes.json', 'w', encoding='utf-8') as arquivo:
    json.dump(dataset["intervencoes"], arquivo, ensure_ascii=False, indent=2)

print("Ficheiros JSON criados com sucesso!")