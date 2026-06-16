const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const sessionConfig = require('./middlewares/session');
const auditoriaMiddleware = require('./middlewares/auditoria');
const ResetToken = require('./models/ResetToken');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(sessionConfig);
app.use(auditoriaMiddleware);

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// Rutas API
app.use('/api/auth', require('./routes/auth'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/productos', require('./routes/productos'));
app.use('/api/inventario', require('./routes/inventario'));
app.use('/api/materias-primas', require('./routes/materiasPrimas'));
app.use('/api/pedidos', require('./routes/pedidos'));
app.use('/api/ventas', require('./routes/ventas'));
app.use('/api/facturacion', require('./routes/facturacion'));
app.use('/api/estadisticas', require('./routes/estadisticas'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/auditoria', require('./routes/auditoria'));
app.use('/api/empleados', require('./routes/empleados'));
app.use('/api/clientes',     require('./routes/clientes'));
app.use('/api/cocina',       require('./routes/cocina'));
app.use('/api/mesas',        require('./routes/mesas'));
app.use('/api/proveedores',  require('./routes/proveedores'));
app.use('/api/chatbot',      require('./routes/chatbot'));

// Rutas frontend
app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../frontend/index.html')));
app.get('/login', (req, res) => res.sendFile(path.join(__dirname, '../frontend/login.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(__dirname, '../frontend/dashboard.html')));
app.get('/reset-password', (req, res) => res.sendFile(path.join(__dirname, '../frontend/reset-password.html')));

// Manejo de errores
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Algo salió mal en el servidor' });
});

app.listen(PORT, async () => {
    // Asegurar tabla de tokens de recuperación
    try { await ResetToken.ensureTable(); } catch (e) { console.error('Error creando tabla reset tokens:', e.message); }
    try { await require('./models/Usuario').ensureProfileColumns(); } catch (e) { console.error('Error migrando columnas perfil:', e.message); }
    try { await require('./models/Usuario').ensureRolEnum(); } catch (e) { console.error('Error migrando enum rol:', e.message); }
    try { await require('./models/Usuario').ensureDefaultSuperAdmin(); } catch (e) { console.error('Error creando super admin:', e.message); }
    try { await require('./models/Auditoria').ensureTable(); } catch (e) { console.error('Error creando tabla auditoría:', e.message); }
    try { await require('./models/Empleado').ensureTables(); } catch (e) { console.error('Error creando tablas empleados:', e.message); }
    try { await require('./models/Empleado').ensureBloqueadoColumn(); } catch (e) { console.error('Error migrando columna bloqueado:', e.message); }
    try { await require('./models/Producto').ensureActivoColumn(); } catch (e) { console.error('Error migrando columna activo productos:', e.message); }
    try { await require('./models/Proveedor').ensureTable(); } catch (e) { console.error('Error creando tabla proveedores:', e.message); }
    try { await require('./models/Inventario').ensureProveedorColumn(); } catch (e) { console.error('Error migrando columna proveedor_id inventario:', e.message); }
    try { await require('./models/LoteEntrada').ensureTable(); } catch (e) { console.error('Error creando tabla lotes_entrada:', e.message); }
    try { await require('./models/Inventario').ensureLoteColumns(); } catch (e) { console.error('Error migrando columnas lote inventario:', e.message); }
    try { await require('./models/Pedido').ensureEntregaColumn(); } catch (e) { console.error('Error migrando columna numero_seguimiento:', e.message); }
    try { await require('./models/Pedido').ensureListoColumns(); } catch (e) { console.error('Error migrando columnas listo en detalles_pedido:', e.message); }
    try { await require('./models/Cliente').ensureTable(); } catch (e) { console.error('Error creando tabla clientes:', e.message); }
    try { await require('./models/Pedido').ensureClienteColumns(); } catch (e) { console.error('Error migrando columnas pedido-cliente:', e.message); }
    try { await require('./models/Pedido').ensureCancelacionColumns(); } catch (e) { console.error('Error migrando columnas cancelación pedido:', e.message); }
    try { await require('./models/Pedido').ensureMesaColumn(); } catch (e) { console.error('Error migrando columna mesa_numero:', e.message); }
    try { await require('./models/Pedido').ensureObservacionDetalleColumn(); } catch (e) { console.error('Error migrando columna observacion en detalles_pedido:', e.message); }
    try { await require('./controllers/mesasController').ensureTable(); } catch (e) { console.error('Error creando tabla mesa_estados_manual:', e.message); }

    await require('./utils/email').verifyEmailConnection();

    console.log('=================================');
    console.log('La Milagrosa - Servidor iniciado');
    console.log('=================================');
    console.log(`Servidor: http://localhost:${PORT}`);
    console.log(`Login:    http://localhost:${PORT}/login`);
    console.log(`Dashboard:http://localhost:${PORT}/dashboard`);
    console.log('=================================');
});

module.exports = app;
