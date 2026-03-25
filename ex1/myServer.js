const express = require('express');
const mongoose = require('mongoose');
const app = express();

app.use(express.json());

// O meu logger
app.use(function(req, res, next){
    var d = new Date().toISOString().substring(0, 16)
    console.log(req.method + " " + req.url + " " + d)
    next()
})



// 1. Conexão ao MongoDB
const nomeBD = "autoRepairs"
const mongoHost = process.env.MONGO_URL || `mongodb://127.0.0.1:27017/${nomeBD}`
mongoose.connect(mongoHost)
    .then(() => console.log(`MongoDB: liguei-me à base de dados ${nomeBD}.`))
    .catch(err => console.error('Erro:', err));

// 2. Esquema flexível (strict: false permite campos variados do dataset jcrpubs.json)
//      - Mas assume alguns pressupostos... como o tipo do _id
//      - versionKey: false, faz com que o atributo _v não seja adicionado ao documento
// ===== Schemas =====

const repairsSchema = new mongoose.Schema({}, { strict: false, collection: 'repairs', versionKey: false })



// ===== Models =====

const Reparacao = mongoose.model('Reparacao', repairsSchema)



// As rotas /repairs?ano=YYYY , /repairs?marca=VRUM

app.get('/repairs', async (req, res) => {
    try {
        const { ano, marca } = req.query;

        const filtro = {};

        if (ano) {
            const year = parseInt(ano);
            if (isNaN(year)) {
                return res.status(400).json({ error: "Ano inválido" });
            }
            filtro.data = {
                $gte: `${year}-01-01`,
                $lte: `${year}-12-31`
            };
        }

        if (marca) {
            filtro["viatura.marca"] = marca;
        }

        const reparacoes = await Reparacao.find(filtro);

        if (!reparacoes.length) {
            return res.status(404).json({ error: "Nenhuma reparação encontrada" });
        }

        res.json(reparacoes);
    } catch (err) {
        res.status(500).json({ error: "Erro de sistema" });
    }
});

app.get('/repairs', async (req, res) => {
    try {
        let queryObj = { ...req.query };

        // 1. Extração de parâmetros especiais
        const searchTerm = queryObj.q;
        const fields = queryObj._select; // Ex: "title,authors,year"
        const sortField = queryObj._sort;
        const order = queryObj._order === 'desc' ? -1 : 1;

        // Limpeza do objeto de query para não filtrar por parâmetros de controlo
        delete queryObj.q;
        delete queryObj._select;
        delete queryObj._sort;
        delete queryObj._order;

        let mongoQuery = {};
        let projection = {};
        let mongoSort = {};

        // 2. Configuração da Pesquisa de Texto
        if (searchTerm) {
            mongoQuery = { $text: { $search: searchTerm } };
            // Score de relevância
            projection.score = { $meta: "textScore" };
            mongoSort = { score: { $meta: "textScore" } };
        } else {
            mongoQuery = queryObj;
        }

        // 3. Configuração da Projeção (_select)
        if (fields) {
            // Converte "title,year" em { title: 1, year: 1 }
            fields.split(',').forEach(f => {
                projection[f.trim()] = 1;
            });
            // Garantir que o _id vem sempre
            if (!projection['_id']) {
                projection['_id'] = 1;
            }
        }

        // 4. Execução da Query
        let execQuery = Reparacao.find(mongoQuery, projection);

        // Prioridade de ordenação: _sort manual ou textScore se houver pesquisa
        if (sortField) {
            execQuery = execQuery.sort({ [sortField]: order });
        } else if (searchTerm) {
            execQuery = execQuery.sort(mongoSort);
        }

        const reparacoes = await execQuery.exec();
        res.json(reparacoes);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /repairs/matriculas
app.get('/repairs/matriculas', async (req, res) => {
    try {
        const reparacoes = await Reparacao.find({}, { "viatura.matricula": 1, _id: 0 });

        const matriculas = [...new Set(
            reparacoes.map(r => r.viatura?.matricula).filter(Boolean)
        )];

        if (!matriculas.length) {
            return res.status(404).json({ error: "Nenhuma matrícula encontrada" });
        }

        res.json(matriculas);
    } catch (err) {
        res.status(500).json({ error: "Erro de sistema" });
    }
});
app.get('/repairs/interv', async (req, res) => {
    try {
        const reparacoes = await Reparacao.find({}, { "intervencoes": 1, _id: 0 });

        const mapaIntervencoes = new Map();

        reparacoes.forEach(r => {
            r.intervencoes?.forEach(interv => {
                if (interv.codigo && !mapaIntervencoes.has(interv.codigo)) {
                    mapaIntervencoes.set(interv.codigo, {
                        codigo: interv.codigo,
                        nome: interv.nome,
                        descricao: interv.descricao
                    });
                }
            });
        });

        const intervencoes = [...mapaIntervencoes.values()]
            .sort((a, b) => a.codigo.localeCompare(b.codigo));

        if (!intervencoes.length) {
            return res.status(404).json({ error: "Nenhuma intervenção encontrada" });
        }

        res.json(intervencoes);
    } catch (err) {
        res.status(500).json({ error: "Erro de sistema" });
    }
});

// GET /
app.get('/repairs/:id', async (req, res) => {
    try {
        const reparacao = await Reparacao.findById(decodeURIComponent(req.params.id));
        if (!reparacao) return res.status(404).json({ error: "Não encontrado" });

        res.json(reparacao);
    } catch (err) {
        res.status(400).json({ error: "ID inválido ou erro de sistema" });
    }
});

app.post('/repairs', async (req, res) => {
    try {
        const novaReparacao = new Reparacao(req.body);
        const reparacaoGuardada = await novaReparacao.save();

        res.status(201).json(reparacaoGuardada);
    } catch (err) {
        res.status(400).json({ error: "Dados inválidos ou erro de sistema" });
    }
});

app.delete('/repairs/:id', async (req, res) => {
    try {
        const reparacao = await Reparacao.findByIdAndDelete(decodeURIComponent(req.params.id));

        if (!reparacao) {
            return res.status(404).json({ error: "Reparação não encontrada" });
        }

        res.status(200).json({ message: "Reparação eliminada com sucesso" });
    } catch (err) {
        res.status(400).json({ error: "ID inválido ou erro de sistema" });
    }
});


app.listen(16025, () => console.log('API minimalista em http://localhost:16025/repairs'));