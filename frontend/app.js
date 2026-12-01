let productosGlobal = [];
let carrito = [];

const formatoPesos = (valor) => '$' + Number(valor).toLocaleString('es-CO');

async function iniciar() {
    const resProd = await fetch('/api/productos');
    productosGlobal = await resProd.json();

    document.getElementById('contador-productos').innerText = `${productosGlobal.length} ítems`;

    const lista = document.getElementById('lista-productos');
    const botonesCarrito = document.getElementById('botones-agregar-carrito');
    lista.innerHTML = '';
    botonesCarrito.innerHTML = '';

    productosGlobal.forEach(p => {
        lista.innerHTML += `
            <li>
                <div>
                    <strong>${p.titulo}</strong>
                    <span class="tag tag-${p.categoria}">${p.categoria}</span>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                    <span>${formatoPesos(p.precio)}</span>
                    <button class="btn-eliminar" onclick="eliminarProducto(${p.id})">Eliminar</button>
                </div>
            </li>`;

        botonesCarrito.innerHTML += `
            <button type="button" class="btn-prod-rapido" onclick="agregarAlCarrito(${p.id})">
                + ${p.titulo} (${formatoPesos(p.precio)})
            </button>`;
    });

    const resPanel = await fetch('/api/panel');
    const panel = await resPanel.json();

    const selCliente = document.getElementById('select-cliente');
    selCliente.innerHTML = '<option value="">Cliente Ocasional</option>';
    panel.clientes.forEach(c => {
        selCliente.innerHTML += `<option value="${c.id}">${c.nombre} ${c.es_empleado_vecino ? '🏢 (Empleado)' : ''}</option>`;
    });

    const listaVentas = document.getElementById('lista-ventas');
    listaVentas.innerHTML = '';
    panel.ventas.forEach(v => {
        const colorEstado = v.estado === 'anulada' ? 'color:#c62828;' : 'color:#2e7d32;';
        listaVentas.innerHTML += `
            <li>
                <span>
                    <strong>Factura #${v.id}</strong> — ${formatoPesos(v.total)} 
                    (${v.metodo_pago}) | Estado: <strong style="${colorEstado}">${v.estado.toUpperCase()}</strong>
                </span>
                ${v.estado !== 'anulada' ? `<button class="btn-eliminar" onclick="anularFactura(${v.id})">Anular Factura</button>` : ''}
            </li>`;
    });
}

document.getElementById('form-producto').addEventListener('submit', async (e) => {
    e.preventDefault();
    await fetch('/api/productos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            titulo: document.getElementById('titulo').value,
            categoria: document.getElementById('categoria').value,
            precio: parseFloat(document.getElementById('precio').value)
        })
    });
    e.target.reset();
    iniciar();
});

async function eliminarProducto(id) {
    await fetch(`/api/productos/${id}`, { method: 'DELETE' });
    iniciar();
}

function agregarAlCarrito(id) {
    const prod = productosGlobal.find(p => p.id === id);
    carrito.push(prod);
    document.getElementById('texto-carrito').innerText = `${carrito.length} ítem(s): ` + carrito.map(c => c.titulo).join(', ');
}

function limpiarCarrito() {
    carrito = [];
    document.getElementById('texto-carrito').innerText = 'Ningún producto seleccionado';
}

async function cobrarPedido() {
    if (carrito.length === 0) return alert('Agrega al menos un producto al pedido.');
    
    const res = await fetch('/api/ventas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            cliente_id: document.getElementById('select-cliente').value || null,
            empleado_nombre: 'Cajero 1',
            metodo_pago: document.getElementById('metodo-pago').value,
            efectivo_recibido: parseFloat(document.getElementById('efectivo-recibido').value) || 0,
            fecha_creacion: document.getElementById('fecha-pedido').value || new Date().toISOString(),
            items: carrito
        })
    });
    const data = await res.json();

    const panel = document.getElementById('resultado-venta');
    panel.classList.remove('oculto');

    const { dtoGalleta, dtoMartes, dtoFidelidad, dtoCliente } = data.descuentos;
    const totalDescuentos = dtoGalleta + dtoMartes + dtoFidelidad + dtoCliente;

    let htmlCambio = '';
    if (data.cambio && !data.cambio.alcanza) {
        htmlCambio = `<p style="color:#c62828; margin-top:6px;">⚠️ <strong>Alerta Caja:</strong> ${data.cambio.mensaje}</p>`;
    } else if (data.cambio && data.cambio.entrega && data.cambio.entrega.length > 0) {
        const desglose = data.cambio.entrega.map(b => `${b.cantidad}x ${formatoPesos(b.denominacion)}`).join(', ');
        htmlCambio = `<p style="margin-top:6px;">💵 <strong>Devuelta óptima:</strong> ${desglose}</p>`;
    }

    panel.innerHTML = `
        <p style="font-size:1.05rem;">✅ <strong>Factura #${data.ventaId} Registrada — Total Cobrado: ${formatoPesos(data.totalFinal)}</strong></p>
        <p style="margin-top:4px;">🏷️ <strong>Ahorro aplicado:</strong> ${formatoPesos(totalDescuentos)} 
        (Galleta: ${formatoPesos(dtoGalleta)} | Martes 2x1: ${formatoPesos(dtoMartes)} | Fidelidad: ${formatoPesos(dtoFidelidad)} | Cliente/Hora Feliz: ${formatoPesos(dtoCliente)})</p>
        ${htmlCambio}
    `;

    limpiarCarrito();
    iniciar();
}

async function buscarMesa() {
    const personas = parseInt(document.getElementById('num-personas').value);
    const res = await fetch('/api/mesas/asignar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personas })
    });
    const data = await res.json();
    document.getElementById('res-mesas').innerText = (data.posible ? '✅ ' : '❌ ') + data.asignacion;
}

async function probarDivision() {
    const res = await fetch('/api/dividir-cuenta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            totalPersonas: 3,
            items: [{ precio: 10000, personas: [0, 1, 2] }]
        })
    });
    const data = await res.json();
    document.getElementById('res-division').innerText = '✅ Pagos exactos: ' + data.pagos.map(formatoPesos).join(' + ') + ' = $10.000';
}

async function verInventario() {
    const res = await fetch('/api/inventario-estado');
    const items = await res.json();
    const contenedor = document.getElementById('res-inventario');
    contenedor.innerHTML = items.length === 0 
        ? '<div class="item-mini">Sin recetas configuradas aún.</div>'
        : items.map(i => `<div class="item-mini"><strong>${i.producto}:</strong> alcanza para <strong>${i.pedidosPosibles}</strong> pedidos (limita: ${i.insumoLimitante})</div>`).join('');
}

async function verRanking() {
    const res = await fetch('/api/ranking-semanal');
    const items = await res.json();
    const contenedor = document.getElementById('res-ranking');
    contenedor.innerHTML = items.length === 0
        ? '<div class="item-mini">Aún no hay ventas esta semana.</div>'
        : items.map(i => `<div class="item-mini"><strong>#${i.puesto} ${i.titulo}</strong> — Ingresos: ${formatoPesos(i.ingresos)}</div>`).join('');
}

async function anularFactura(id) {
    const res = await fetch(`/api/ventas/${id}/anular`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ empleado_nombre: 'Cajero 1' })
    });
    const data = await res.json();
    const banner = document.getElementById('alerta-fraude');
    if (data.alertas.length > 0) {
        banner.classList.remove('oculto');
        banner.innerText = '🚨 ' + data.alertas.join(' | ');
    }
    iniciar();
}

iniciar();
