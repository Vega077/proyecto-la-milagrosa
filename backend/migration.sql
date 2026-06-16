-- ============================================================
-- MIGRACIÓN DE BASE DE DATOS - La Milagrosa
-- Ejecutar si las secciones de inventario, ventas o
-- facturación no cargan datos.
-- Compatible con MySQL 8.0+
-- ============================================================

USE lamilagrosa;

-- ── PEDIDOS: agregar columnas faltantes ──────────────────────
ALTER TABLE pedidos
    ADD COLUMN IF NOT EXISTS observaciones TEXT AFTER total,
    ADD COLUMN IF NOT EXISTS usuario_id INT DEFAULT NULL AFTER observaciones,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- ── VENTAS: agregar columnas faltantes ──────────────────────
ALTER TABLE ventas
    ADD COLUMN IF NOT EXISTS pedido_id INT DEFAULT NULL AFTER usuario_id,
    ADD COLUMN IF NOT EXISTS metodo_pago ENUM('efectivo','tarjeta','transferencia','otro') DEFAULT 'efectivo' AFTER total,
    ADD COLUMN IF NOT EXISTS estado ENUM('completada','pendiente','cancelada') DEFAULT 'completada' AFTER metodo_pago;

-- Clave foránea opcional (ignorar error si ya existe)
ALTER TABLE ventas
    ADD CONSTRAINT IF NOT EXISTS fk_ventas_pedido
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE SET NULL;

-- ── USUARIOS: agregar columna activo ────────────────────────
ALTER TABLE usuarios
    ADD COLUMN IF NOT EXISTS activo TINYINT(1) DEFAULT 1 AFTER rol,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

-- ── PRODUCTOS: agregar columna activo ───────────────────────
ALTER TABLE productos
    ADD COLUMN IF NOT EXISTS activo TINYINT(1) DEFAULT 1 AFTER categoria;

-- ── INVENTARIO: crear si no existe ──────────────────────────
CREATE TABLE IF NOT EXISTS inventario (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    cantidad    INT NOT NULL,
    movimiento  ENUM('entrada','salida') NOT NULL,
    fecha       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    descripcion VARCHAR(255),
    usuario_id  INT DEFAULT NULL,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id)  REFERENCES usuarios(id)  ON DELETE SET NULL
);

-- Si la tabla ya existía pero le falta la columna usuario_id:
ALTER TABLE inventario
    ADD COLUMN IF NOT EXISTS usuario_id INT DEFAULT NULL;

-- ── FACTURAS: crear si no existe ────────────────────────────
CREATE TABLE IF NOT EXISTS facturas (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id    INT DEFAULT NULL,
    venta_id     INT DEFAULT NULL,
    cliente      VARCHAR(100) NOT NULL,
    subtotal     DECIMAL(10,2) NOT NULL,
    impuesto     DECIMAL(10,2) DEFAULT 0,
    total        DECIMAL(10,2) NOT NULL,
    estado       ENUM('pagada','pendiente','anulada') DEFAULT 'pendiente',
    observaciones TEXT,
    fecha        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id)  ON DELETE SET NULL,
    FOREIGN KEY (venta_id)  REFERENCES ventas(id)   ON DELETE SET NULL
);

SELECT 'Migración completada exitosamente.' AS resultado;
