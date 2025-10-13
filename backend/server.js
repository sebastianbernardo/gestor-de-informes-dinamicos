// Archivo: backend/server.js (Versión Simplificada)

const express = require('express');
const cors = require('cors');
const { Sequelize, DataTypes } = require('sequelize');
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// --- 1. CONEXIÓN A LA BASE DE DATOS MYSQL ---
const sequelize = new Sequelize('gestor_db', 'root', 'nico1506', {
    host: 'localhost',
    dialect: 'mysql'
});

// --- 2. DEFINICIÓN DEL MODELO DE DATOS ---
// Ahora solo tenemos el modelo para la tabla 'Informes'
const Informe = sequelize.define('Informe', {
    name: { type: DataTypes.STRING, allowNull: false },
    script: { type: DataTypes.TEXT, allowNull: false },
    fields: { type: DataTypes.JSON }
});

// --- 3. ENDPOINTS DE LA API (Solo para Informes) ---

app.get('/api/informes', async (req, res) => {
    try {
        const informes = await Informe.findAll();
        res.json(informes);
    } catch (error) {
        res.status(500).json({ message: "Error al obtener los informes", error });
    }
});

app.post('/api/informes', async (req, res) => {
    try {
        const nuevoInforme = await Informe.create(req.body);
        res.status(201).json(nuevoInforme);
    } catch (error) {
        res.status(500).json({ message: "Error al crear el informe", error });
    }
});

app.put('/api/informes/:id', async (req, res) => {
    try {
        const informe = await Informe.findByPk(req.params.id);
        if (informe) {
            await informe.update(req.body);
            res.json(informe);
        } else {
            res.status(404).json({ message: "Informe no encontrado" });
        }
    } catch (error) {
        res.status(500).json({ message: "Error al actualizar el informe", error });
    }
});

app.delete('/api/informes/:id', async (req, res) => {
    try {
        await Informe.destroy({ where: { id: req.params.id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: "Error al eliminar el informe", error });
    }
});

// --- Iniciar el servidor y sincronizar la base de datos ---
const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ Conexión a MySQL establecida correctamente.');
        
        await sequelize.sync({ alter: true }); 
        console.log('✅ Modelos sincronizados con la base de datos.');

        app.listen(PORT, () => {
            console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('❌ No se pudo conectar a la base de datos:', error);
    }
};

startServer();