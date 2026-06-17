/**
 * Tabla de permisos por módulo (basada en routes/*.js, junio 2026).
 * superadmin bypassa requireRole en todos los módulos (acceso total implícito).
 *
 * Módulo           | Lectura                                    | Escritura
 * -----------------|--------------------------------------------|------------------------------------------
 * auth             | público (sin sesión)                       | público (sin sesión)
 * dashboard        | todos los autenticados                     | —
 * usuarios         | administrador                              | administrador (CRUD); propio perfil/password: cualquier autenticado (requireRoleOrSelf)
 * empleados        | administrador                              | administrador
 * clientes         | todos los autenticados                     | todos los autenticados
 * proveedores      | todos los autenticados                     | administrador
 * productos        | todos los autenticados                     | administrador
 * inventario       | todos los autenticados                     | administrador, armador, carnes, papas (entradas/salidas)
 * materias primas  | todos los autenticados                     | administrador (stock mínimo)
 * pedidos          | todos los autenticados                     | crear/editar/ítems: administrador, cajero, mesero; eliminar: administrador, cajero; estado/cancelar: todos los autenticados
 * cocina           | todos los autenticados                     | todos los autenticados (marcar ítems)
 * mesas            | todos los autenticados                     | administrador, mesero, cajero
 * ventas           | administrador, cajero                      | administrador, cajero; eliminar: administrador
 * facturación      | administrador, cajero                      | administrador, cajero
 * estadísticas     | administrador, cajero                      | —
 * auditoría        | administrador (general); propio: cualquier autenticado (requireRoleOrSelf) | —
 * chatbot          | sin restricción (no requiere sesión)       | sin restricción
 */

// Verifica que el usuario tenga sesión activa y no esté bloqueado
const authMiddleware = (req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ error: 'No autorizado. Inicia sesión para continuar.' });
    }
    if (req.session.bloqueado) {
        req.session.destroy(() => {});
        return res.status(403).json({ error: 'Tu cuenta ha sido desactivada. Contacta al administrador.' });
    }
    return next();
};

// Verifica que el usuario tenga uno de los roles indicados.
// superadmin bypassa cualquier verificación de rol (tiene acceso total).
const requireRole = (...roles) => (req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ error: 'No autorizado. Inicia sesión para continuar.' });
    }
    if (req.session.rol === 'superadmin') return next();
    if (!roles.includes(req.session.rol)) {
        return res.status(403).json({
            error: `Acceso denegado. Esta acción requiere rol: ${roles.join(' / ')}.`
        });
    }
    next();
};

// Permite acceso si el usuario es admin/superadmin O está editando su propio recurso (:id)
const requireRoleOrSelf = (...roles) => (req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ error: 'No autorizado. Inicia sesión para continuar.' });
    }
    if (req.session.rol === 'superadmin') return next();
    const esMismo = req.session.userId === parseInt(req.params.id);
    if (esMismo || roles.includes(req.session.rol)) return next();
    return res.status(403).json({ error: 'Acceso denegado. No tienes permiso para realizar esta acción.' });
};

// Mantener por compatibilidad
const adminMiddleware = requireRole('administrador');

module.exports = { authMiddleware, adminMiddleware, requireRole, requireRoleOrSelf };
