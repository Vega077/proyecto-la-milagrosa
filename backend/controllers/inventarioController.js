const Inventario   = require('../models/Inventario');
const MateriaPrima = require('../models/MateriaPrima');
const LoteEntrada  = require('../models/LoteEntrada');

const MOTIVOS_SALIDA = ['consumo', 'merma', 'vencimiento', 'devolucion', 'ajuste', 'otro'];

const inventarioController = {
    getAll: async (req, res) => {
        try {
            res.json(await Inventario.findAll());
        } catch (error) {
            console.error('Error al obtener inventario:', error);
            res.status(500).json({ error: 'Error al obtener movimientos de inventario' });
        }
    },

    getStock: async (req, res) => {
        try {
            res.json(await Inventario.getStock());
        } catch (error) {
            console.error('Error al obtener stock:', error);
            res.status(500).json({ error: 'Error al obtener stock de inventario' });
        }
    },

    getById: async (req, res) => {
        try {
            const movimiento = await Inventario.findById(req.params.id);
            if (!movimiento) return res.status(404).json({ error: 'Movimiento no encontrado' });
            res.json(movimiento);
        } catch (error) {
            res.status(500).json({ error: 'Error al obtener movimiento' });
        }
    },

    getVencimientos: async (req, res) => {
        try {
            const dias = parseInt(req.query.dias) || 14;
            res.json(await Inventario.getVencimientos(dias));
        } catch (error) {
            console.error('Error al obtener vencimientos:', error);
            res.status(500).json({ error: 'Error al obtener alertas de vencimiento' });
        }
    },

    // ── Entrada de compra (múltiples ingredientes, una sola operación) ──
    createEntrada: async (req, res) => {
        try {
            const { proveedor_id, notas, items } = req.body;

            if (!Array.isArray(items) || !items.length) {
                return res.status(400).json({ error: 'Debes agregar al menos un ingrediente' });
            }
            for (const item of items) {
                if (!item.nombre_material?.trim()) {
                    return res.status(400).json({ error: 'Todos los ingredientes deben tener nombre' });
                }
                if (!item.cantidad || parseFloat(item.cantidad) <= 0) {
                    return res.status(400).json({ error: `Cantidad inválida para "${item.nombre_material}"` });
                }
                if (item.costo_unitario != null && parseFloat(item.costo_unitario) < 0) {
                    return res.status(400).json({ error: 'El costo unitario no puede ser negativo' });
                }
            }

            // Costo total de la entrada
            const costo_total = items.reduce((s, i) =>
                s + parseFloat(i.cantidad) * parseFloat(i.costo_unitario || 0), 0);

            // Crear cabecera del lote
            const lote_id = await LoteEntrada.create({
                proveedor_id: proveedor_id ? parseInt(proveedor_id) : null,
                usuario_id: req.session.userId,
                costo_total,
                notas: notas?.trim() || null
            });

            // Insertar cada ítem como movimiento de inventario (atómico en orden)
            for (const item of items) {
                const materia_prima_id = await MateriaPrima.findOrCreate(
                    item.nombre_material.trim(),
                    item.unidad || 'unidades'
                );
                const costoU = parseFloat(item.costo_unitario) || 0;
                const cant   = parseFloat(item.cantidad);
                await Inventario.create({
                    materia_prima_id,
                    cantidad:           cant,
                    tipo_movimiento:    'entrada',
                    descripcion:        notas?.trim() || null,
                    usuario_id:         req.session.userId,
                    proveedor_id:       proveedor_id ? parseInt(proveedor_id) : null,
                    lote_id,
                    costo_unitario:     costoU,
                    impacto_economico:  cant * costoU,
                    fecha_vencimiento:  item.fecha_vencimiento || null,
                    motivo_tipo:        null
                });
            }

            res.status(201).json({
                mensaje: `Entrada registrada: ${items.length} ingrediente(s), costo total ${costo_total.toFixed(2)}`,
                lote_id,
                costo_total
            });
        } catch (error) {
            console.error('Error al registrar entrada:', error);
            res.status(500).json({ error: 'Error al registrar la entrada de compra' });
        }
    },

    // ── Salida manual (requiere tipo y motivo, múltiples ítems) ──
    createSalida: async (req, res) => {
        try {
            const { motivo_tipo, descripcion, items } = req.body;

            if (!MOTIVOS_SALIDA.includes(motivo_tipo)) {
                return res.status(400).json({ error: `Tipo de salida inválido. Válidos: ${MOTIVOS_SALIDA.join(', ')}` });
            }
            if (!descripcion?.trim()) {
                return res.status(400).json({ error: 'El motivo detallado de la salida es requerido' });
            }
            if (!Array.isArray(items) || !items.length) {
                return res.status(400).json({ error: 'Debes agregar al menos un ingrediente' });
            }
            for (const item of items) {
                if (!item.nombre_material?.trim() && !item.materia_prima_id) {
                    return res.status(400).json({ error: 'Cada ítem debe tener material identificado' });
                }
                if (!item.cantidad || parseFloat(item.cantidad) <= 0) {
                    return res.status(400).json({ error: 'Cantidad debe ser mayor a 0' });
                }
            }

            for (const item of items) {
                const materia_prima_id = item.materia_prima_id
                    ? parseInt(item.materia_prima_id)
                    : await MateriaPrima.findOrCreate(item.nombre_material.trim(), item.unidad || 'unidades');

                // Impacto económico con precio promedio de compra
                const precioPromedio = await Inventario.getPrecioPromedio(materia_prima_id);
                const cant           = parseFloat(item.cantidad);

                await Inventario.create({
                    materia_prima_id,
                    cantidad:           cant,
                    tipo_movimiento:    'salida',
                    descripcion:        descripcion.trim(),
                    usuario_id:         req.session.userId,
                    proveedor_id:       null,
                    lote_id:            null,
                    costo_unitario:     precioPromedio || null,
                    impacto_economico:  precioPromedio ? cant * precioPromedio : null,
                    fecha_vencimiento:  null,
                    motivo_tipo
                });
            }

            res.status(201).json({ mensaje: `Salida registrada: ${items.length} ingrediente(s)` });
        } catch (error) {
            console.error('Error al registrar salida:', error);
            res.status(500).json({ error: 'Error al registrar la salida manual' });
        }
    },

    getLowStock: async (req, res) => {
        try {
            const threshold = req.query.threshold || 10;
            res.json(await Inventario.getLowStock(parseInt(threshold)));
        } catch (error) {
            res.status(500).json({ error: 'Error al obtener productos con bajo stock' });
        }
    }
    // DELETE eliminado — historial es inmutable
};

module.exports = inventarioController;
