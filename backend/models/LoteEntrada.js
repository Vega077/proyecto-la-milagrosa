const pool = require('../config/database');

class LoteEntrada {
    static async ensureTable() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS lotes_entrada (
                id           INT AUTO_INCREMENT PRIMARY KEY,
                proveedor_id INT           NULL,
                usuario_id   INT           NULL,
                costo_total  DECIMAL(12,2) NOT NULL DEFAULT 0,
                notas        TEXT          NULL,
                created_at   TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
            )
        `);
    }

    static async create({ proveedor_id, usuario_id, costo_total, notas }) {
        const [result] = await pool.query(
            'INSERT INTO lotes_entrada (proveedor_id, usuario_id, costo_total, notas) VALUES (?, ?, ?, ?)',
            [proveedor_id || null, usuario_id || null, costo_total || 0, notas || null]
        );
        return result.insertId;
    }

    static async findAll() {
        const [rows] = await pool.query(`
            SELECT l.*, pv.nombre AS proveedor_nombre, u.nombre AS usuario_nombre,
                   COUNT(i.id) AS num_items
            FROM lotes_entrada l
            LEFT JOIN proveedores pv ON l.proveedor_id = pv.id
            LEFT JOIN usuarios u     ON l.usuario_id   = u.id
            LEFT JOIN inventario i   ON i.lote_id      = l.id
            GROUP BY l.id
            ORDER BY l.id DESC
        `);
        return rows;
    }
}

module.exports = LoteEntrada;
