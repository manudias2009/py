const path = require('path');
const express = require('express');
const cors = require('cors');
const combatRoutes = require('./routes/combatRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Rotas da API
app.use('/api', combatRoutes);

// Servir frontend estático
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, () => {
  console.log(`Painel RPG rodando em http://localhost:${PORT}`);
});
