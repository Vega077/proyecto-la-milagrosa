const pool = require('../config/database');

class Cliente {
    static async ensureTable() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS clientes (
                id            INT AUTO_INCREMENT PRIMARY KEY,
                nombre        VARCHAR(60)  NOT NULL,
                celular       VARCHAR(30)  NOT NULL UNIQUE,
                direccion     VARCHAR(255) NULL,
                created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
                updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    }

    static async findByCelular(celular) {
        const [rows] = await pool.query('SELECT * FROM clientes WHERE celular = ?', [celular.trim()]);
        return rows[0] || null;
    }

    static async findAll() {
        const [rows] = await pool.query('SELECT * FROM clientes ORDER BY nombre ASC');
        return rows;
    }

    static async create({ nombre, celular, direccion }) {
        const [result] = await pool.query(
            'INSERT INTO clientes (nombre, celular, direccion) VALUES (?, ?, ?)',
            [nombre.trim(), celular.trim(), direccion?.trim() || null]
        );
        return result.insertId;
    }

    static async update(id, { nombre, direccion }) {
        await pool.query(
            'UPDATE clientes SET nombre = ?, direccion = ? WHERE id = ?',
            [nombre.trim(), direccion?.trim() || null, id]
        );
    }

    // Crea el cliente si no existe; actualiza nombre/dirección si ya existe.
    static async upsert(nombre, celular, direccion) {
        const existing = await Cliente.findByCelular(celular);
        if (existing) {
            await pool.query(
                'UPDATE clientes SET nombre = ?, direccion = COALESCE(?, direccion) WHERE id = ?',
                [nombre.trim(), direccion?.trim() || null, existing.id]
            );
            return existing.id;
        }
        return await Cliente.create({ nombre, celular, direccion });
    }
}

module.exports = Cliente;
