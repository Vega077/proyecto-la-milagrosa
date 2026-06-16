const pool = require('../config/database');

const ESTADOS_ACTIVOS = ['pendiente', 'en_proceso', 'recibido'];

const cocinaController = {
    // Todos los pedidos activos con sus ítems, ordenados FIFO
    getOrders: async (req, res) => {
        try {
            const [rows] = await pool.query(`
                SELECT
                    p.id            AS pedido_id,
                    p.cliente,
                    p.ubicacion,
                    p.estado,
                    p.fecha,
                    p.numero_seguimiento,
                    p.cliente_celular,
                    p.cliente_direccion,
                    p.mesa_numero,
                    dp.id           AS detalle_id,
                    dp.cantidad,
                    dp.listo,
                    dp.listo_at,
                    dp.observacion,
                    pr.nombre       AS producto_nombre
                FROM pedidos p
                JOIN detalles_pedido dp ON dp.pedido_id = p.id
                JOIN productos pr       ON pr.id = dp.producto_id
                WHERE p.estado IN (?)
                ORDER BY p.fecha ASC, dp.id ASC
            `, [ESTADOS_ACTIVOS]);

            // Agrupar por pedido
            const map = new Map();
            for (const row of rows) {
                if (!map.has(row.pedido_id)) {
                    map.set(row.pedido_id, {
                        id:                 row.pedido_id,
                        cliente:            row.cliente,
                        ubicacion:          row.ubicacion,
                        estado:             row.estado,
                        fecha:              row.fecha,
                        numero_seguimiento: row.numero_seguimiento,
                        cliente_celular:    row.cliente_celular,
                        cliente_direccion:  row.cliente_direccion,
                        mesa_numero:        row.mesa_numero,
                        items:              []
                    });
                }
                map.get(row.pedido_id).items.push({
                    id:               row.detalle_id,
                    producto_nombre:  row.producto_nombre,
                    cantidad:         row.cantidad,
                    listo:            row.listo === 1,
                    listo_at:         row.listo_at,
                    observacion:      row.observacion || null
                });
            }
            res.json([...map.values()]);
        } catch (err) {
            console.error('Error en cocina getOrders:', err);
            res.status(500).json({ error: 'Error al obtener pedidos de cocina' });
        }
    },

    marcarListo: async (req, res) => {
        try {
            const { detalle_id } = req.params;
            await pool.query(
                'UPDATE detalles_pedido SET listo = 1, listo_at = NOW() WHERE id = ?',
                [detalle_id]
            );
            res.json({ mensaje: 'Ítem marcado como listo' });
        } catch (err) {
            console.error('Error al marcar listo:', err);
            res.status(500).json({ error: 'Error al marcar ítem como listo' });
        }
    },

    marcarNoListo: async (req, res) => {
        try {
            const { detalle_id } = req.params;
            await pool.query(
                'UPDATE detalles_pedido SET listo = 0, listo_at = NULL WHERE id = ?',
                [detalle_id]
            );
            res.json({ mensaje: 'Ítem desmarcado' });
        } catch (err) {
            res.status(500).json({ error: 'Error al desmarcar ítem' });
        }
    }
};

module.exports = cocinaController;
