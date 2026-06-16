const express = require('express');
const router = express.Router();
const estadisticasController = require('../controllers/estadisticasController');
const { requireRole } = require('../middlewares/auth');

// Estadísticas: admin y cajero
router.get('/resumen',    requireRole('administrador', 'cajero'), estadisticasController.getResumen);
router.get('/prediccion', requireRole('administrador', 'cajero'), estadisticasController.getPrediccion);

module.exports = router;
