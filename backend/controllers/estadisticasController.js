const pool = require('../config/database');

const estadisticasController = {
    getResumen: async (req, res) => {
        try {
            const { inicio, fin } = req.query;
            const today = new Date().toISOString().split('T')[0];
            const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
                .toISOString().split('T')[0];
            const startDate = inicio || firstOfMonth;
            const endDate = fin || today;

            // Ventas por día en el rango
            const [ventasPorDia] = await pool.query(
                `SELECT DATE(fecha) as fecha, SUM(total) as total, COUNT(*) as cantidad
                 FROM ventas
                 WHERE DATE(fecha) BETWEEN ? AND ? AND estado = 'completada'
                 GROUP BY DATE(fecha) ORDER BY fecha`,
                [startDate, endDate]
            );

            // Pedidos por estado
            const [pedidosPorEstado] = await pool.query(
                `SELECT estado, COUNT(*) as cantidad
                 FROM pedidos
                 WHERE DATE(fecha) BETWEEN ? AND ?
                 GROUP BY estado`,
                [startDate, endDate]
            );

            // Top 10 productos más pedidos
            const [topProductos] = await pool.query(
                `SELECT p.nombre, SUM(dp.cantidad) as total_vendido, SUM(dp.subtotal) as total_ingresos
                 FROM detalles_pedido dp
                 JOIN productos p ON dp.producto_id = p.id
                 JOIN pedidos pe ON dp.pedido_id = pe.id
                 WHERE DATE(pe.fecha) BETWEEN ? AND ?
                 GROUP BY dp.producto_id, p.nombre
                 ORDER BY total_vendido DESC
                 LIMIT 10`,
                [startDate, endDate]
            );

            // Total ventas en el periodo
            const [totalesVenta] = await pool.query(
                `SELECT COALESCE(SUM(total), 0) as total_ingresos, COUNT(*) as cantidad_ventas
                 FROM ventas
                 WHERE DATE(fecha) BETWEEN ? AND ? AND estado = 'completada'`,
                [startDate, endDate]
            );

            // Total pedidos en el periodo
            const [totalesPedido] = await pool.query(
                `SELECT COUNT(*) as cantidad_pedidos,
                        SUM(CASE WHEN estado = 'completado' THEN 1 ELSE 0 END) as completados,
                        SUM(CASE WHEN estado = 'cancelado' THEN 1 ELSE 0 END) as cancelados
                 FROM pedidos
                 WHERE DATE(fecha) BETWEEN ? AND ?`,
                [startDate, endDate]
            );

            // Rendimiento por usuario (ventas + estado de pedidos)
            const [rendimientoUsuarios] = await pool.query(
                `SELECT
                    u.id,
                    u.nombre,
                    u.rol,
                    COALESCE(v.total_ventas,  0) AS total_ventas,
                    COALESCE(v.monto_ventas,  0) AS monto_ventas,
                    COALESCE(p.total_pedidos, 0) AS total_pedidos,
                    COALESCE(p.completados,   0) AS completados,
                    COALESCE(p.cancelados,    0) AS cancelados
                 FROM usuarios u
                 LEFT JOIN (
                     SELECT usuario_id,
                            COUNT(*)   AS total_ventas,
                            SUM(total) AS monto_ventas
                     FROM ventas
                     WHERE DATE(fecha) BETWEEN ? AND ?
                     GROUP BY usuario_id
                 ) v ON u.id = v.usuario_id
                 LEFT JOIN (
                     SELECT usuario_id,
                            COUNT(*) AS total_pedidos,
                            SUM(CASE WHEN estado = 'completado' THEN 1 ELSE 0 END) AS completados,
                            SUM(CASE WHEN estado = 'cancelado'  THEN 1 ELSE 0 END) AS cancelados
                     FROM pedidos
                     WHERE DATE(fecha) BETWEEN ? AND ?
                     GROUP BY usuario_id
                 ) p ON u.id = p.usuario_id
                 WHERE u.activo = 1 AND u.rol != 'cliente'
                 ORDER BY total_ventas DESC, monto_ventas DESC`,
                [startDate, endDate, startDate, endDate]
            );

            res.json({
                periodo: { inicio: startDate, fin: endDate },
                ventasPorDia,
                pedidosPorEstado,
                topProductos,
                resumen: {
                    ...totalesVenta[0],
                    ...totalesPedido[0]
                },
                rendimientoUsuarios
            });
        } catch (error) {
            console.error('Error en estadísticas:', error);
            res.status(500).json({ error: 'Error al obtener estadísticas' });
        }
    },

    getPrediccion: async (req, res) => {
        try {
            const [ventasPorDia] = await pool.query(
                `SELECT DATE(fecha) as fecha, DAYOFWEEK(fecha) as dia_num,
                        SUM(total) as total_ingresos, COUNT(*) as num_ventas
                 FROM ventas WHERE estado = 'completada'
                 GROUP BY DATE(fecha), DAYOFWEEK(fecha)
                 ORDER BY fecha ASC`
            );

            const [pedidosPorDia] = await pool.query(
                `SELECT DATE(fecha) as fecha, DAYOFWEEK(fecha) as dia_num, COUNT(*) as num_pedidos
                 FROM pedidos
                 GROUP BY DATE(fecha), DAYOFWEEK(fecha)
                 ORDER BY fecha ASC`
            );

            // Group records by day of week (MySQL: 1=Sun ... 7=Sat)
            const porDia = {};
            for (let d = 1; d <= 7; d++) porDia[d] = { ventas: [], pedidos: [] };

            ventasPorDia.forEach(v => {
                porDia[v.dia_num].ventas.push({
                    fecha: v.fecha,
                    total: parseFloat(v.total_ingresos),
                    num_ventas: parseInt(v.num_ventas)
                });
            });

            pedidosPorDia.forEach(p => {
                porDia[p.dia_num].pedidos.push({
                    fecha: p.fecha,
                    num_pedidos: parseInt(p.num_pedidos)
                });
            });

            const diasNombres = { 1: 'Domingo', 2: 'Lunes', 3: 'Martes', 4: 'Miércoles', 5: 'Jueves', 6: 'Viernes', 7: 'Sábado' };
            const predicciones = [];

            for (let d = 1; d <= 7; d++) {
                const ventasData = porDia[d].ventas;
                const pedidosData = porDia[d].pedidos;
                const n = ventasData.length;

                let prediccion_ingresos = 0, prediccion_ventas = 0, prediccion_pedidos = 0;
                let confianza, tendencia;

                if (n === 0) {
                    confianza = 'ninguna';
                    tendencia = 'sin_datos';
                } else if (n === 1) {
                    prediccion_ingresos = ventasData[0].total;
                    prediccion_ventas = ventasData[0].num_ventas;
                    prediccion_pedidos = pedidosData.length > 0 ? pedidosData[0].num_pedidos : 0;
                    confianza = 'muy_baja';
                    tendencia = 'sin_tendencia';
                } else {
                    // Linear weighted moving average — recent weeks weighted higher
                    let wTotal = 0, sumI = 0, sumV = 0;
                    ventasData.forEach((v, idx) => {
                        const w = idx + 1;
                        wTotal += w; sumI += v.total * w; sumV += v.num_ventas * w;
                    });
                    prediccion_ingresos = sumI / wTotal;
                    prediccion_ventas = sumV / wTotal;

                    if (pedidosData.length > 0) {
                        let wP = 0, sumP = 0;
                        pedidosData.forEach((p, idx) => { const w = idx + 1; wP += w; sumP += p.num_pedidos * w; });
                        prediccion_pedidos = sumP / wP;
                    }

                    // Trend: compare avg of first half vs second half
                    const mid = Math.floor(n / 2);
                    const avgFirst = ventasData.slice(0, mid).reduce((s, v) => s + v.total, 0) / mid;
                    const avgSecond = ventasData.slice(mid).reduce((s, v) => s + v.total, 0) / (n - mid);
                    const pct = avgFirst > 0 ? ((avgSecond - avgFirst) / avgFirst) * 100 : 0;

                    if (pct > 10) tendencia = 'creciente';
                    else if (pct < -10) tendencia = 'decreciente';
                    else tendencia = 'estable';

                    confianza = n >= 8 ? 'alta' : n >= 4 ? 'media' : 'baja';
                }

                predicciones.push({
                    dia_num: d,
                    dia_nombre: diasNombres[d],
                    num_registros: n,
                    prediccion_ingresos: Math.round(prediccion_ingresos * 100) / 100,
                    prediccion_ventas: Math.round(prediccion_ventas),
                    prediccion_pedidos: Math.round(prediccion_pedidos),
                    confianza,
                    tendencia
                });
            }

            // Tomorrow's day of week in MySQL format (JS getDay(): 0=Sun → MySQL: 1=Sun)
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const siguiente_dia_num = tomorrow.getDay() + 1;

            res.json({ predicciones, siguiente_dia_num });
        } catch (error) {
            console.error('Error en predicción:', error);
            res.status(500).json({ error: 'Error al generar predicción' });
        }
    }
};

module.exports = estadisticasController;
