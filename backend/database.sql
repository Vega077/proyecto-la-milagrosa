-- ============================================================
-- La Milagrosa - Base de datos completa y limpia
-- Ejecutar: mysql -u root -p < backend/database.sql
-- O pegar directamente en MySQL Workbench
-- ============================================================

DROP DATABASE IF EXISTS lamilagrosa;
CREATE DATABASE lamilagrosa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lamilagrosa;

-- ── USUARIOS ────────────────────────────────────────────────
CREATE TABLE usuarios (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    correo      VARCHAR(100) UNIQUE NOT NULL,
    contraseña  VARCHAR(255) NOT NULL,
    rol         ENUM('administrador','mesero','cajero','armador','carnes','papas','cliente') DEFAULT 'cliente',
    activo      TINYINT(1) DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── PRODUCTOS ───────────────────────────────────────────────
CREATE TABLE productos (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nombre      VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio      DECIMAL(10,2) NOT NULL,
    stock       INT DEFAULT 0,
    imagen      VARCHAR(255),
    categoria   VARCHAR(50),
    activo      TINYINT(1) DEFAULT 1,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── PEDIDOS ─────────────────────────────────────────────────
CREATE TABLE pedidos (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    cliente       VARCHAR(100) NOT NULL,
    estado        ENUM('pendiente','en_proceso','completado','cancelado') DEFAULT 'pendiente',
    total         DECIMAL(10,2) NOT NULL DEFAULT 0,
    observaciones TEXT,
    usuario_id    INT,
    fecha         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- ── DETALLES PEDIDO ─────────────────────────────────────────
CREATE TABLE detalles_pedido (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id       INT NOT NULL,
    producto_id     INT NOT NULL,
    cantidad        INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal        DECIMAL(10,2) NOT NULL,
    FOREIGN KEY (pedido_id)   REFERENCES pedidos(id)   ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
);

-- ── VENTAS ──────────────────────────────────────────────────
CREATE TABLE ventas (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id  INT,
    pedido_id   INT,
    total       DECIMAL(10,2) NOT NULL,
    metodo_pago ENUM('efectivo','tarjeta','transferencia','otro') DEFAULT 'efectivo',
    estado      ENUM('completada','pendiente','cancelada') DEFAULT 'completada',
    fecha       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL,
    FOREIGN KEY (pedido_id)  REFERENCES pedidos(id)  ON DELETE SET NULL
);

-- ── INVENTARIO ──────────────────────────────────────────────
CREATE TABLE inventario (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    producto_id INT NOT NULL,
    cantidad    INT NOT NULL,
    movimiento  ENUM('entrada','salida') NOT NULL,
    descripcion VARCHAR(255),
    usuario_id  INT,
    fecha       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE,
    FOREIGN KEY (usuario_id)  REFERENCES usuarios(id)  ON DELETE SET NULL
);

-- ── FACTURAS ────────────────────────────────────────────────
CREATE TABLE facturas (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    pedido_id     INT,
    venta_id      INT,
    cliente       VARCHAR(100) NOT NULL,
    subtotal      DECIMAL(10,2) NOT NULL,
    impuesto      DECIMAL(10,2) DEFAULT 0,
    total         DECIMAL(10,2) NOT NULL,
    estado        ENUM('pagada','pendiente','anulada') DEFAULT 'pendiente',
    observaciones TEXT,
    fecha         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE SET NULL,
    FOREIGN KEY (venta_id)  REFERENCES ventas(id)  ON DELETE SET NULL
);

-- ── DATOS INICIALES ─────────────────────────────────────────

-- Administrador por defecto  (contraseña: admin123)
INSERT INTO usuarios (nombre, correo, contraseña, rol) VALUES
('Administrador', 'admin@lamilagrosa.com',
 '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'administrador');

-- Catálogo de productos de ejemplo
INSERT INTO productos (nombre, descripcion, precio, stock, categoria) VALUES
('Hamburguesa Clásica',     'Carne 100% res, lechuga, tomate, queso cheddar y salsa especial',  18000, 50,  'hamburguesa'),
('Hamburguesa Doble',       'Doble carne, doble queso, cebolla caramelizada y tocineta',          24000, 30,  'hamburguesa'),
('Hamburguesa Vegetariana', 'Base de lentejas, vegetales frescos y aderezo especial',             16000, 20,  'hamburguesa'),
('Hamburguesa BBQ',         'Carne a la parrilla, salsa BBQ artesanal y tocineta crocante',       21000, 25,  'hamburguesa'),
('Papas Fritas',            'Papas fritas crujientes con salsa a elección',                        8000, 100, 'acompañamiento'),
('Papas con Queso',         'Papas fritas bañadas en queso cheddar fundido',                      10000, 80,  'acompañamiento'),
('Aros de Cebolla',         'Aros de cebolla crujientes con apanado especial',                     7000, 80,  'acompañamiento'),
('Gaseosa',                 'Bebida gaseosa 350 ml a elección',                                    4000, 200, 'bebida'),
('Jugo Natural',            'Jugo de fruta natural 350 ml',                                        5000, 150, 'bebida'),
('Malteada',                'Malteada de vainilla, chocolate o fresa 400 ml',                      9000, 50,  'bebida'),
('Brownie',                 'Brownie de chocolate con helado de vainilla',                          7000, 40,  'postre'),
('Helado',                  'Copa de helado con topping a elección',                               5500, 60,  'postre');

SELECT 'Base de datos La Milagrosa creada exitosamente.' AS resultado;
