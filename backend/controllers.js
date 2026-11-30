const pool = require('./db');

// 1. Obtener todos los productos (GET)
const obtenerProductos = async (req, res) => {
    try {
        const [filas] = await pool.query('SELECT * FROM productos');
        res.json(filas);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 2. Guardar un producto nuevo (POST)
const crearProducto = async (req, res) => {
    try {
        const { titulo, categoria, precio } = req.body;
        const [resultado] = await pool.query(
            'INSERT INTO productos (titulo, categoria, precio) VALUES (?, ?, ?)',
            [titulo, categoria, precio]
        );
        res.json({ id: resultado.insertId, mensaje: 'Producto guardado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// 3. Eliminar un producto (DELETE) - Útil para completar el CRUD
const eliminarProducto = async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM productos WHERE id = ?', [id]);
        res.json({ mensaje: 'Producto eliminado' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = { obtenerProductos, crearProducto, eliminarProducto };
