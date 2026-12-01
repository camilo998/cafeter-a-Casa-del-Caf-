const pool = require('./db');
const reglas = require('./reglascafe');

// CRUD Productos
const obtenerProductos = async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM productos');
    res.json(rows);
};

const crearProducto = async (req, res) => {
    const { titulo, categoria, precio } = req.body;
    const [result] = await pool.query('INSERT INTO productos (titulo, categoria, precio) VALUES (?, ?, ?)', [titulo, categoria, precio]);
    res.json({ id: result.insertId });
};

const eliminarProducto = async (req, res) => {
    await pool.query('DELETE FROM productos WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
};

// Procesar Venta completa (Reqs 1, 2, 3, 5, 8, 9, 12)
const procesarVenta = async (req, res) => {
    try {
        const { cliente_id, empleado_nombre, tipo_pedido, metodo_pago, items, efectivo_recibido, fecha_creacion } = req.body;
        const fechaPedido = fecha_creacion || new Date().toISOString();

        // 1. Req 12: Precio según momento del pedido
        const itemsConPrecio = items.map(item => ({
            ...item,
            precioFinal: reglas.calcularPrecioMomento(item.precio, fechaPedido)
        }));

        // 2. Req 3: Combos automáticos
        let totalCalculado = reglas.calcularMejorTotalCombos(itemsConPrecio);

        // 3. Req 1 y Req 9: Promos de carrito
        const dtoGalleta = reglas.calcularPromoGalleta(itemsConPrecio);
        const dtoMartes = reglas.calcularDescuentoMartesBebidas(itemsConPrecio, fechaPedido);
        totalCalculado -= (dtoGalleta + dtoMartes);

        // 4. Req 2 y Req 5: Beneficios de cliente
        let dtoCliente = 0;
        let dtoFidelidad = 0;

        if (cliente_id) {
            const [[cliente]] = await pool.query('SELECT * FROM clientes WHERE id = ?', [cliente_id]);
            const [visitas] = await pool.query(
                'SELECT DISTINCT DATE(fecha_creacion) AS dia FROM ventas WHERE cliente_id = ? AND estado = "pagada" ORDER BY dia DESC',
                [cliente_id]
            );

            // Req 2: 4to café a mitad de precio
            if (reglas.verificarClienteFiel(visitas)) {
                const primerCafe = itemsConPrecio.find(i => i.categoria === 'bebida');
                if (primerCafe) dtoFidelidad = Math.round(primerCafe.precioFinal * 0.5);
            }

            // Req 5: Cumpleaños vs Empleado + Hora Feliz (ej. 16:00 a 18:00)
            if (cliente) {
                const hoy = new Date(fechaPedido);
                const cumple = cliente.fecha_cumpleanos ? new Date(cliente.fecha_cumpleanos) : null;
                const esCumple = cumple && (hoy.getMonth() === cumple.getMonth() && hoy.getDate() === cumple.getDate());
                const esHoraFeliz = hoy.getHours() >= 16 && hoy.getHours() <= 18;

                const pct = reglas.calcularMejorDescuentoCliente(esCumple, cliente.es_empleado_vecino === 1, esHoraFeliz);
                dtoCliente = Math.round(totalCalculado * (pct / 100));
            }
        }

        const totalFinal = Math.max(0, totalCalculado - dtoFidelidad - dtoCliente);

        // 5. Req 8: Cambio óptimo con lo que hay en caja
        let infoCambio = { alcanza: true, entrega: [] };
        if (metodo_pago === 'efectivo' && efectivo_recibido > totalFinal) {
            const [billetes] = await pool.query('SELECT * FROM caja_billetes ORDER BY denominacion DESC');
            infoCambio = reglas.calcularCambioCaja(efectivo_recibido - totalFinal, billetes);

            if (infoCambio.alcanza) {
                for (let b of infoCambio.entrega) {
                    await pool.query('UPDATE caja_billetes SET cantidad_disponible = cantidad_disponible - ? WHERE denominacion = ?', [b.cantidad, b.denominacion]);
                }
            }
        }

        // 6. Guardar venta y detalles en MySQL
        const [ventaRes] = await pool.query(
            'INSERT INTO ventas (cliente_id, empleado_nombre, tipo_pedido, metodo_pago, estado, total, fecha_creacion) VALUES (?, ?, ?, ?, "pagada", ?, ?)',
            [cliente_id || null, empleado_nombre || 'Cajero 1', tipo_pedido || 'mesa', metodo_pago || 'efectivo', totalFinal, new Date(fechaPedido)]
        );

        for (let item of itemsConPrecio) {
            await pool.query(
                'INSERT INTO detalle_ventas (venta_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, 1, ?)',
                [ventaRes.insertId, item.id, item.precioFinal]
            );
        }

        res.json({
            ventaId: ventaRes.insertId,
            totalFinal,
            descuentos: { dtoGalleta, dtoMartes, dtoFidelidad, dtoCliente },
            cambio: infoCambio
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// REQ 4: Dividir cuenta
const dividirCuenta = (req, res) => {
    const { items, totalPersonas } = req.body;
    const pagos = reglas.dividirCuentaExacta(items, totalPersonas);
    res.json({ pagos });
};

// REQ 6: Estado de inventario / recetas
const estadoInventario = async (req, res) => {
    const [recetas] = await pool.query(`
        SELECT p.titulo, i.nombre AS insumo, i.stock_actual, r.cantidad_necesaria
        FROM recetas r
        JOIN productos p ON r.producto_id = p.id
        JOIN insumos i ON r.insumo_id = i.id
    `);
    res.json(reglas.analizarStockProductos(recetas));
};

// REQ 7: Cola de pedidos prioritaria
const colaPedidos = async (req, res) => {
    const [pendientes] = await pool.query('SELECT * FROM ventas WHERE estado = "pendiente"');
    res.json(reglas.priorizarPedidos(pendientes));
};

// REQ 10: Anular factura y detectar sospechas
const anularVenta = async (req, res) => {
    const { id } = req.params;
    const { empleado_nombre } = req.body;

    const [[venta]] = await pool.query('SELECT * FROM ventas WHERE id = ?', [id]);
    if (!venta) return res.status(404).json({ error: 'Venta no encontrada' });

    const alertas = [];
    if (venta.estado === 'pagada' && venta.metodo_pago === 'efectivo') {
        alertas.push('ALERTA: Anulación de factura ya pagada en efectivo.');
    }

    await pool.query('UPDATE ventas SET estado = "anulada", fecha_anulacion = NOW() WHERE id = ?', [id]);

    const [[conteo]] = await pool.query(
        'SELECT COUNT(*) AS total FROM ventas WHERE empleado_nombre = ? AND estado = "anulada" AND fecha_anulacion >= DATE_SUB(NOW(), INTERVAL 1 HOUR)',
        [empleado_nombre]
    );

    if (conteo.total > 3) {
        alertas.push(`ALERTA: ${empleado_nombre} ha anulado ${conteo.total} facturas en la última hora.`);
    }

    res.json({ mensaje: 'Factura anulada', alertas });
};

// REQ 11: Asignar mesas
const asignarMesas = async (req, res) => {
    const { personas } = req.body;
    const [mesas] = await pool.query('SELECT * FROM mesas');
    res.json(reglas.buscarMesasParaGrupo(mesas, personas));
};

// REQ 13: Ranking semanal con empates
const rankingSemanal = async (req, res) => {
    const [rows] = await pool.query(`
        SELECT * FROM (
            SELECT p.titulo, SUM(dv.cantidad * dv.precio_unitario) AS ingresos,
                   DENSE_RANK() OVER (ORDER BY SUM(dv.cantidad * dv.precio_unitario) DESC) AS puesto
            FROM detalle_ventas dv
            JOIN ventas v ON dv.venta_id = v.id
            JOIN productos p ON dv.producto_id = p.id
            WHERE v.estado = 'pagada' AND v.fecha_creacion >= DATE_SUB(NOW(), INTERVAL 7 DAY)
            GROUP BY p.id, p.titulo
        ) r WHERE puesto <= 3
    `);
    res.json(rows);
};

// Datos extra para el frontend (clientes y ventas recientes)
const obtenerDatosPanel = async (req, res) => {
    const [clientes] = await pool.query('SELECT * FROM clientes');
    const [ventas] = await pool.query('SELECT * FROM ventas ORDER BY id DESC LIMIT 10');
    const [mesas] = await pool.query('SELECT * FROM mesas');
    res.json({ clientes, ventas, mesas });
};

module.exports = {
    obtenerProductos, crearProducto, eliminarProducto,
    procesarVenta, dividirCuenta, estadoInventario, colaPedidos,
    anularVenta, asignarMesas, rankingSemanal, obtenerDatosPanel
};
