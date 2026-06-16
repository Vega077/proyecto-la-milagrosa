const Empleado = require('../models/Empleado');
const { sendEstadoEmpleado } = require('../utils/email');

const ESTADOS_BLOQUEO = ['inactivo', 'retirado'];

const empleadoController = {
    getAll: async (req, res) => {
        try {
            const empleados = await Empleado.findAll();
            res.json(empleados);
        } catch (error) {
            console.error('Error obteniendo empleados:', error);
            res.status(500).json({ error: 'Error al obtener empleados' });
        }
    },

    getById: async (req, res) => {
        try {
            const emp = await Empleado.findById(req.params.id);
            if (!emp) return res.status(404).json({ error: 'Empleado no encontrado' });
            res.json(emp);
        } catch (error) {
            console.error('Error obteniendo empleado:', error);
            res.status(500).json({ error: 'Error al obtener empleado' });
        }
    },

    getByUsuario: async (req, res) => {
        try {
            const emp = await Empleado.findByUsuarioId(req.params.usuario_id);
            if (!emp) return res.status(404).json({ error: 'Sin ficha laboral' });
            res.json(emp);
        } catch (error) {
            console.error('Error obteniendo ficha laboral:', error);
            res.status(500).json({ error: 'Error al obtener ficha laboral' });
        }
    },

    create: async (req, res) => {
        try {
            const {
                usuario_id, numero_documento, tipo_documento, fecha_ingreso,
                cargo, tipo_contrato, salario,
                contacto_emergencia_nombre, contacto_emergencia_telefono,
                foto, notas
            } = req.body;

            if (!usuario_id || !numero_documento || !fecha_ingreso || !cargo) {
                return res.status(400).json({ error: 'Faltan campos requeridos: usuario, documento, fecha de ingreso y cargo' });
            }

            const hoy = new Date(); hoy.setHours(0,0,0,0);
            const ingreso = new Date(fecha_ingreso);
            if (ingreso > hoy) {
                return res.status(400).json({ error: 'La fecha de ingreso no puede ser futura' });
            }

            if (foto && foto.length > 7_000_000) {
                return res.status(400).json({ error: 'La foto es demasiado grande (máx. 5 MB)' });
            }

            const id = await Empleado.create({
                usuario_id, numero_documento, tipo_documento: tipo_documento || 'CC',
                fecha_ingreso, cargo, tipo_contrato: tipo_contrato || 'indefinido',
                salario: parseFloat(salario) || 0,
                contacto_emergencia_nombre, contacto_emergencia_telefono, foto, notas
            });

            // Registrar estado inicial
            await Empleado.cambiarEstado(id, {
                estado_anterior: null,
                estado_nuevo: 'activo',
                motivo: 'Registro inicial del empleado',
                cambiado_por_id: req.session.userId,
                cambiado_por_nombre: req.session.nombre || 'Sistema'
            });

            res.status(201).json({ mensaje: 'Ficha laboral creada exitosamente', id });
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: 'El número de documento ya está registrado' });
            }
            console.error('Error creando empleado:', error);
            res.status(500).json({ error: 'Error al crear ficha laboral' });
        }
    },

    update: async (req, res) => {
        try {
            const {
                numero_documento, tipo_documento, fecha_ingreso, cargo, tipo_contrato,
                salario, contacto_emergencia_nombre, contacto_emergencia_telefono, foto, notas
            } = req.body;

            if (!numero_documento || !fecha_ingreso || !cargo) {
                return res.status(400).json({ error: 'Faltan campos requeridos' });
            }

            const hoy = new Date(); hoy.setHours(0,0,0,0);
            const ingreso = new Date(fecha_ingreso);
            if (ingreso > hoy) {
                return res.status(400).json({ error: 'La fecha de ingreso no puede ser futura' });
            }

            if (foto && foto.length > 7_000_000) {
                return res.status(400).json({ error: 'La foto es demasiado grande (máx. 5 MB)' });
            }

            const ok = await Empleado.update(req.params.id, {
                numero_documento, tipo_documento, fecha_ingreso, cargo, tipo_contrato,
                salario: parseFloat(salario) || 0,
                contacto_emergencia_nombre, contacto_emergencia_telefono, foto, notas
            });
            if (!ok) return res.status(404).json({ error: 'Empleado no encontrado' });
            res.json({ mensaje: 'Ficha laboral actualizada correctamente' });
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') {
                return res.status(400).json({ error: 'El número de documento ya está registrado' });
            }
            console.error('Error actualizando empleado:', error);
            res.status(500).json({ error: 'Error al actualizar ficha laboral' });
        }
    },

    cambiarEstado: async (req, res) => {
        try {
            const { id } = req.params;
            const { estado_nuevo, motivo } = req.body;

            if (!estado_nuevo || !motivo) {
                return res.status(400).json({ error: 'Estado y motivo son requeridos' });
            }
            if (motivo.trim().length < 10) {
                return res.status(400).json({ error: 'El motivo debe tener al menos 10 caracteres' });
            }

            const emp = await Empleado.findById(id);
            if (!emp) return res.status(404).json({ error: 'Empleado no encontrado' });

            // Retirado solo puede ser reactivado por superadmin
            if (emp.estado === 'retirado' && estado_nuevo !== 'retirado') {
                if (req.session.rol !== 'superadmin') {
                    return res.status(403).json({ error: 'Solo el super administrador puede reactivar un empleado retirado' });
                }
            }

            await Empleado.cambiarEstado(id, {
                estado_anterior: emp.estado,
                estado_nuevo,
                motivo: motivo.trim(),
                cambiado_por_id: req.session.userId,
                cambiado_por_nombre: req.session.nombre || 'Sistema'
            });

            // Bloquear o desbloquear acceso al sistema
            const bloquear = ESTADOS_BLOQUEO.includes(estado_nuevo);
            await Empleado.setBloqueado(emp.usuario_id, bloquear);

            // Notificación por correo
            sendEstadoEmpleado(
                emp.usuario_correo,
                emp.usuario_nombre,
                estado_nuevo,
                motivo.trim()
            ).catch(e => console.error('Error enviando correo estado:', e.message));

            res.json({ mensaje: `Estado cambiado a "${estado_nuevo}" correctamente` });
        } catch (error) {
            console.error('Error cambiando estado:', error);
            res.status(500).json({ error: 'Error al cambiar estado laboral' });
        }
    },

    getHistorial: async (req, res) => {
        try {
            const historial = await Empleado.getHistorialEstados(req.params.id);
            res.json(historial);
        } catch (error) {
            console.error('Error obteniendo historial:', error);
            res.status(500).json({ error: 'Error al obtener historial de estados' });
        }
    },

    delete: async (req, res) => {
        try {
            const ok = await Empleado.delete(req.params.id);
            if (!ok) return res.status(404).json({ error: 'Empleado no encontrado' });
            res.json({ mensaje: 'Ficha laboral eliminada correctamente' });
        } catch (error) {
            console.error('Error eliminando empleado:', error);
            res.status(500).json({ error: 'Error al eliminar ficha laboral' });
        }
    }
};

module.exports = empleadoController;
