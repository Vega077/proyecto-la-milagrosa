const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middlewares/auth');
const cocinaController   = require('../controllers/cocinaController');

router.get('/',                              authMiddleware, cocinaController.getOrders);
router.patch('/items/:detalle_id/listo',     authMiddleware, cocinaController.marcarListo);
router.patch('/items/:detalle_id/no-listo',  authMiddleware, cocinaController.marcarNoListo);

module.exports = router;
