const API_URL = 'http://localhost:3000/api/productos';

// 1. Función para pedir los productos a MySQL y pintarlos en pantalla (READ)
async function cargarProductos() {
    try {
        const respuesta = await fetch(API_URL);
        const productos = await respuesta.json();

        const lista = document.getElementById('lista-productos');
        lista.innerHTML = ''; // Limpiamos la lista antes de volver a dibujarla

        productos.forEach(prod => {
            const li = document.createElement('li');
            li.innerHTML = `
                <span><strong>${prod.titulo}</strong> [${prod.categoria}] - $${prod.precio}</span>
                <button class="btn-eliminar" onclick="eliminarProducto(${prod.id})">Eliminar</button>
            `;
            lista.appendChild(li);
        });
    } catch (error) {
        console.error('Error al cargar productos:', error);
    }
}

// 2. Escuchar el envío del formulario para guardar en MySQL (CREATE)
document.getElementById('form-producto').addEventListener('submit', async (e) => {
    e.preventDefault(); // Evita que la página se recargue sola

    // Capturamos los valores de los inputs
    const nuevoProducto = {
        titulo: document.getElementById('titulo').value,
        categoria: document.getElementById('categoria').value,
        precio: parseFloat(document.getElementById('precio').value)
    };

    try {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nuevoProducto)
        });

        e.target.reset(); // Limpia las cajitas del formulario
        cargarProductos(); // Vuelve a pedir la lista actualizada a MySQL
    } catch (error) {
        console.error('Error al guardar:', error);
    }
});

// 3. Función para borrar un producto de MySQL (DELETE)
async function eliminarProducto(id) {
    try {
        await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        cargarProductos(); // Actualiza la lista en pantalla
    } catch (error) {
        console.error('Error al eliminar:', error);
    }
}

// Ejecutamos esta función apenas abre la página
cargarProductos();
