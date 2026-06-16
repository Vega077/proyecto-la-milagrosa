const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/materiaPrimaController');
const { authMiddleware, requireRole } = require('../middlewares/auth');

// Todos pueden consultar materias primas
router.get('/search', authMiddleware, ctrl.search);
router.get('/',       authMiddleware, ctrl.getAll);
// Solo admin puede ajustar el stock mínimo
router.patch('/:id/stock-minimo', requireRole('administrador'), ctrl.updateStockMinimo);

module.exports = router;
