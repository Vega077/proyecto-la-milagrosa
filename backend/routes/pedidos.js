const express = require('express');
const router = express.Router();
const pedidoController = require('../controllers/pedidoController');
const { authMiddleware, requireRole } = require('../middlewares/auth');

// Todos los roles pueden consultar pedidos
router.get('/',    authMiddleware, pedidoController.getAll);
router.get('/:id', authMiddleware, pedidoController.getById);
// Crear/editar pedido: admin, cajero, mesero
router.post('/',   requireRole('administrador', 'cajero', 'mesero'), pedidoController.create);
router.put('/:id', requireRole('administrador', 'cajero', 'mesero'), pedidoController.update);
// Cambiar estado: todos los roles (cocina actualiza a "en_proceso")
router.patch('/:id/estado', authMiddleware, pedidoController.updateEstado);
// Eliminar: admin y cajero
router.delete('/:id', requireRole('administrador', 'cajero'), pedidoController.delete);
// Cancelar pedido: todos los roles autenticados (la validación de tiempo/estado está en el controller)
router.post('/:id/cancelar', authMiddleware, pedidoController.cancelar);
// Gestión de ítems: admin, cajero, mesero
router.post('/:id/items',              requireRole('administrador', 'cajero', 'mesero'), pedidoController.addDetalle);
router.delete('/:id/items/:detalle_id', requireRole('administrador', 'cajero', 'mesero'), pedidoController.removeDetalle);

module.exports = router;
