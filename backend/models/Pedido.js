const pool = require('../config/database');

class Pedido {
    static async findAll() {
        const [rows] = await pool.query(`
            SELECT p.*, u.nombre as usuario_nombre,
                   COUNT(dp.id) as num_items
            FROM pedidos p
            LEFT JOIN usuarios u ON p.usuario_id = u.id
            LEFT JOIN detalles_pedido dp ON p.id = dp.pedido_id
            GROUP BY p.id
            ORDER BY p.id DESC
        `);
        return rows;
    }

    static async findById(id) {
        const [rows] = await pool.query(`
            SELECT p.*, u.nombre as usuario_nombre
            FROM pedidos p
            LEFT JOIN usuarios u ON p.usuario_id = u.id
            WHERE p.id = ?
        `, [id]);
        return rows[0];
    }

    static async ensureClienteColumns() {
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN cliente_celular VARCHAR(30) NULL'); } catch (_) {}
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN cliente_direccion VARCHAR(255) NULL'); } catch (_) {}
    }

    static async ensureCancelacionColumns() {
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN cancelacion_motivo VARCHAR(100) NULL'); } catch (_) {}
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN cancelacion_descripcion TEXT NULL'); } catch (_) {}
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN cancelacion_actor VARCHAR(150) NULL'); } catch (_) {}
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN cancelacion_at DATETIME NULL'); } catch (_) {}
    }

    static async ensureEntregaColumn() {
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN numero_seguimiento VARCHAR(20) NULL'); } catch (_) {}
    }

    static async ensureListoColumns() {
        try { await pool.query('ALTER TABLE detalles_pedido ADD COLUMN listo TINYINT(1) NOT NULL DEFAULT 0'); } catch (_) {}
        try { await pool.query('ALTER TABLE detalles_pedido ADD COLUMN listo_at TIMESTAMP NULL'); } catch (_) {}
    }

    static async ensureMesaColumn() {
        try { await pool.query('ALTER TABLE pedidos ADD COLUMN mesa_numero TINYINT UNSIGNED NULL'); } catch (_) {}
    }

    static async ensureObservacionDetalleColumn() {
        try { await pool.query('ALTER TABLE detalles_pedido ADD COLUMN observacion VARCHAR(120) NULL'); } catch (_) {}
    }

    static generarNumeroSeguimiento() {
        const now = new Date();
        const md  = `${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
        const hm  = `${String(now.getHours()).padStart(2,'0')}${String(now.getMinutes()).padStart(2,'0')}`;
        const rnd = Math.random().toString(36).substring(2,5).toUpperCase();
        return `DOM-${md}${hm}-${rnd}`;
    }

    static async create(pedido) {
        const { cliente, estado, total, observaciones, usuario_id, ubicacion,
                cliente_celular, cliente_direccion, numero_seguimiento, mesa_numero } = pedido;
        const [result] = await pool.query(
            `INSERT INTO pedidos
             (cliente, estado, total, observaciones, usuario_id, ubicacion,
              cliente_celular, cliente_direccion, numero_seguimiento, mesa_numero)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [cliente, estado || 'pendiente', total || 0, observaciones || null,
             usuario_id || null, ubicacion || null,
             cliente_celular || null, cliente_direccion || null, numero_seguimiento || null,
             mesa_numero || null]
        );
        return result.insertId;
    }

    static async update(id, pedido) {
        const { cliente, estado, observaciones, ubicacion, cliente_celular, cliente_direccion, mesa_numero } = pedido;
        const [result] = await pool.query(
            'UPDATE pedidos SET cliente = ?, estado = ?, observaciones = ?, ubicacion = ?, cliente_celular = ?, cliente_direccion = ?, mesa_numero = ? WHERE id = ?',
            [cliente, estado, observaciones || null, ubicacion || null, cliente_celular || null, cliente_direccion || null, mesa_numero || null, id]
        );
        return result.affectedRows > 0;
    }

    static async updateEstado(id, estado) {
        const [result] = await pool.query(
            'UPDATE pedidos SET estado = ? WHERE id = ?',
            [estado, id]
        );
        return result.affectedRows > 0;
    }

    static async cancelar(id, { motivo, descripcion, actor }) {
        const [result] = await pool.query(
            `UPDATE pedidos
             SET estado = 'cancelado',
                 cancelacion_motivo      = ?,
                 cancelacion_descripcion = ?,
                 cancelacion_actor       = ?,
                 cancelacion_at          = NOW()
             WHERE id = ?`,
            [motivo, descripcion || null, actor, id]
        );
        return result.affectedRows > 0;
    }

    // Minutos transcurridos desde la creación del pedido
    static minutosDesdeCreacion(pedido) {
        return (Date.now() - new Date(pedido.fecha).getTime()) / 60000;
    }

    static async updateTotal(id) {
        const [result] = await pool.query(
            'UPDATE pedidos SET total = (SELECT COALESCE(SUM(subtotal), 0) FROM detalles_pedido WHERE pedido_id = ?) WHERE id = ?',
            [id, id]
        );
        return result.affectedRows > 0;
    }

    static async delete(id) {
        const [result] = await pool.query('DELETE FROM pedidos WHERE id = ?', [id]);
        return result.affectedRows > 0;
    }

    static async getDetalles(pedido_id) {
        const [rows] = await pool.query(`
            SELECT dp.*, p.nombre as producto_nombre, p.imagen
            FROM detalles_pedido dp
            JOIN productos p ON dp.producto_id = p.id
            WHERE dp.pedido_id = ?
            ORDER BY dp.id
        `, [pedido_id]);
        return rows;
    }

    static async addDetalle(pedido_id, detalle) {
        const { producto_id, cantidad, precio_unitario, observacion } = detalle;
        const subtotal = parseFloat(cantidad) * parseFloat(precio_unitario);
        const [result] = await pool.query(
            'INSERT INTO detalles_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal, observacion) VALUES (?, ?, ?, ?, ?, ?)',
            [pedido_id, producto_id, cantidad, precio_unitario, subtotal, observacion || null]
        );
        await Pedido.updateTotal(pedido_id);
        return result.insertId;
    }

    static async removeDetalle(detalle_id, pedido_id) {
        const [result] = await pool.query('DELETE FROM detalles_pedido WHERE id = ?', [detalle_id]);
        if (pedido_id) await Pedido.updateTotal(pedido_id);
        return result.affectedRows > 0;
    }

    static async getTodayOrders() {
        const [rows] = await pool.query(
            'SELECT * FROM pedidos WHERE DATE(fecha) = CURDATE() ORDER BY fecha DESC'
        );
        return rows;
    }

    static async getByEstado(estado) {
        const [rows] = await pool.query(
            'SELECT * FROM pedidos WHERE estado = ? ORDER BY fecha DESC',
            [estado]
        );
        return rows;
    }
}

module.exports = Pedido;
