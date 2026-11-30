const express = require('express');
const cors = require('cors');
const { obtenerProductos, crearProducto, eliminarProducto } = require('./controllers');

const app = express();
app.use(cors());
app.use(express.json());
const path = require('path'); // Agrégalo arriba con los demás require


app.use(express.static(path.join(__dirname, '../frontend')));


// Rutas del CRUD
app.get('/api/productos', obtenerProductos);
app.post('/api/productos', crearProducto);
app.delete('/api/productos/:id', eliminarProducto);

app.listen(3000, () => {
    console.log('Servidor corriendo en http://localhost:3000');
});
