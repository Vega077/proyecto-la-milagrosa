const Proveedor = require('../models/Proveedor');

const proveedorController = {
    getAll: async (req, res) => {
        try {
            const soloActivos = req.query.activo === '1';
            const list = soloActivos ? await Proveedor.findAllActivos() : await Proveedor.findAll();
            res.json(list);
        } catch (err) {
            console.error('Error al obtener proveedores:', err);
            res.status(500).json({ error: 'Error al obtener proveedores' });
        }
    },

    getById: async (req, res) => {
        try {
            const p = await Proveedor.findById(req.params.id);
            if (!p) return res.status(404).json({ error: 'Proveedor no encontrado' });
            res.json(p);
        } catch (err) {
            res.status(500).json({ error: 'Error al obtener proveedor' });
        }
    },

    create: async (req, res) => {
        try {
            const { nombre, celular, correo, productos_ofrecidos } = req.body;
            if (!nombre?.trim()) return res.status(400).json({ error: 'El nombre es requerido' });
            if (!celular?.trim()) return res.status(400).json({ error: 'El celular es requerido' });
            if (nombre.trim().length > 100) return res.status(400).json({ error: 'El nombre no puede superar 100 caracteres' });

            const existeCelular = await Proveedor.findByCelular(celular.trim());
            if (existeCelular) return res.status(409).json({ error: 'Ya existe un proveedor con ese número de celular' });

            if (correo?.trim()) {
                const existeCorreo = await Proveedor.findByCorreo(correo.trim());
                if (existeCorreo) return res.status(409).json({ error: 'Ya existe un proveedor con ese correo electrónico' });
            }

            const id = await Proveedor.create({ nombre, celular, correo, productos_ofrecidos });
            res.status(201).json({ mensaje: 'Proveedor registrado exitosamente', id });
        } catch (err) {
            console.error('Error al crear proveedor:', err);
            res.status(500).json({ error: 'Error al registrar proveedor' });
        }
    },

    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, celular, correo, productos_ofrecidos } = req.body;
            if (!nombre?.trim()) return res.status(400).json({ error: 'El nombre es requerido' });
            if (!celular?.trim()) return res.status(400).json({ error: 'El celular es requerido' });

            const existeCelular = await Proveedor.findByCelular(celular.trim());
            if (existeCelular && existeCelular.id != id) return res.status(409).json({ error: 'Ese celular ya está registrado en otro proveedor' });

            if (correo?.trim()) {
                const existeCorreo = await Proveedor.findByCorreo(correo.trim());
                if (existeCorreo && existeCorreo.id != id) return res.status(409).json({ error: 'Ese correo ya está registrado en otro proveedor' });
            }

            const ok = await Proveedor.update(id, { nombre, celular, correo, productos_ofrecidos });
            if (!ok) return res.status(404).json({ error: 'Proveedor no encontrado' });
            res.json({ mensaje: 'Proveedor actualizado exitosamente' });
        } catch (err) {
            console.error('Error al actualizar proveedor:', err);
            res.status(500).json({ error: 'Error al actualizar proveedor' });
        }
    },

    toggleActivo: async (req, res) => {
        try {
            const { id } = req.params;
            const { activo } = req.body;
            if (activo === undefined) return res.status(400).json({ error: 'El campo activo es requerido' });
            const ok = await Proveedor.toggleActivo(id, activo);
            if (!ok) return res.status(404).json({ error: 'Proveedor no encontrado' });
            res.json({ mensaje: `Proveedor ${activo ? 'activado' : 'desactivado'} exitosamente` });
        } catch (err) {
            res.status(500).json({ error: 'Error al cambiar estado del proveedor' });
        }
    },

    delete: async (req, res) => {
        try {
            const ok = await Proveedor.delete(req.params.id);
            if (!ok) return res.status(404).json({ error: 'Proveedor no encontrado' });
            res.json({ mensaje: 'Proveedor eliminado exitosamente' });
        } catch (err) {
            console.error('Error al eliminar proveedor:', err);
            res.status(500).json({ error: 'Error al eliminar proveedor' });
        }
    }
};

module.exports = proveedorController;
