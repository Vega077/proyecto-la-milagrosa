const express = require('express');
const router = express.Router();
const auditoriaController = require('../controllers/auditoriaController');
const { requireRole, requireRoleOrSelf } = require('../middlewares/auth');

router.get('/',              requireRole('administrador'), auditoriaController.getAll);
router.get('/modulos',       requireRole('administrador'), auditoriaController.getModulos);
router.get('/usuario/:id',   requireRoleOrSelf('administrador'), auditoriaController.getByUsuario);

module.exports = router;
