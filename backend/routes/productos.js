const express = require('express');
const router = express.Router();
const productoController = require('../controllers/productoController');
const { authMiddleware, requireRole } = require('../middlewares/auth');

// Todos los roles autenticados pueden consultar productos
router.get('/',          authMiddleware, productoController.getAll);
router.get('/low-stock', authMiddleware, productoController.getLowStock);
router.get('/:id',       authMiddleware, productoController.getById);
// Solo administrador puede crear, editar, activar/desactivar o eliminar productos
router.post('/',             requireRole('administrador'), productoController.create);
router.put('/:id',           requireRole('administrador'), productoController.update);
router.patch('/:id/activo',  requireRole('administrador'), productoController.toggleActivo);
router.delete('/:id',        requireRole('administrador'), productoController.delete);

module.exports = router;
