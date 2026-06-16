const express    = require('express');
const router     = express.Router();
const { authMiddleware, requireRole } = require('../middlewares/auth');
const mesasController = require('../controllers/mesasController');

const canManage = requireRole('administrador', 'mesero', 'cajero');

router.get('/estado',              authMiddleware,            mesasController.getEstado);
router.put('/:numero/estado',      authMiddleware, canManage, mesasController.setEstado);
router.delete('/:numero/estado',   authMiddleware, canManage, mesasController.clearEstado);

module.exports = router;
