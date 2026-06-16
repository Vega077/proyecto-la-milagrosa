const express = require('express');
const router  = express.Router();
const { authMiddleware, requireRole } = require('../middlewares/auth');
const proveedorController = require('../controllers/proveedorController');

router.get('/',             authMiddleware,                 proveedorController.getAll);
router.get('/:id',          authMiddleware,                 proveedorController.getById);
router.post('/',            requireRole('administrador'),   proveedorController.create);
router.put('/:id',          requireRole('administrador'),   proveedorController.update);
router.patch('/:id/activo', requireRole('administrador'),   proveedorController.toggleActivo);
router.delete('/:id',       requireRole('administrador'),   proveedorController.delete);

module.exports = router;
