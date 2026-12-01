const FESTIVOS_COLOMBIA = ['01-01', '05-01', '07-20', '08-07', '12-08', '12-25'];

// REQ 12: Precio dinámico según fecha/hora de creación del pedido
function calcularPrecioMomento(precioBase, fechaCreacion) {
    const fecha = new Date(fechaCreacion);
    const mes = fecha.getMonth(); // 11 = Diciembre
    const diaSemana = fecha.getDay(); // 0 = Domingo
    const hora = fecha.getHours();
    const mesDia = `${String(mes + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
    const esFestivo = FESTIVOS_COLOMBIA.includes(mesDia);

    let precio = Number(precioBase);
    if (mes === 11) precio *= 1.05; // +5% en diciembre
    if (diaSemana >= 1 && diaSemana <= 5 && !esFestivo && hora < 12) {
        precio *= 0.90; // -10% mañanas entre semana (no festivos)
    }
    return Math.round(precio);
}

// REQ 1: Promo de la galleta (> $30.000 + al menos 1 galleta + otros productos = 15% dto)
function calcularPromoGalleta(items) {
    const subtotal = items.reduce((acc, item) => acc + item.precioFinal, 0);
    const tieneGalleta = items.some(i => i.categoria === 'galleta');
    const tieneOtros = items.some(i => i.categoria !== 'galleta');

    if (subtotal > 30000 && tieneGalleta && tieneOtros) {
        return Math.round(subtotal * 0.15);
    }
    return 0;
}

// REQ 2: Cliente fiel (3 días seguidos saltando domingo = 4to café a mitad de precio)
function verificarClienteFiel(fechasVisitas) {
    let racha = 0;
    let fechaEsperada = new Date();
    fechaEsperada.setDate(fechaEsperada.getDate() - 1);

    for (let reg of fechasVisitas) {
        let diaVisita = new Date(reg.dia);
        if (fechaEsperada.getDay() === 0) fechaEsperada.setDate(fechaEsperada.getDate() - 1);

        if (diaVisita.toDateString() === fechaEsperada.toDateString()) {
            racha++;
            fechaEsperada.setDate(fechaEsperada.getDate() - 1);
        } else {
            break;
        }
    }
    return racha >= 3;
}

// REQ 3: El combo que se acomoda solo (Bebida + Postre = $12.000 o normal si conviene más)
function calcularMejorTotalCombos(items) {
    const bebidas = items.filter(i => i.categoria === 'bebida').sort((a, b) => b.precioFinal - a.precioFinal);
    const postres = items.filter(i => i.categoria === 'postre').sort((a, b) => b.precioFinal - a.precioFinal);
    const otros = items.filter(i => i.categoria !== 'bebida' && i.categoria !== 'postre');

    const totalNormal = items.reduce((sum, i) => sum + i.precioFinal, 0);
    const numCombos = Math.min(bebidas.length, postres.length);

    let totalConCombo = numCombos * 12000;
    totalConCombo += bebidas.slice(numCombos).reduce((sum, i) => sum + i.precioFinal, 0);
    totalConCombo += postres.slice(numCombos).reduce((sum, i) => sum + i.precioFinal, 0);
    totalConCombo += otros.reduce((sum, i) => sum + i.precioFinal, 0);

    return Math.min(totalNormal, totalConCombo);
}

// REQ 4: Cuenta compartida exacta sin centavos perdidos
function dividirCuentaExacta(itemsConAsignacion, totalPersonas) {
    const pagos = new Array(totalPersonas).fill(0);

    itemsConAsignacion.forEach(item => {
        const personas = item.personas; // Ej: [0, 1, 2] índices de quienes comparten
        const base = Math.floor(item.precio / personas.length);
        const sobrante = item.precio % personas.length;

        personas.forEach((personaIdx, idx) => {
            pagos[personaIdx] += idx < sobrante ? base + 1 : base;
        });
    });

    return pagos;
}

// REQ 5: Descuentos incompatibles (Cumpleaños 30% solo vs Empleado 15% + Hora Feliz 15% tope 25%)
function calcularMejorDescuentoCliente(esCumpleanos, esEmpleado, esHoraFeliz) {
    const dtoCumple = esCumpleanos ? 30 : 0;
    let dtoCombinado = (esEmpleado ? 15 : 0) + (esHoraFeliz ? 15 : 0);
    if (dtoCombinado > 25) dtoCombinado = 25;

    return Math.max(dtoCumple, dtoCombinado);
}

// REQ 6: Se acabó el grano (Inventario y producto que se agota primero)
function analizarStockProductos(recetas) {
    const porProducto = {};

    recetas.forEach(r => {
        const posibles = Math.floor(r.stock_actual / r.cantidad_necesaria);
        if (!porProducto[r.titulo] || posibles < porProducto[r.titulo].pedidosPosibles) {
            porProducto[r.titulo] = {
                producto: r.titulo,
                pedidosPosibles: posibles,
                insumoLimitante: r.insumo
            };
        }
    });

    return Object.values(porProducto).sort((a, b) => a.pedidosPosibles - b.pedidosPosibles);
}

// REQ 7: Turno de los pedidos (Cola de prioridad con envejecimiento)
function priorizarPedidos(pedidosPendientes) {
    const ahora = new Date();
    return pedidosPendientes.map(p => {
        const minsEspera = Math.max(0, Math.floor((ahora - new Date(p.fecha_creacion)) / 60000));
        const pesoBase = p.tipo_pedido === 'domicilio' ? 50 : 20;
        return { ...p, minutosEspera: minsEspera, prioridad: pesoBase + (minsEspera * 3) };
    }).sort((a, b) => b.prioridad - a.prioridad);
}

// REQ 8: Cambio óptimo con billetes reales en caja (Algoritmo Voraz)
function calcularCambioCaja(montoADevolver, cajaBilletes) {
    let restante = montoADevolver;
    const entrega = [];

    for (let b of cajaBilletes) {
        if (restante <= 0) break;
        const necesarios = Math.floor(restante / b.denominacion);
        const aUsar = Math.min(necesarios, b.cantidad_disponible);

        if (aUsar > 0) {
            entrega.push({ denominacion: b.denominacion, cantidad: aUsar });
            restante -= aUsar * b.denominacion;
        }
    }

    if (restante > 0) {
        return { alcanza: false, mensaje: `Faltan $${restante} en denominaciones pequeñas para dar cambio exacto.` };
    }
    return { alcanza: true, entrega };
}

// REQ 9: Martes 2x1 (2da bebida más barata a mitad de precio, excluye postres)
function calcularDescuentoMartesBebidas(items, fechaCreacion) {
    if (new Date(fechaCreacion).getDay() !== 2) return 0; // 2 = Martes

    const bebidas = items
        .filter(i => i.categoria === 'bebida')
        .sort((a, b) => a.precioFinal - b.precioFinal);

    const mitadCount = Math.floor(bebidas.length / 2);
    let ahorro = 0;
    for (let i = 0; i < mitadCount; i++) {
        ahorro += Math.round(bebidas[i].precioFinal * 0.5);
    }
    return ahorro;
}

// REQ 11: Mesas que no alcanzan (Sentar grupo juntando hasta 2 mesas vecinas libres)
function buscarMesasParaGrupo(mesas, personas) {
    const unica = mesas.find(m => m.estado === 'libre' && m.capacidad >= personas);
    if (unica) return { posible: true, asignacion: `Mesa #${unica.numero_mesa} (${unica.capacidad} puestos)` };

    for (let m of mesas) {
        if (m.estado === 'libre' && m.mesa_adyacente_id) {
            const vecina = mesas.find(v => v.id === m.mesa_adyacente_id && v.estado === 'libre');
            if (vecina && (m.capacidad + vecina.capacidad) >= personas) {
                return { posible: true, asignacion: `Juntar Mesa #${m.numero_mesa} + Mesa #${vecina.numero_mesa} (${m.capacidad + vecina.capacidad} puestos)` };
            }
        }
    }
    return { posible: false, asignacion: 'No hay mesas suficientes sin mover clientes actuales.' };
}

module.exports = {
    calcularPrecioMomento,
    calcularPromoGalleta,
    verificarClienteFiel,
    calcularMejorTotalCombos,
    dividirCuentaExacta,
    calcularMejorDescuentoCliente,
    analizarStockProductos,
    priorizarPedidos,
    calcularCambioCaja,
    calcularDescuentoMartesBebidas,
    buscarMesasParaGrupo
};
