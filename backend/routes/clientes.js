const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middlewares/auth');
const clienteController  = require('../controllers/clienteController');

router.use(authMiddleware);

router.get('/buscar', clienteController.buscar);
router.get('/',       clienteController.getAll);
router.post('/',      clienteController.create);
router.put('/:id',    clienteController.update);

module.exports = router;
