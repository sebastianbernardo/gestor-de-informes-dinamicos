// Archivo: backend/server.js

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 5000; // El backend correrá en el puerto 5000

// Middlewares: son funciones que se ejecutan en cada petición
app.use(cors());          // Permite que tu React (que corre en otro puerto) se comunique con este servidor
app.use(express.json());  // Permite al servidor entender los datos en formato JSON que enviará React

// --- Nuestra "base de datos" de prueba ---
// Es solo un array. Si reinicias el servidor, los cambios se pierden.
// ¡Pero es perfecto para empezar!
let informes = [
    { id: 1, name: "Informe de Ventas", script: "SELECT * FROM ventas", fields: [] },
    { id: 2, name: "Usuarios Activos", script: "SELECT * FROM usuarios WHERE activo = true", fields: [] }
];
let nextId = 3;

// --- API ENDPOINTS (Las rutas que tu frontend llamará) ---

// GET /api/informes -> Devuelve la lista completa de informes
app.get('/api/informes', (req, res) => {
  res.json(informes);
});

// POST /api/informes -> Crea un nuevo informe
app.post('/api/informes', (req, res) => {
  const nuevoInforme = {
    id: nextId++,
    name: req.body.name,
    script: req.body.script,
    fields: req.body.fields
  };
  informes.push(nuevoInforme);
  // Respondemos con el informe recién creado
  res.status(201).json(nuevoInforme);
});

// DELETE /api/informes/:id -> Elimina un informe
app.delete('/api/informes/:id', (req, res) => {
    const id = parseInt(req.params.id);
    informes = informes.filter(informe => informe.id !== id);
    // Respondemos que todo salió bien, sin enviar contenido
    res.status(204).send();
});

// PUT /api/informes/:id -> Actualiza un informe
app.put('/api/informes/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const index = informes.findIndex(informe => informe.id === id);

    if (index !== -1) {
        informes[index] = { ...informes[index], ...req.body };
        res.json(informes[index]);
    } else {
        res.status(404).send('Informe no encontrado');
    }
});

// --- Iniciar el servidor ---
app.listen(PORT, () => {
  console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
});