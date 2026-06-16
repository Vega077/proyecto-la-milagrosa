const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');
const { requireRole, requireRoleOrSelf } = require('../middlewares/auth');

// Solo administrador puede listar, ver, crear y eliminar usuarios
router.get('/',       requireRole('administrador'), usuarioController.getAll);
router.get('/:id',    requireRoleOrSelf('administrador'), usuarioController.getById);
router.post('/',      requireRole('administrador'), usuarioController.create);
router.put('/:id',    requireRoleOrSelf('administrador'), usuarioController.update);
router.delete('/:id', requireRole('administrador'), usuarioController.delete);

// Cada usuario puede editar su propio perfil personal y cambiar su contraseña
router.patch('/:id/perfil',    requireRoleOrSelf('administrador'), usuarioController.updatePerfil);
router.patch('/:id/password',  requireRoleOrSelf('administrador'), usuarioController.cambiarPassword);

module.exports = router;
