const express = require('express');
const cors = require('cors');
const path = require('path');
const ctrl = require('./controllers');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Rutas CRUD Productos
app.get('/api/productos', ctrl.obtenerProductos);
app.post('/api/productos', ctrl.crearProducto);
app.delete('/api/productos/:id', ctrl.eliminarProducto);

// Rutas de los 13 Requerimientos
app.post('/api/ventas', ctrl.procesarVenta);
app.post('/api/dividir-cuenta', ctrl.dividirCuenta);
app.get('/api/inventario-estado', ctrl.estadoInventario);
app.get('/api/cola-pedidos', ctrl.colaPedidos);
app.put('/api/ventas/:id/anular', ctrl.anularVenta);
app.post('/api/mesas/asignar', ctrl.asignarMesas);
app.get('/api/ranking-semanal', ctrl.rankingSemanal);
app.get('/api/panel', ctrl.obtenerDatosPanel);

app.listen(3000, () => console.log('Servidor listo en http://localhost:3000'));
