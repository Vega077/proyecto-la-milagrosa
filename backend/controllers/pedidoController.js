const Pedido    = require('../models/Pedido');
const Producto  = require('../models/Producto');
const Venta     = require('../models/Venta');
const Factura   = require('../models/Factura');
const Cliente   = require('../models/Cliente');
const Auditoria = require('../models/Auditoria');

const MOTIVOS_CANCELACION_VALIDOS = [
    'cliente_solicito',
    'pedido_incorrecto',
    'sin_stock',
    'demora_excesiva',
    'otro'
];

const DOMICILIO_TIPOS = ['domicilio_recoge', 'domicilio_envio'];

const pedidoController = {
    getAll: async (req, res) => {
        try {
            const { estado } = req.query;
            let pedidos;
            if (estado) {
                pedidos = await Pedido.getByEstado(estado);
            } else {
                pedidos = await Pedido.findAll();
            }
            res.json(pedidos);
        } catch (error) {
            console.error('Error al obtener pedidos:', error);
            res.status(500).json({ error: 'Error al obtener pedidos' });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const pedido = await Pedido.findById(id);
            if (!pedido) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }
            const detalles = await Pedido.getDetalles(id);
            res.json({ ...pedido, detalles });
        } catch (error) {
            console.error('Error al obtener pedido:', error);
            res.status(500).json({ error: 'Error al obtener pedido' });
        }
    },

    create: async (req, res) => {
        try {
            const { cliente, estado, observaciones, items, ubicacion, cliente_celular, cliente_direccion, mesa_numero } = req.body;

            if (!cliente || cliente.trim() === '') {
                return res.status(400).json({ error: 'El nombre del cliente es requerido' });
            }
            if (cliente.trim().length > 60) {
                return res.status(400).json({ error: 'El nombre del cliente no puede superar 60 caracteres' });
            }

            const esDomicilio      = DOMICILIO_TIPOS.includes(ubicacion);
            const esDomicilioEnvio = ubicacion === 'domicilio_envio';

            if (esDomicilio && !cliente_celular?.trim()) {
                return res.status(400).json({ error: 'El celular del cliente es obligatorio para pedidos a domicilio' });
            }
            if (esDomicilioEnvio && !cliente_direccion?.trim()) {
                return res.status(400).json({ error: 'La dirección de entrega es obligatoria para pedidos con envío a domicilio' });
            }

            // Número de seguimiento para domicilio con envío
            const numero_seguimiento = esDomicilioEnvio ? Pedido.generarNumeroSeguimiento() : null;
            // Los pedidos de envío empiezan en "recibido"
            const estadoFinal = esDomicilioEnvio ? 'recibido' : (estado || 'pendiente');

            // Upsert client record for domicilio orders
            if (esDomicilio && cliente_celular?.trim()) {
                await Cliente.upsert(cliente.trim(), cliente_celular.trim(), cliente_direccion || null);
            }

            const MESA_UBI = ['sala1', 'sala2', 'terraza'];
            const mesaFinal = MESA_UBI.includes(ubicacion) ? (parseInt(mesa_numero) || null) : null;

            if (mesaFinal) {
                const estadoMesa = await require('./mesasController').getEstadoManualByNumero(mesaFinal);
                if (estadoMesa === 'mantenimiento') {
                    return res.status(400).json({ error: `La mesa ${mesaFinal} está en mantenimiento y no puede recibir pedidos.` });
                }
            }

            const pedidoId = await Pedido.create({
                cliente: cliente.trim(),
                estado: estadoFinal,
                total: 0,
                observaciones: observaciones || null,
                usuario_id: req.session.userId,
                ubicacion: ubicacion || null,
                cliente_celular:   esDomicilio ? (cliente_celular?.trim()  || null) : null,
                cliente_direccion: esDomicilio ? (cliente_direccion?.trim() || null) : null,
                numero_seguimiento,
                mesa_numero: mesaFinal
            });

            // Agregar items si vienen en el body
            if (items && Array.isArray(items) && items.length > 0) {
                for (const item of items) {
                    const producto = await Producto.findById(item.producto_id);
                    if (producto) {
                        await Pedido.addDetalle(pedidoId, {
                            producto_id: item.producto_id,
                            cantidad: item.cantidad,
                            precio_unitario: producto.precio,
                            observacion: item.observacion || null
                        });
                    }
                }
            }

            const pedidoCreado = await Pedido.findById(pedidoId);
            const total = parseFloat(pedidoCreado.total) || 0;

            // Crear venta automática vinculada al pedido
            const ventaId = await Venta.create({
                usuario_id: req.session.userId,
                pedido_id: pedidoId,
                total,
                metodo_pago: 'otro',
                estado: 'pendiente'
            });

            // Crear factura automática vinculada al pedido y la venta
            await Factura.create({
                pedido_id: pedidoId,
                venta_id: ventaId,
                cliente: pedidoCreado.cliente,
                subtotal: total,
                impuesto: 0,
                total,
                estado: 'pendiente',
                observaciones: pedidoCreado.observaciones || null
            });

            res.status(201).json({
                mensaje: 'Pedido creado exitosamente',
                id: pedidoId,
                numero_seguimiento: pedidoCreado.numero_seguimiento || null,
                pedido: pedidoCreado
            });
        } catch (error) {
            console.error('Error al crear pedido:', error);
            res.status(500).json({ error: 'Error al crear pedido' });
        }
    },

    /**
     * Actualiza los datos de un pedido existente.
     * Bloquea con 400 si la mesa destino está en mantenimiento.
     */
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { cliente, estado, observaciones, ubicacion, cliente_celular, cliente_direccion, mesa_numero } = req.body;

            const pedido = await Pedido.findById(id);
            if (!pedido) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }

            const esDomicilio = DOMICILIO_TIPOS.includes(ubicacion);
            if (esDomicilio && cliente_celular?.trim()) {
                await Cliente.upsert((cliente || pedido.cliente).trim(), cliente_celular.trim(), cliente_direccion || null);
            }

            const MESA_UBI_UPD = ['sala1', 'sala2', 'terraza'];
            const mesaFinalUpd = MESA_UBI_UPD.includes(ubicacion) ? (parseInt(mesa_numero) || null) : null;

            if (mesaFinalUpd) {
                const estadoMesa = await require('./mesasController').getEstadoManualByNumero(mesaFinalUpd);
                if (estadoMesa === 'mantenimiento') {
                    return res.status(400).json({ error: `La mesa ${mesaFinalUpd} está en mantenimiento y no puede recibir pedidos.` });
                }
            }

            const actualizado = await Pedido.update(id, {
                cliente, estado, observaciones, ubicacion,
                cliente_celular: esDomicilio ? (cliente_celular?.trim() || null) : null,
                cliente_direccion: esDomicilio ? (cliente_direccion?.trim() || null) : null,
                mesa_numero: mesaFinalUpd
            });
            if (!actualizado) {
                return res.status(404).json({ error: 'No se pudo actualizar el pedido' });
            }
            res.json({ mensaje: 'Pedido actualizado exitosamente' });
        } catch (error) {
            console.error('Error al actualizar pedido:', error);
            res.status(500).json({ error: 'Error al actualizar pedido' });
        }
    },

    updateEstado: async (req, res) => {
        try {
            const { id } = req.params;
            const { estado } = req.body;

            const ESTADOS_VALIDOS = ['pendiente', 'en_proceso', 'completado', 'cancelado', 'recibido', 'enviado'];
            if (!ESTADOS_VALIDOS.includes(estado)) {
                return res.status(400).json({ error: 'Estado inválido' });
            }

            const pedido = await Pedido.findById(id);
            if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });

            // Reglas para pedidos de domicilio con seguimiento
            if (pedido.numero_seguimiento) {
                const TRANSICIONES = {
                    recibido: ['enviado', 'cancelado'],
                    enviado:  ['completado']
                };
                const permitidos = TRANSICIONES[pedido.estado];
                if (permitidos && !permitidos.includes(estado)) {
                    return res.status(400).json({
                        error: `No puedes cambiar de "${pedido.estado}" a "${estado}" en un pedido de domicilio`
                    });
                }
                // Solo se puede cancelar dentro de los primeros 10 minutos estando en "recibido"
                if (estado === 'cancelado') {
                    if (pedido.estado !== 'recibido') {
                        return res.status(400).json({ error: 'Solo puedes cancelar el pedido cuando está en estado "Recibido"' });
                    }
                    const minutos = Pedido.minutosDesdeCreacion(pedido);
                    if (minutos > 10) {
                        return res.status(400).json({
                            error: `El plazo de 10 minutos para cancelar ha expirado (han pasado ${Math.floor(minutos)} min)`
                        });
                    }
                }
            }

            await Pedido.updateEstado(id, estado);
            res.json({ mensaje: 'Estado del pedido actualizado' });
        } catch (error) {
            console.error('Error al actualizar estado:', error);
            res.status(500).json({ error: 'Error al actualizar estado' });
        }
    },

    delete: async (req, res) => {
        try {
            const { id } = req.params;
            const eliminado = await Pedido.delete(id);
            if (!eliminado) {
                return res.status(404).json({ error: 'Pedido no encontrado' });
            }
            res.json({ mensaje: 'Pedido eliminado exitosamente' });
        } catch (error) {
            console.error('Error al eliminar pedido:', error);
            res.status(500).json({ error: 'Error al eliminar pedido' });
        }
    },

    addDetalle: async (req, res) => {
        try {
            const { id } = req.params;
            const { producto_id, cantidad, observacion } = req.body;

            if (!producto_id || !cantidad) {
                return res.status(400).json({ error: 'Producto y cantidad son requeridos' });
            }

            const producto = await Producto.findById(producto_id);
            if (!producto) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            const detalleId = await Pedido.addDetalle(id, {
                producto_id,
                cantidad: parseInt(cantidad),
                precio_unitario: producto.precio,
                observacion: observacion || null
            });

            const pedidoActualizado = await Pedido.findById(id);
            res.status(201).json({
                mensaje: 'Item agregado al pedido',
                detalle_id: detalleId,
                nuevo_total: pedidoActualizado.total
            });
        } catch (error) {
            console.error('Error al agregar detalle:', error);
            res.status(500).json({ error: 'Error al agregar item al pedido' });
        }
    },

    removeDetalle: async (req, res) => {
        try {
            const { id, detalle_id } = req.params;
            const eliminado = await Pedido.removeDetalle(detalle_id, id);
            if (!eliminado) {
                return res.status(404).json({ error: 'Item no encontrado' });
            }
            const pedidoActualizado = await Pedido.findById(id);
            res.json({
                mensaje: 'Item eliminado del pedido',
                nuevo_total: pedidoActualizado ? pedidoActualizado.total : 0
            });
        } catch (error) {
            console.error('Error al eliminar detalle:', error);
            res.status(500).json({ error: 'Error al eliminar item del pedido' });
        }
    },

    cancelar: async (req, res) => {
        try {
            const { id } = req.params;
            const { motivo_tipo, motivo_descripcion } = req.body;
            const rol         = req.session.rol    || 'mesero';
            const userName    = req.session.nombre || `Usuario #${req.session.userId}`;
            const ip          = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '';

            // Motivo obligatorio y de la lista predefinida
            if (!motivo_tipo) {
                return res.status(400).json({ error: 'El motivo de cancelación es obligatorio' });
            }
            if (!MOTIVOS_CANCELACION_VALIDOS.includes(motivo_tipo)) {
                return res.status(400).json({ error: 'Motivo de cancelación no válido' });
            }

            const pedido = await Pedido.findById(id);
            if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
            if (pedido.estado === 'cancelado') {
                return res.status(400).json({ error: 'El pedido ya está cancelado' });
            }

            const esAdmin  = ['administrador', 'superadmin'].includes(rol);
            const esCajero = rol === 'cajero';
            const minutos  = Pedido.minutosDesdeCreacion(pedido);

            if (esAdmin) {
                // Administrador: puede cancelar cualquier pedido en cualquier estado
            } else if (esCajero) {
                // Cajero: puede cancelar estados activos
                const cancelablesParaCajero = ['pendiente', 'en_proceso', 'recibido', 'enviado'];
                if (!cancelablesParaCajero.includes(pedido.estado)) {
                    return res.status(400).json({
                        error: `No se puede cancelar un pedido en estado "${pedido.estado}"`
                    });
                }
            } else {
                // Mesero / otros: ventana de 10 minutos y solo desde pendiente o en_proceso
                if (!['pendiente', 'en_proceso'].includes(pedido.estado)) {
                    return res.status(400).json({
                        error: 'Solo puedes cancelar pedidos en estado "Pendiente" o "En proceso"'
                    });
                }
                if (minutos > 10) {
                    return res.status(400).json({
                        error: `El plazo de 10 minutos para cancelar ha expirado (llevan ${Math.floor(minutos)} min)`
                    });
                }
            }

            const actor = `${userName} (${rol})`;
            await Pedido.cancelar(id, {
                motivo: motivo_tipo,
                descripcion: motivo_descripcion || null,
                actor
            });

            // Registrar en auditoría (acción crítica)
            const descAudit = [
                `Pedido #${id} cancelado por ${actor}.`,
                `Motivo: ${motivo_tipo}`,
                motivo_descripcion ? `Descripción: ${motivo_descripcion}` : null,
                `Estado anterior: ${pedido.estado}`,
                `Cliente: ${pedido.cliente}`
            ].filter(Boolean).join(' | ');

            await Auditoria.registrar({
                usuario_id:     req.session.userId,
                usuario_nombre: userName,
                usuario_rol:    rol,
                accion:         'CANCELAR_PEDIDO',
                modulo:         'pedidos',
                descripcion:    descAudit,
                ip,
                es_critica:     1
            });

            res.json({ mensaje: 'Pedido cancelado exitosamente' });
        } catch (error) {
            console.error('Error al cancelar pedido:', error);
            res.status(500).json({ error: 'Error al cancelar el pedido' });
        }
    }
};

module.exports = pedidoController;
