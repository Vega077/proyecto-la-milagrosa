const express = require('express');
const router = express.Router();
const empleadoController = require('../controllers/empleadoController');
const { requireRole } = require('../middlewares/auth');

router.get('/',                        requireRole('administrador'), empleadoController.getAll);
router.get('/:id',                     requireRole('administrador'), empleadoController.getById);
router.get('/usuario/:usuario_id',     requireRole('administrador'), empleadoController.getByUsuario);
router.post('/',                       requireRole('administrador'), empleadoController.create);
router.put('/:id',                     requireRole('administrador'), empleadoController.update);
router.patch('/:id/estado',            requireRole('administrador'), empleadoController.cambiarEstado);
router.get('/:id/historial',           requireRole('administrador'), empleadoController.getHistorial);
router.delete('/:id',                  requireRole('administrador'), empleadoController.delete);

module.exports = router;
