const Auditoria = require('../models/Auditoria');

// Map HTTP method + route prefix → (accion, modulo, es_critica)
const ROUTE_MAP = [
    { method: 'POST',   prefix: '/api/auth/login',          accion: 'LOGIN',              modulo: 'Auth',       critica: false },
    { method: 'POST',   prefix: '/api/auth/logout',         accion: 'LOGOUT',             modulo: 'Auth',       critica: false },
    { method: 'POST',   prefix: '/api/auth/forgot',         accion: 'SOLICITUD_RESET',    modulo: 'Auth',       critica: false },
    { method: 'POST',   prefix: '/api/auth/reset',          accion: 'RESET_PASSWORD',     modulo: 'Auth',       critica: true  },
    { method: 'POST',   prefix: '/api/usuarios',            accion: 'CREAR_USUARIO',      modulo: 'Usuarios',   critica: false },
    { method: 'PUT',    prefix: '/api/usuarios',            accion: 'EDITAR_USUARIO',     modulo: 'Usuarios',   critica: false },
    { method: 'DELETE', prefix: '/api/usuarios',            accion: 'ELIMINAR_USUARIO',   modulo: 'Usuarios',   critica: true  },
    { method: 'PATCH',  prefix: '/api/usuarios',            accion: 'ACTUALIZAR_PERFIL',  modulo: 'Usuarios',   critica: false },
    { method: 'POST',   prefix: '/api/productos',           accion: 'CREAR_PRODUCTO',     modulo: 'Productos',  critica: false },
    { method: 'PUT',    prefix: '/api/productos',           accion: 'EDITAR_PRODUCTO',    modulo: 'Productos',  critica: false },
    { method: 'DELETE', prefix: '/api/productos',           accion: 'ELIMINAR_PRODUCTO',  modulo: 'Productos',  critica: true  },
    { method: 'POST',   prefix: '/api/pedidos',             accion: 'CREAR_PEDIDO',       modulo: 'Pedidos',    critica: false },
    { method: 'PUT',    prefix: '/api/pedidos',             accion: 'EDITAR_PEDIDO',      modulo: 'Pedidos',    critica: false },
    { method: 'DELETE', prefix: '/api/pedidos',             accion: 'ELIMINAR_PEDIDO',    modulo: 'Pedidos',    critica: true  },
    { method: 'POST',   prefix: '/api/ventas',              accion: 'REGISTRAR_VENTA',    modulo: 'Ventas',     critica: false },
    { method: 'DELETE', prefix: '/api/ventas',              accion: 'ANULAR_VENTA',       modulo: 'Ventas',     critica: true  },
    { method: 'POST',   prefix: '/api/facturacion',         accion: 'CREAR_FACTURA',      modulo: 'Facturación',critica: false },
    { method: 'DELETE', prefix: '/api/facturacion',         accion: 'ANULAR_FACTURA',     modulo: 'Facturación',critica: true  },
    { method: 'POST',   prefix: '/api/inventario/entrada',   accion: 'ENTRADA_COMPRA',    modulo: 'Inventario', critica: false },
    { method: 'POST',   prefix: '/api/inventario/salida',    accion: 'SALIDA_MANUAL',     modulo: 'Inventario', critica: false },
    { method: 'POST',   prefix: '/api/materias-primas',     accion: 'CREAR_MATERIA',      modulo: 'Inventario', critica: false },
    { method: 'PUT',    prefix: '/api/materias-primas',     accion: 'EDITAR_MATERIA',     modulo: 'Inventario', critica: false },
    { method: 'DELETE', prefix: '/api/materias-primas',     accion: 'ELIMINAR_MATERIA',   modulo: 'Inventario', critica: true  },
    { method: 'POST',   prefix: '/api/empleados',           accion: 'CREAR_EMPLEADO',     modulo: 'Empleados',  critica: false },
    { method: 'PUT',    prefix: '/api/empleados',           accion: 'EDITAR_EMPLEADO',    modulo: 'Empleados',  critica: false },
    { method: 'PATCH',  prefix: '/api/empleados',           accion: 'CAMBIO_ESTADO',      modulo: 'Empleados',  critica: true  },
    { method: 'DELETE', prefix: '/api/empleados',           accion: 'ELIMINAR_EMPLEADO',  modulo: 'Empleados',  critica: true  },
    { method: 'PUT',    prefix: '/api/mesas',               accion: 'CAMBIO_ESTADO_MESA', modulo: 'Mesas',        critica: false },
    { method: 'DELETE', prefix: '/api/mesas',               accion: 'LIBERAR_MESA',       modulo: 'Mesas',        critica: false },
    { method: 'PATCH',  prefix: '/api/materias-primas',     accion: 'AJUSTE_STOCK_MINIMO',modulo: 'Inventario',   critica: false },
    { method: 'POST',   prefix: '/api/clientes',            accion: 'REGISTRAR_CLIENTE',  modulo: 'Pedidos',      critica: false },
    { method: 'PUT',    prefix: '/api/clientes',            accion: 'EDITAR_CLIENTE',     modulo: 'Pedidos',      critica: false },
    { method: 'POST',   prefix: '/api/proveedores',         accion: 'CREAR_PROVEEDOR',    modulo: 'Proveedores',  critica: false },
    { method: 'PUT',    prefix: '/api/proveedores',         accion: 'EDITAR_PROVEEDOR',   modulo: 'Proveedores',  critica: false },
    { method: 'DELETE', prefix: '/api/proveedores',         accion: 'ELIMINAR_PROVEEDOR', modulo: 'Proveedores',  critica: true  },
];

function matchRoute(method, path) {
    for (const rule of ROUTE_MAP) {
        if (rule.method === method && path.startsWith(rule.prefix)) {
            return rule;
        }
    }
    return null;
}

function getIp(req) {
    return (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').toString().split(',')[0].trim();
}

const auditoriaMiddleware = async (req, res, next) => {
    const match = matchRoute(req.method, req.path);
    if (!match) return next();

    // Wrap res.json to capture the response after it resolves
    const originalJson = res.json.bind(res);
    res.json = function (body) {
        // Only log if the request succeeded (2xx)
        if (res.statusCode >= 200 && res.statusCode < 300) {
            const usuario_id    = req.session?.userId  || null;
            const usuario_nombre = req.session?.nombre || 'Sistema';
            const usuario_rol   = req.session?.rol     || 'sistema';

            // Build a short description
            let desc = `${match.accion} en ${match.modulo} — ${req.method} ${req.path}`;
            if (req.body?.nombre) desc += ` (${req.body.nombre})`;
            else if (req.body?.correo) desc += ` (${req.body.correo})`;
            else if (req.params?.id) desc += ` [ID ${req.params.id}]`;

            Auditoria.registrar({
                usuario_id,
                usuario_nombre,
                usuario_rol,
                accion: match.accion,
                modulo: match.modulo,
                descripcion: desc,
                ip: getIp(req),
                es_critica: match.critica
            }).catch(err => console.error('Error registrando auditoría:', err.message));
        }
        return originalJson(body);
    };

    next();
};

module.exports = auditoriaMiddleware;
