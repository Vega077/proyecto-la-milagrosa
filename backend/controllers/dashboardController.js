const Venta = require('../models/Venta');
const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');

const dashboardController = {
    getStats: async (req, res) => {
        try {
            // Ventas de hoy
            const ventasHoy = await Venta.getTodaySales();
            const totalHoy = await Venta.getTotalToday();

            // Pedidos de hoy
            const pedidosHoy = await Pedido.getTodayOrders();

            // Productos con bajo stock
            const productosBajoStock = await Producto.getLowStock(10);

            // Total productos
            const todosProductos = await Producto.findAll();

            res.json({
                ventasHoy: ventasHoy.length,
                totalVentasHoy: totalHoy,
                pedidosHoy: pedidosHoy.length,
                productosBajoStock: productosBajoStock.length,
                totalProductos: todosProductos.length,
                productosBajoStockList: productosBajoStock
            });
        } catch (error) {
            console.error('Error al obtener estadísticas:', error);
            res.status(500).json({ error: 'Error al obtener estadísticas' });
        }
    }
};

module.exports = dashboardController;
