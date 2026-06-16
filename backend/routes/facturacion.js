const express = require('express');
const router = express.Router();
const facturacionController = require('../controllers/facturacionController');
const { requireRole } = require('../middlewares/auth');

// Facturación: admin y cajero
router.get('/',              requireRole('administrador', 'cajero'), facturacionController.getAll);
router.get('/stats',         requireRole('administrador', 'cajero'), facturacionController.getStats);
router.get('/:id',           requireRole('administrador', 'cajero'), facturacionController.getById);
router.post('/',             requireRole('administrador', 'cajero'), facturacionController.create);
router.patch('/:id/estado',  requireRole('administrador', 'cajero'), facturacionController.updateEstado);
// Cobrar una factura pendiente (admin y cajero)
router.post('/:id/cobrar',   requireRole('administrador', 'cajero'), facturacionController.cobrar);
// Las facturas NO se pueden eliminar (sin ruta DELETE)

module.exports = router;
