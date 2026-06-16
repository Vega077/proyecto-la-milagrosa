const MateriaPrima = require('../models/MateriaPrima');

const materiaPrimaController = {
    getAll: async (req, res) => {
        try {
            res.json(await MateriaPrima.findAll());
        } catch (e) {
            res.status(500).json({ error: 'Error al obtener materias primas' });
        }
    },

    search: async (req, res) => {
        try {
            const { q } = req.query;
            if (!q || q.trim().length === 0) return res.json([]);
            res.json(await MateriaPrima.search(q.trim()));
        } catch (e) {
            res.status(500).json({ error: 'Error en búsqueda' });
        }
    },

    updateStockMinimo: async (req, res) => {
        try {
            const { stock_minimo } = req.body;
            const valor = parseFloat(stock_minimo);
            if (isNaN(valor) || valor < 0) {
                return res.status(400).json({ error: 'Valor de stock mínimo inválido' });
            }
            await MateriaPrima.updateStockMinimo(req.params.id, valor);
            res.json({ mensaje: 'Stock mínimo actualizado' });
        } catch (e) {
            console.error('Error al actualizar stock mínimo:', e);
            res.status(500).json({ error: 'Error al actualizar stock mínimo' });
        }
    }
};

module.exports = materiaPrimaController;
