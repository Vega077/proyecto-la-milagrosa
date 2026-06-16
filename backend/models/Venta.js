const pool = require('../config/database');

class Venta {
    static async findAll() {
        const [rows] = await pool.query(`
            SELECT v.*, u.nombre as usuario_nombre, p.cliente as pedido_cliente
            FROM ventas v
            LEFT JOIN usuarios u ON v.usuario_id = u.id
            LEFT JOIN pedidos p ON v.pedido_id = p.id
            ORDER BY v.id DESC
        `);
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query(`
            SELECT v.*, u.nombre as usuario_nombre, p.cliente as pedido_cliente
            FROM ventas v
            LEFT JOIN usuarios u ON v.usuario_id = u.id
            LEFT JOIN pedidos p ON v.pedido_id = p.id
            WHERE v.id = ?
        `, [id]);
        return rows[0];
    }

    static async create(venta) {
        const { usuario_id, pedido_id, total, metodo_pago, estado } = venta;
        const [result] = await pool.query(
            'INSERT INTO ventas (usuario_id, pedido_id, total, metodo_pago, estado) VALUES (?, ?, ?, ?, ?)',
            [usuario_id || null, pedido_id || null, total, metodo_pago || 'efectivo', estado || 'completada']
        );
        return result.insertId;
    }

    static async update(id, venta) {
        const { estado, metodo_pago } = venta;
        const [result] = await pool.query(
            'UPDATE ventas SET estado = ?, metodo_pago = ? WHERE id = ?',
            [estado, metodo_pago, id]
        );
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM ventas WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async getTodaySales() {
        const [rows] = await pool.query(
            'SELECT * FROM ventas WHERE DATE(fecha) = CURDATE() ORDER BY fecha DESC'
        );
        return rows;
    }

    static async getTotalToday() {
        const [rows] = await pool.query(
            'SELECT COALESCE(SUM(total), 0) as total FROM ventas WHERE DATE(fecha) = CURDATE() AND estado = "completada"'
        );
        return rows[0].total;
    }

    static async getTotalByDateRange(startDate, endDate) {
        const [rows] = await pool.query(
            'SELECT DATE(fecha) as fecha, SUM(total) as total, COUNT(*) as cantidad FROM ventas WHERE DATE(fecha) BETWEEN ? AND ? AND estado = "completada" GROUP BY DATE(fecha) ORDER BY fecha',
            [startDate, endDate]
        );
        return rows;
    }
}

module.exports = Venta;
