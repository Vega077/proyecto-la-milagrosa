const express = require('express');
const router = express.Router();
const ventaController = require('../controllers/ventaController');
const { requireRole } = require('../middlewares/auth');

// Ventas: admin y cajero
router.get('/',       requireRole('administrador', 'cajero'), ventaController.getAll);
router.get('/stats',  requireRole('administrador', 'cajero'), ventaController.getStats);
router.get('/:id',    requireRole('administrador', 'cajero'), ventaController.getById);
router.post('/',      requireRole('administrador', 'cajero'), ventaController.create);
router.put('/:id',    requireRole('administrador', 'cajero'), ventaController.update);
// Eliminar venta: solo admin
router.delete('/:id', requireRole('administrador'), ventaController.delete);

module.exports = router;
