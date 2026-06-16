const Cliente = require('../models/Cliente');

const clienteController = {
    buscar: async (req, res) => {
        try {
            const { celular } = req.query;
            if (!celular) return res.status(400).json({ error: 'El celular es requerido' });
            const cliente = await Cliente.findByCelular(celular.trim());
            if (!cliente) return res.status(404).json({ error: 'Cliente no encontrado' });
            res.json(cliente);
        } catch (err) {
            console.error('Error buscando cliente:', err);
            res.status(500).json({ error: 'Error al buscar cliente' });
        }
    },

    getAll: async (req, res) => {
        try {
            res.json(await Cliente.findAll());
        } catch (err) {
            res.status(500).json({ error: 'Error al obtener clientes' });
        }
    },

    create: async (req, res) => {
        try {
            const { nombre, celular, direccion } = req.body;
            if (!nombre?.trim()) return res.status(400).json({ error: 'El nombre es requerido' });
            if (!celular?.trim()) return res.status(400).json({ error: 'El celular es requerido' });
            if (nombre.trim().length > 60) return res.status(400).json({ error: 'El nombre no puede superar 60 caracteres' });
            const existing = await Cliente.findByCelular(celular.trim());
            if (existing) return res.status(409).json({ error: 'Ya existe un cliente con ese celular', cliente: existing });
            const id = await Cliente.create({ nombre, celular, direccion });
            res.status(201).json({ mensaje: 'Cliente registrado', id });
        } catch (err) {
            console.error('Error creando cliente:', err);
            res.status(500).json({ error: 'Error al registrar cliente' });
        }
    },

    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, direccion } = req.body;
            if (!nombre?.trim()) return res.status(400).json({ error: 'El nombre es requerido' });
            await Cliente.update(id, { nombre, direccion });
            res.json({ mensaje: 'Cliente actualizado' });
        } catch (err) {
            res.status(500).json({ error: 'Error al actualizar cliente' });
        }
    }
};

module.exports = clienteController;
