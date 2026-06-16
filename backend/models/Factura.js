const pool = require('../config/database');

class Factura {
    // Calcula el inicio del día comercial (02:00 AM del día actual o anterior)
    static getBusinessDayStart() {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 2, 0, 0, 0);
        if (now.getHours() < 2) start.setDate(start.getDate() - 1);
        return start.toISOString().slice(0, 19).replace('T', ' ');
    }

    static async findAll() {
        const [rows] = await pool.query(`
            SELECT f.*, p.cliente as pedido_cliente, p.ubicacion as pedido_ubicacion,
                   v.metodo_pago
            FROM facturas f
            LEFT JOIN pedidos p ON f.pedido_id = p.id
            LEFT JOIN ventas v  ON f.venta_id  = v.id
            ORDER BY f.id DESC
        `);
        return rows;
    }

    static async findSince(desde) {
        const [rows] = await pool.query(`
            SELECT f.*, p.cliente as pedido_cliente, p.ubicacion as pedido_ubicacion,
                   v.metodo_pago
            FROM facturas f
            LEFT JOIN pedidos p ON f.pedido_id = p.id
            LEFT JOIN ventas v  ON f.venta_id  = v.id
            WHERE f.fecha >= ?
            ORDER BY
                CASE f.estado WHEN 'pendiente' THEN 0 ELSE 1 END ASC,
                f.id ASC
        `, [desde]);
        return rows;
    }

    static async getStatsSince(desde) {
        const [rows] = await pool.query(`
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN estado='pagada'    THEN 1 ELSE 0 END) AS pagadas,
                SUM(CASE WHEN estado='pendiente' THEN 1 ELSE 0 END) AS pendientes,
                SUM(CASE WHEN estado='anulada'   THEN 1 ELSE 0 END) AS anuladas,
                COALESCE(SUM(CASE WHEN estado='pagada' THEN total ELSE 0 END),0) AS total_cobrado
            FROM facturas WHERE fecha >= ?
        `, [desde]);
        return rows[0];
    }

    static async findById(id) {
        const [rows] = await pool.query(`
            SELECT f.*, p.cliente as pedido_cliente
            FROM facturas f
            LEFT JOIN pedidos p ON f.pedido_id = p.id
            WHERE f.id = ?
        `, [id]);
        return rows[0];
    }

    static async getWithDetails(id) {
        const [facturas] = await pool.query(`
            SELECT f.*,
                   p.cliente      AS pedido_cliente,
                   p.observaciones AS pedido_obs,
                   p.mesa_numero  AS mesa_numero,
                   p.ubicacion    AS ubicacion,
                   u.nombre       AS mesero_nombre
            FROM facturas f
            LEFT JOIN pedidos  p ON f.pedido_id  = p.id
            LEFT JOIN usuarios u ON p.usuario_id = u.id
            WHERE f.id = ?
        `, [id]);
        if (!facturas[0]) return null;
        const factura = facturas[0];
        if (factura.pedido_id) {
            const [detalles] = await pool.query(`
                SELECT dp.*, pr.nombre as producto_nombre
                FROM detalles_pedido dp
                JOIN productos pr ON dp.producto_id = pr.id
                WHERE dp.pedido_id = ?
            `, [factura.pedido_id]);
            factura.detalles = detalles;
        } else {
            factura.detalles = [];
        }
        return factura;
    }

    static async create(factura) {
        const { pedido_id, venta_id, cliente, subtotal, impuesto, total, estado, observaciones } = factura;
        const [result] = await pool.query(
            'INSERT INTO facturas (pedido_id, venta_id, cliente, subtotal, impuesto, total, estado, observaciones) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [pedido_id || null, venta_id || null, cliente, subtotal, impuesto || 0, total, estado || 'pendiente', observaciones || null]
        );
        return result.insertId;
    }

    static async updateEstado(id, estado) {
        const [result] = await pool.query('UPDATE facturas SET estado = ? WHERE id = ?', [estado, id]);
        return result.affectedRows > 0;
    }

    static async updateEstadoByVenta(venta_id, estado) {
        await pool.query('UPDATE facturas SET estado = ? WHERE venta_id = ?', [estado, venta_id]);
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM facturas WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async getStats() {
        const [rows] = await pool.query(`
            SELECT
                COUNT(*) as total,
                SUM(CASE WHEN estado = 'pagada' THEN 1 ELSE 0 END) as pagadas,
                SUM(CASE WHEN estado = 'pendiente' THEN 1 ELSE 0 END) as pendientes,
                SUM(CASE WHEN estado = 'anulada' THEN 1 ELSE 0 END) as anuladas,
                COALESCE(SUM(CASE WHEN estado = 'pagada' THEN total ELSE 0 END), 0) as total_cobrado
            FROM facturas
        `);
        return rows[0];
    }
}

module.exports = Factura;
