const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

async function initializeDatabase() {
    const connection = await mysql.createConnection({
        host:     process.env.DB_HOST     || 'localhost',
        port:     process.env.DB_PORT     || 3306,
        user:     process.env.DB_USER     || 'root',
        password: process.env.DB_PASSWORD || '',
        multipleStatements: true,
        charset: 'utf8mb4'
    });

    try {
        console.log('🗑️  Eliminando base de datos anterior...');
        await connection.query(`DROP DATABASE IF EXISTS ${process.env.DB_NAME}`);

        console.log('📦 Creando base de datos...');
        await connection.query(
            `CREATE DATABASE ${process.env.DB_NAME} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        await connection.query(`USE ${process.env.DB_NAME}`);

        console.log('📋 Creando tablas...');

        await connection.query(`
            CREATE TABLE usuarios (
                id         INT AUTO_INCREMENT PRIMARY KEY,
                nombre     VARCHAR(100) NOT NULL,
                correo     VARCHAR(100) UNIQUE NOT NULL,
                contrasena VARCHAR(255) NOT NULL,
                rol        ENUM('administrador','mesero','cajero','armador','carnes','papas','cliente') DEFAULT 'cliente',
                activo     TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await connection.query(`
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
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await connection.query(`
            CREATE TABLE pedidos (
                id            INT AUTO_INCREMENT PRIMARY KEY,
                cliente       VARCHAR(100) NOT NULL,
                estado        ENUM('pendiente','en_proceso','completado','cancelado') DEFAULT 'pendiente',
                total         DECIMAL(10,2) NOT NULL DEFAULT 0,
                observaciones TEXT,
                ubicacion     ENUM('sala1','sala2','terraza','domicilio_recoge','domicilio_envio') NULL,
                usuario_id    INT,
                fecha         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await connection.query(`
            CREATE TABLE detalles_pedido (
                id              INT AUTO_INCREMENT PRIMARY KEY,
                pedido_id       INT NOT NULL,
                producto_id     INT NOT NULL,
                cantidad        INT NOT NULL,
                precio_unitario DECIMAL(10,2) NOT NULL,
                subtotal        DECIMAL(10,2) NOT NULL,
                FOREIGN KEY (pedido_id)   REFERENCES pedidos(id)   ON DELETE CASCADE,
                FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await connection.query(`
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
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await connection.query(`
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
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await connection.query(`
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
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        console.log('✅ Tablas creadas correctamente');

        // ── Admin por defecto ──────────────────────────────────
        console.log('👤 Creando usuario administrador...');
        const hash = await bcrypt.hash('admin123', 10);
        await connection.query(
            `INSERT INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)`,
            ['Administrador', 'admin@lamilagrosa.com', hash, 'administrador']
        );
        console.log('   Email:      admin@lamilagrosa.com');
        console.log('   Contrasena: admin123');

        // ── Productos de ejemplo ───────────────────────────────
        console.log('🍔 Insertando productos de ejemplo...');
        const productos = [
            ['Hamburguesa Clasica',     'Carne 100% res, lechuga, tomate, queso cheddar y salsa especial', 18000, 50,  'hamburguesa'],
            ['Hamburguesa Doble',       'Doble carne, doble queso, cebolla caramelizada y tocineta',        24000, 30,  'hamburguesa'],
            ['Hamburguesa Vegetariana', 'Base de lentejas, vegetales frescos y aderezo especial',           16000, 20,  'hamburguesa'],
            ['Hamburguesa BBQ',         'Carne a la parrilla, salsa BBQ artesanal y tocineta crocante',     21000, 25,  'hamburguesa'],
            ['Papas Fritas',            'Papas fritas crujientes con salsa a eleccion',                      8000, 100, 'acompanamiento'],
            ['Papas con Queso',         'Papas fritas banadas en queso cheddar fundido',                    10000, 80,  'acompanamiento'],
            ['Aros de Cebolla',         'Aros de cebolla crujientes con apanado especial',                  7000, 80,  'acompanamiento'],
            ['Gaseosa',                 'Bebida gaseosa 350 ml a eleccion',                                  4000, 200, 'bebida'],
            ['Jugo Natural',            'Jugo de fruta natural 350 ml',                                      5000, 150, 'bebida'],
            ['Malteada',                'Malteada de vainilla, chocolate o fresa 400 ml',                    9000, 50,  'bebida'],
            ['Brownie',                 'Brownie de chocolate con helado de vainilla',                        7000, 40,  'postre'],
            ['Helado',                  'Copa de helado con topping a eleccion',                             5500, 60,  'postre'],
        ];
        for (const p of productos) {
            await connection.query(
                `INSERT INTO productos (nombre, descripcion, precio, stock, categoria) VALUES (?, ?, ?, ?, ?)`,
                p
            );
        }

        console.log('✅ Productos insertados');
        console.log('\n🎉 Base de datos lista. Puedes iniciar el servidor con: node backend/server.js\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await connection.end();
    }
}

initializeDatabase();
