const Producto = require('../models/Producto');
const validator = require('../middlewares/validator');

const productoController = {
    getAll: async (req, res) => {
        try {
            const soloActivos = req.query.activo === '1';
            const productos = await Producto.findAll({ soloActivos });
            res.json(productos);
        } catch (error) {
            console.error('Error al obtener productos:', error);
            res.status(500).json({ error: 'Error al obtener productos' });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const producto = await Producto.findById(id);
            if (!producto) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }
            res.json(producto);
        } catch (error) {
            console.error('Error al obtener producto:', error);
            res.status(500).json({ error: 'Error al obtener producto' });
        }
    },

    create: async (req, res) => {
        try {
            const { nombre, descripcion, precio, stock, imagen, categoria } = req.body;

            const missing = validator.validateRequired({ nombre, precio });
            if (missing.length > 0) {
                return res.status(400).json({ error: `Faltan campos requeridos: ${missing.join(', ')}` });
            }

            const productoId = await Producto.create({
                nombre: validator.sanitizeInput(nombre),
                descripcion: validator.sanitizeInput(descripcion || ''),
                precio: parseFloat(precio),
                stock: parseInt(stock) || 0,
                imagen: validator.sanitizeInput(imagen || ''),
                categoria: validator.sanitizeInput(categoria || '')
            });

            res.status(201).json({
                mensaje: 'Producto creado exitosamente',
                id: productoId
            });
        } catch (error) {
            console.error('Error al crear producto:', error);
            res.status(500).json({ error: 'Error al crear producto' });
        }
    },

    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, descripcion, precio, stock, imagen, categoria } = req.body;

            const actualizado = await Producto.update(id, {
                nombre: validator.sanitizeInput(nombre),
                descripcion: validator.sanitizeInput(descripcion),
                precio: parseFloat(precio),
                stock: parseInt(stock),
                imagen: validator.sanitizeInput(imagen),
                categoria: validator.sanitizeInput(categoria)
            });

            if (!actualizado) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }

            res.json({ mensaje: 'Producto actualizado exitosamente' });
        } catch (error) {
            console.error('Error al actualizar producto:', error);
            res.status(500).json({ error: 'Error al actualizar producto' });
        }
    },

    delete: async (req, res) => {
        try {
            const { id } = req.params;
            const eliminado = await Producto.delete(id);
            if (!eliminado) {
                return res.status(404).json({ error: 'Producto no encontrado' });
            }
            res.json({ mensaje: 'Producto eliminado exitosamente' });
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            res.status(500).json({ error: 'Error al eliminar producto' });
        }
    },

    toggleActivo: async (req, res) => {
        try {
            const { id } = req.params;
            const { activo } = req.body;
            if (activo === undefined) return res.status(400).json({ error: 'El campo activo es requerido' });
            const producto = await Producto.findById(id);
            if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
            await Producto.toggleActivo(id, activo);
            const estado = activo ? 'activado' : 'desactivado';
            res.json({ mensaje: `Producto ${estado} exitosamente` });
        } catch (error) {
            console.error('Error al cambiar estado del producto:', error);
            res.status(500).json({ error: 'Error al cambiar estado del producto' });
        }
    },

    getLowStock: async (req, res) => {
        try {
            const threshold = req.query.threshold || 10;
            const productos = await Producto.getLowStock(parseInt(threshold));
            res.json(productos);
        } catch (error) {
            console.error('Error al obtener productos con bajo stock:', error);
            res.status(500).json({ error: 'Error al obtener productos con bajo stock' });
        }
    }
};

module.exports = productoController;
