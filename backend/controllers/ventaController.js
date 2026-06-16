const Venta = require('../models/Venta');
const Pedido = require('../models/Pedido');
const Factura = require('../models/Factura');

const ventaController = {
    getAll: async (req, res) => {
        try {
            const ventas = await Venta.findAll();
            res.json(ventas);
        } catch (error) {
            console.error('Error al obtener ventas:', error);
            res.status(500).json({ error: 'Error al obtener ventas' });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const venta = await Venta.findById(id);
            if (!venta) {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }
            if (venta.pedido_id) {
                venta.detalles = await Pedido.getDetalles(venta.pedido_id);
            }
            res.json(venta);
        } catch (error) {
            console.error('Error al obtener venta:', error);
            res.status(500).json({ error: 'Error al obtener venta' });
        }
    },

    create: async (req, res) => {
        try {
            const { pedido_id, total, metodo_pago, estado } = req.body;

            if (!total || isNaN(parseFloat(total)) || parseFloat(total) <= 0) {
                return res.status(400).json({ error: 'El total debe ser un valor positivo' });
            }

            // Sync pedido estado based on the venta estado being created
            if (pedido_id) {
                const pedido = await Pedido.findById(pedido_id);
                if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
                const estadoResultante = (estado || 'completada') === 'completada' ? 'completado'
                                       : (estado === 'cancelada') ? 'cancelado' : 'pendiente';
                await Pedido.updateEstado(pedido_id, estadoResultante);
            }

            const estadoFinal = estado || 'completada';
            const ventaId = await Venta.create({
                usuario_id: req.session.userId,
                pedido_id: pedido_id || null,
                total: parseFloat(total),
                metodo_pago: metodo_pago || 'efectivo',
                estado: estadoFinal
            });

            // Sync factura estado with the venta being created
            const estadoFactura =
                estadoFinal === 'completada' ? 'pagada' :
                estadoFinal === 'cancelada'  ? 'anulada' : 'pendiente';
            await Factura.updateEstadoByVenta(ventaId, estadoFactura);

            res.status(201).json({
                mensaje: 'Venta registrada exitosamente',
                id: ventaId
            });
        } catch (error) {
            console.error('Error al crear venta:', error);
            res.status(500).json({ error: 'Error al registrar venta' });
        }
    },

    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { estado, metodo_pago } = req.body;

            const ventaActual = await Venta.findById(id);
            if (!ventaActual) return res.status(404).json({ error: 'Venta no encontrada' });

            await Venta.update(id, { estado, metodo_pago });

            // Sync pedido and factura estado when venta estado changes
            if (ventaActual.pedido_id) {
                const estadoPedido =
                    estado === 'completada' ? 'completado' :
                    estado === 'cancelada'  ? 'cancelado'  : 'pendiente';
                await Pedido.updateEstado(ventaActual.pedido_id, estadoPedido);
            }
            const estadoFactura =
                estado === 'completada' ? 'pagada' :
                estado === 'cancelada'  ? 'anulada' : 'pendiente';
            await Factura.updateEstadoByVenta(ventaActual.id, estadoFactura);

            res.json({ mensaje: 'Venta actualizada exitosamente' });
        } catch (error) {
            console.error('Error al actualizar venta:', error);
            res.status(500).json({ error: 'Error al actualizar venta' });
        }
    },

    delete: async (req, res) => {
        try {
            const { id } = req.params;
            const eliminado = await Venta.delete(id);
            if (!eliminado) {
                return res.status(404).json({ error: 'Venta no encontrada' });
            }
            res.json({ mensaje: 'Venta eliminada exitosamente' });
        } catch (error) {
            console.error('Error al eliminar venta:', error);
            res.status(500).json({ error: 'Error al eliminar venta' });
        }
    },

    getStats: async (req, res) => {
        try {
            const totalHoy = await Venta.getTotalToday();
            const ventasHoy = await Venta.getTodaySales();
            res.json({ totalHoy, cantidadHoy: ventasHoy.length });
        } catch (error) {
            console.error('Error al obtener estadísticas de ventas:', error);
            res.status(500).json({ error: 'Error al obtener estadísticas' });
        }
    }
};

module.exports = ventaController;
