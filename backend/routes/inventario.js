const express = require('express');
const router = express.Router();
const inventarioController = require('../controllers/inventarioController');
const { authMiddleware, requireRole } = require('../middlewares/auth');

const ROL_ENTRADA = requireRole('administrador', 'armador', 'carnes', 'papas');

// Consultas — todos los autenticados
router.get('/',              authMiddleware, inventarioController.getAll);
router.get('/stock',         authMiddleware, inventarioController.getStock);
router.get('/vencimientos',  authMiddleware, inventarioController.getVencimientos);
router.get('/low-stock',     authMiddleware, inventarioController.getLowStock);
router.get('/:id',           authMiddleware, inventarioController.getById);

// Registros — roles con acceso a cocina / bodega
router.post('/entrada',  ROL_ENTRADA, inventarioController.createEntrada);
router.post('/salida',   ROL_ENTRADA, inventarioController.createSalida);

// DELETE eliminado — historial de movimientos es inmutable

module.exports = router;
