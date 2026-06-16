const Auditoria = require('../models/Auditoria');

const auditoriaController = {
    getAll: async (req, res) => {
        try {
            const { page, usuario_id, modulo, accion, fecha_inicio, fecha_fin, solo_criticas } = req.query;
            const result = await Auditoria.findAll({
                page: page || 1,
                limit: 50,
                usuario_id: usuario_id || null,
                modulo:     modulo     || null,
                accion:     accion     || null,
                fecha_inicio: fecha_inicio || null,
                fecha_fin:    fecha_fin    || null,
                solo_criticas: solo_criticas === 'true' || solo_criticas === '1'
            });
            res.json(result);
        } catch (error) {
            console.error('Error obteniendo auditoría:', error);
            res.status(500).json({ error: 'Error al obtener el historial de auditoría' });
        }
    },

    getByUsuario: async (req, res) => {
        try {
            const { id } = req.params;
            const { page } = req.query;
            const result = await Auditoria.findByUsuario(id, { page: page || 1 });
            res.json(result);
        } catch (error) {
            console.error('Error obteniendo auditoría de usuario:', error);
            res.status(500).json({ error: 'Error al obtener el historial del usuario' });
        }
    },

    getModulos: async (req, res) => {
        try {
            const modulos = await Auditoria.getModulos();
            res.json(modulos);
        } catch (error) {
            console.error('Error obteniendo módulos:', error);
            res.status(500).json({ error: 'Error al obtener los módulos' });
        }
    }
};

module.exports = auditoriaController;
