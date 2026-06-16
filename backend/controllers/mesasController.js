const pool = require('../config/database');

const SALAS = [
    { id: 'sala1',   from: 1,  to: 5  },
    { id: 'sala2',   from: 6,  to: 10 },
    { id: 'terraza', from: 11, to: 23 }
];

const mesasController = {
    ensureTable: async () => {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS mesa_estados_manual (
                mesa_numero TINYINT UNSIGNED NOT NULL PRIMARY KEY,
                estado      ENUM('reserva','mantenimiento') NOT NULL,
                usuario_id  INT NULL,
                notas       VARCHAR(200) NULL,
                created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    },

    getEstado: async (req, res) => {
        try {
            const [pedidos] = await pool.query(`
                SELECT
                    mesa_numero,
                    ubicacion,
                    MAX(fecha) AS ultima_fecha
                FROM pedidos
                WHERE mesa_numero IS NOT NULL
                  AND estado != 'cancelado'
                  AND fecha >= DATE_SUB(NOW(), INTERVAL 12 HOUR)
                GROUP BY mesa_numero, ubicacion
            `);

            const [manuales] = await pool.query(
                'SELECT mesa_numero, estado, notas FROM mesa_estados_manual'
            );

            const pedidoMap = {};
            for (const r of pedidos) pedidoMap[r.mesa_numero] = { sala: r.ubicacion, ultima_fecha: r.ultima_fecha };

            const manualMap = {};
            for (const r of manuales) manualMap[r.mesa_numero] = { estado: r.estado, notas: r.notas };

            const result = [];
            for (const sala of SALAS) {
                for (let n = sala.from; n <= sala.to; n++) {
                    const p = pedidoMap[n];
                    const m = manualMap[n];
                    result.push({
                        mesa_numero:   n,
                        sala:          p?.sala || sala.id,
                        ultima_fecha:  p?.ultima_fecha  || null,
                        estado_manual: m?.estado || null,
                        notas:         m?.notas  || null
                    });
                }
            }

            res.json(result);
        } catch (err) {
            console.error('Error en mesasController.getEstado:', err);
            res.status(500).json({ error: 'Error al obtener estado de mesas' });
        }
    },

    setEstado: async (req, res) => {
        try {
            const numero = parseInt(req.params.numero);
            const { estado, notas } = req.body;
            if (!['reserva', 'mantenimiento'].includes(estado)) {
                return res.status(400).json({ error: 'Estado inválido. Use "reserva" o "mantenimiento".' });
            }
            await pool.query(`
                INSERT INTO mesa_estados_manual (mesa_numero, estado, usuario_id, notas, created_at)
                VALUES (?, ?, ?, ?, NOW())
                ON DUPLICATE KEY UPDATE
                    estado = VALUES(estado),
                    usuario_id = VALUES(usuario_id),
                    notas = VALUES(notas),
                    created_at = NOW()
            `, [numero, estado, req.session.userId || null, notas || null]);
            res.json({ mensaje: `Mesa ${numero} marcada como ${estado}` });
        } catch (err) {
            console.error('Error en mesasController.setEstado:', err);
            res.status(500).json({ error: 'Error al actualizar estado de mesa' });
        }
    },

    clearEstado: async (req, res) => {
        try {
            const numero = parseInt(req.params.numero);
            await pool.query('DELETE FROM mesa_estados_manual WHERE mesa_numero = ?', [numero]);
            res.json({ mensaje: `Mesa ${numero} liberada` });
        } catch (err) {
            console.error('Error en mesasController.clearEstado:', err);
            res.status(500).json({ error: 'Error al liberar estado de mesa' });
        }
    },

    // Usado internamente por pedidoController para validar antes de crear pedido
    getEstadoManualByNumero: async (numero) => {
        try {
            const [rows] = await pool.query(
                'SELECT estado FROM mesa_estados_manual WHERE mesa_numero = ?',
                [numero]
            );
            return rows[0]?.estado || null;
        } catch (_) { return null; }
    }
};

module.exports = mesasController;
