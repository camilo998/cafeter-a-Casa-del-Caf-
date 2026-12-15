CREATE DATABASE IF NOT EXISTS casa_del_cafe
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE casa_del_cafe;

CREATE TABLE IF NOT EXISTS productos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    titulo VARCHAR(150) NOT NULL,
    categoria VARCHAR(30) NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clientes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(150) NOT NULL,
    fecha_cumpleanos DATE NULL,
    es_empleado_vecino TINYINT(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ventas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    cliente_id INT UNSIGNED NULL,
    empleado_nombre VARCHAR(120) NOT NULL DEFAULT 'Cajero 1',
    tipo_pedido VARCHAR(30) NOT NULL DEFAULT 'mesa',
    metodo_pago VARCHAR(30) NOT NULL DEFAULT 'efectivo',
    estado VARCHAR(20) NOT NULL DEFAULT 'pendiente',
    total DECIMAL(10, 2) NOT NULL DEFAULT 0,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_anulacion DATETIME NULL,
    PRIMARY KEY (id),
    KEY idx_ventas_cliente_fecha (cliente_id, fecha_creacion),
    KEY idx_ventas_estado_fecha (estado, fecha_creacion),
    KEY idx_ventas_empleado_anulacion (empleado_nombre, estado, fecha_anulacion),
    CONSTRAINT fk_ventas_cliente
        FOREIGN KEY (cliente_id) REFERENCES clientes (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS detalle_ventas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    venta_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NULL,
    cantidad INT UNSIGNED NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_detalle_producto (producto_id),
    CONSTRAINT fk_detalle_venta
        FOREIGN KEY (venta_id) REFERENCES ventas (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_detalle_producto
        FOREIGN KEY (producto_id) REFERENCES productos (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS insumos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(120) NOT NULL,
    stock_actual DECIMAL(10, 2) NOT NULL DEFAULT 0,
    unidad VARCHAR(30) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_insumos_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS recetas (
    producto_id INT UNSIGNED NOT NULL,
    insumo_id INT UNSIGNED NOT NULL,
    cantidad_necesaria DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (producto_id, insumo_id),
    CONSTRAINT fk_recetas_producto
        FOREIGN KEY (producto_id) REFERENCES productos (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_recetas_insumo
        FOREIGN KEY (insumo_id) REFERENCES insumos (id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mesas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    numero_mesa INT UNSIGNED NOT NULL,
    capacidad INT UNSIGNED NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'libre',
    mesa_adyacente_id INT UNSIGNED NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_mesas_numero (numero_mesa),
    CONSTRAINT fk_mesas_adyacente
        FOREIGN KEY (mesa_adyacente_id) REFERENCES mesas (id)
        ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS caja_billetes (
    denominacion INT UNSIGNED NOT NULL,
    cantidad_disponible INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (denominacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO productos (titulo, categoria, precio)
SELECT 'Americano', 'bebida', 6000
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE titulo = 'Americano');

INSERT INTO productos (titulo, categoria, precio)
SELECT 'Capuchino', 'bebida', 8000
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE titulo = 'Capuchino');

INSERT INTO productos (titulo, categoria, precio)
SELECT 'Torta de chocolate', 'postre', 10000
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE titulo = 'Torta de chocolate');

INSERT INTO productos (titulo, categoria, precio)
SELECT 'Galleta de avena', 'galleta', 3000
WHERE NOT EXISTS (SELECT 1 FROM productos WHERE titulo = 'Galleta de avena');

INSERT INTO insumos (nombre, stock_actual, unidad)
SELECT 'Cafe molido', 2000, 'g'
WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Cafe molido');

INSERT INTO insumos (nombre, stock_actual, unidad)
SELECT 'Leche', 10000, 'ml'
WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Leche');

INSERT INTO insumos (nombre, stock_actual, unidad)
SELECT 'Harina', 5000, 'g'
WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Harina');

INSERT INTO insumos (nombre, stock_actual, unidad)
SELECT 'Chocolate', 2000, 'g'
WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Chocolate');

INSERT INTO insumos (nombre, stock_actual, unidad)
SELECT 'Avena', 2000, 'g'
WHERE NOT EXISTS (SELECT 1 FROM insumos WHERE nombre = 'Avena');

INSERT INTO recetas (producto_id, insumo_id, cantidad_necesaria)
SELECT p.id, i.id, 18
FROM productos p
JOIN insumos i ON i.nombre = 'Cafe molido'
WHERE p.titulo = 'Americano'
  AND NOT EXISTS (
      SELECT 1 FROM recetas r
      WHERE r.producto_id = p.id AND r.insumo_id = i.id
  );

INSERT INTO recetas (producto_id, insumo_id, cantidad_necesaria)
SELECT p.id, i.id, 18
FROM productos p
JOIN insumos i ON i.nombre = 'Cafe molido'
WHERE p.titulo = 'Capuchino'
  AND NOT EXISTS (
      SELECT 1 FROM recetas r
      WHERE r.producto_id = p.id AND r.insumo_id = i.id
  );

INSERT INTO recetas (producto_id, insumo_id, cantidad_necesaria)
SELECT p.id, i.id, 200
FROM productos p
JOIN insumos i ON i.nombre = 'Leche'
WHERE p.titulo = 'Capuchino'
  AND NOT EXISTS (
      SELECT 1 FROM recetas r
      WHERE r.producto_id = p.id AND r.insumo_id = i.id
  );

INSERT INTO recetas (producto_id, insumo_id, cantidad_necesaria)
SELECT p.id, i.id, 100
FROM productos p
JOIN insumos i ON i.nombre = 'Harina'
WHERE p.titulo = 'Torta de chocolate'
  AND NOT EXISTS (
      SELECT 1 FROM recetas r
      WHERE r.producto_id = p.id AND r.insumo_id = i.id
  );

INSERT INTO recetas (producto_id, insumo_id, cantidad_necesaria)
SELECT p.id, i.id, 30
FROM productos p
JOIN insumos i ON i.nombre = 'Chocolate'
WHERE p.titulo = 'Torta de chocolate'
  AND NOT EXISTS (
      SELECT 1 FROM recetas r
      WHERE r.producto_id = p.id AND r.insumo_id = i.id
  );

INSERT INTO recetas (producto_id, insumo_id, cantidad_necesaria)
SELECT p.id, i.id, 50
FROM productos p
JOIN insumos i ON i.nombre = 'Avena'
WHERE p.titulo = 'Galleta de avena'
  AND NOT EXISTS (
      SELECT 1 FROM recetas r
      WHERE r.producto_id = p.id AND r.insumo_id = i.id
  );

INSERT INTO mesas (numero_mesa, capacidad, estado)
SELECT 1, 2, 'libre'
WHERE NOT EXISTS (SELECT 1 FROM mesas WHERE numero_mesa = 1);

INSERT INTO mesas (numero_mesa, capacidad, estado)
SELECT 2, 2, 'libre'
WHERE NOT EXISTS (SELECT 1 FROM mesas WHERE numero_mesa = 2);

INSERT INTO mesas (numero_mesa, capacidad, estado)
SELECT 3, 4, 'libre'
WHERE NOT EXISTS (SELECT 1 FROM mesas WHERE numero_mesa = 3);

INSERT INTO mesas (numero_mesa, capacidad, estado)
SELECT 4, 4, 'libre'
WHERE NOT EXISTS (SELECT 1 FROM mesas WHERE numero_mesa = 4);

UPDATE mesas AS m
JOIN mesas AS vecina ON vecina.numero_mesa = 2
SET m.mesa_adyacente_id = vecina.id
WHERE m.numero_mesa = 1 AND m.mesa_adyacente_id IS NULL;

UPDATE mesas AS m
JOIN mesas AS vecina ON vecina.numero_mesa = 1
SET m.mesa_adyacente_id = vecina.id
WHERE m.numero_mesa = 2 AND m.mesa_adyacente_id IS NULL;

UPDATE mesas AS m
JOIN mesas AS vecina ON vecina.numero_mesa = 4
SET m.mesa_adyacente_id = vecina.id
WHERE m.numero_mesa = 3 AND m.mesa_adyacente_id IS NULL;

UPDATE mesas AS m
JOIN mesas AS vecina ON vecina.numero_mesa = 3
SET m.mesa_adyacente_id = vecina.id
WHERE m.numero_mesa = 4 AND m.mesa_adyacente_id IS NULL;

INSERT IGNORE INTO caja_billetes (denominacion, cantidad_disponible) VALUES
    (100000, 5),
    (50000, 10),
    (20000, 20),
    (10000, 20),
    (5000, 20),
    (2000, 20),
    (1000, 20),
    (500, 20),
    (200, 20),
    (100, 20),
    (50, 20);
