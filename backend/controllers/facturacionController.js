const Factura = require('../models/Factura');
const Pedido  = require('../models/Pedido');
const Venta   = require('../models/Venta');
const pool    = require('../config/database');

const facturacionController = {
    getAll: async (req, res) => {
        try {
            // Por defecto solo se muestran las facturas del día comercial actual:
            // la jornada se reinicia cada 24h a las 02:00 AM. Con ?todas=1 se obtiene el historial completo.
            const todas = req.query.todas === '1' || req.query.todas === 'true';
            const desde = req.query.desde || (todas ? null : Factura.getBusinessDayStart());
            const facturas = desde
                ? await Factura.findSince(desde)
                : await Factura.findAll();
            res.json(facturas);
        } catch (error) {
            console.error('Error al obtener facturas:', error);
            res.status(500).json({ error: 'Error al obtener facturas' });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const factura = await Factura.getWithDetails(id);
            if (!factura) {
                return res.status(404).json({ error: 'Factura no encontrada' });
            }
            res.json(factura);
        } catch (error) {
            console.error('Error al obtener factura:', error);
            res.status(500).json({ error: 'Error al obtener factura' });
        }
    },

    create: async (req, res) => {
        try {
            const { pedido_id, venta_id, cliente, subtotal, observaciones } = req.body;

            if (!cliente || cliente.trim() === '') {
                return res.status(400).json({ error: 'El nombre del cliente es requerido' });
            }
            if (!subtotal || isNaN(parseFloat(subtotal))) {
                return res.status(400).json({ error: 'El total es requerido' });
            }

            const subtotalNum = parseFloat(subtotal);
            const total = subtotalNum;

            // Si viene con pedido_id, obtener datos del pedido
            let clienteFinal = cliente.trim();
            if (pedido_id) {
                const pedido = await Pedido.findById(pedido_id);
                if (!pedido) {
                    return res.status(404).json({ error: 'Pedido no encontrado' });
                }
                clienteFinal = clienteFinal || pedido.cliente;
            }

            const facturaId = await Factura.create({
                pedido_id: pedido_id || null,
                venta_id: venta_id || null,
                cliente: clienteFinal,
                subtotal: subtotalNum,
                impuesto: 0,
                total: parseFloat(total.toFixed(2)),
                estado: 'pendiente',
                observaciones: observaciones || null
            });

            res.status(201).json({
                mensaje: 'Factura creada exitosamente',
                id: facturaId
            });
        } catch (error) {
            console.error('Error al crear factura:', error);
            res.status(500).json({ error: 'Error al crear factura' });
        }
    },

    updateEstado: async (req, res) => {
        try {
            const { id } = req.params;
            const { estado } = req.body;
            const estados = ['pagada', 'pendiente', 'anulada'];
            if (!estados.includes(estado)) {
                return res.status(400).json({ error: 'Estado inválido' });
            }
            const actualizado = await Factura.updateEstado(id, estado);
            if (!actualizado) {
                return res.status(404).json({ error: 'Factura no encontrada' });
            }
            res.json({ mensaje: 'Estado de factura actualizado' });
        } catch (error) {
            console.error('Error al actualizar estado:', error);
            res.status(500).json({ error: 'Error al actualizar factura' });
        }
    },

    // Cobrar una factura pendiente: la marca como pagada y completa la venta vinculada.
    cobrar: async (req, res) => {
        try {
            const { id } = req.params;
            const { metodo_pago } = req.body || {};

            const factura = await Factura.findById(id);
            if (!factura) {
                return res.status(404).json({ error: 'Factura no encontrada' });
            }
            if (factura.estado !== 'pendiente') {
                return res.status(400).json({ error: 'Solo se pueden cobrar facturas en estado pendiente' });
            }

            await Factura.updateEstado(id, 'pagada');

            // Completar la venta vinculada para reflejar el ingreso
            if (factura.venta_id) {
                await Venta.update(factura.venta_id, {
                    estado: 'completada',
                    metodo_pago: metodo_pago || 'efectivo'
                });
            }

            res.json({ mensaje: 'Factura cobrada exitosamente' });
        } catch (error) {
            console.error('Error al cobrar factura:', error);
            res.status(500).json({ error: 'Error al cobrar la factura' });
        }
    },

    getStats: async (req, res) => {
        try {
            // Las estadísticas también respetan el día comercial (reinicio 02:00 AM)
            const todas = req.query.todas === '1' || req.query.todas === 'true';
            const stats = todas
                ? await Factura.getStats()
                : await Factura.getStatsSince(Factura.getBusinessDayStart());
            res.json(stats);
        } catch (error) {
            console.error('Error al obtener estadísticas de facturación:', error);
            res.status(500).json({ error: 'Error al obtener estadísticas' });
        }
    }
};

module.exports = facturacionController;
