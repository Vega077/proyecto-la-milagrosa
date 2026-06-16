const bcrypt = require('bcrypt');
const Usuario = require('../models/Usuario');
const validator = require('../middlewares/validator');

const usuarioController = {
    getAll: async (req, res) => {
        try {
            const { q, rol } = req.query;
            const usuarios = (q || rol) ? await Usuario.search({ q, rol }) : await Usuario.findAll();
            res.json(usuarios);
        } catch (error) {
            console.error('Error al obtener usuarios:', error);
            res.status(500).json({ error: 'Error al obtener usuarios' });
        }
    },

    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const usuario = await Usuario.findById(id);
            if (!usuario) {
                return res.status(404).json({ error: 'Usuario no encontrado' });
            }
            res.json(usuario);
        } catch (error) {
            console.error('Error al obtener usuario:', error);
            res.status(500).json({ error: 'Error al obtener usuario' });
        }
    },

    create: async (req, res) => {
        try {
            const { nombre, correo, contraseña, rol } = req.body;

            // Validaciones
            const missing = validator.validateRequired({ nombre, correo, contraseña: contraseña, rol });
            if (missing.length > 0) {
                return res.status(400).json({ error: `Faltan campos: ${missing.join(', ')}` });
            }

            if (!validator.validateEmail(correo)) {
                return res.status(400).json({ error: 'Correo electrónico inválido' });
            }

            if (!validator.validatePassword(contraseña)) {
                return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
            }

            // Nadie puede crear otro superadmin
            if (rol === 'superadmin') {
                return res.status(403).json({ error: 'No se puede crear otro super administrador' });
            }
            // Solo superadmin puede crear administradores
            if (rol === 'administrador' && req.session.rol !== 'superadmin') {
                return res.status(403).json({ error: 'Solo el super administrador puede crear cuentas de administrador' });
            }

            // Verificar si el correo ya existe
            const existeUsuario = await Usuario.findByEmail(correo);
            if (existeUsuario) {
                return res.status(400).json({ error: 'El correo ya está registrado' });
            }

            const contraseñaHash = await bcrypt.hash(contraseña, 10);
            const usuarioId = await Usuario.create({
                nombre: validator.sanitizeInput(nombre),
                correo: validator.sanitizeInput(correo),
                contrasena: contraseñaHash,
                rol: validator.sanitizeInput(rol)
            });

            res.status(201).json({ mensaje: 'Usuario creado exitosamente', id: usuarioId });
        } catch (error) {
            console.error('Error al crear usuario:', error);
            res.status(500).json({ error: 'Error al crear usuario' });
        }
    },

    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, correo, rol } = req.body;

            const missing = validator.validateRequired({ nombre, correo, rol });
            if (missing.length > 0) {
                return res.status(400).json({ error: `Faltan campos: ${missing.join(', ')}` });
            }

            // Nadie puede asignar el rol de superadmin
            if (rol === 'superadmin') {
                return res.status(403).json({ error: 'No se puede asignar el rol de super administrador' });
            }

            // Verificar el usuario objetivo
            const objetivo = await Usuario.findById(id);
            if (!objetivo) return res.status(404).json({ error: 'Usuario no encontrado' });

            // El superadmin solo puede ser editado por sí mismo
            if (objetivo.rol === 'superadmin' && req.session.userId !== parseInt(id)) {
                return res.status(403).json({ error: 'No se puede modificar al super administrador' });
            }

            // Solo superadmin puede asignar o reasignar el rol de administrador
            if (rol === 'administrador' && req.session.rol !== 'superadmin') {
                return res.status(403).json({ error: 'Solo el super administrador puede asignar el rol de administrador' });
            }
            // Admin no puede editar a otro administrador (solo al mismo usuario)
            if (objetivo.rol === 'administrador' && req.session.rol === 'administrador' && req.session.userId !== parseInt(id)) {
                return res.status(403).json({ error: 'Solo el super administrador puede modificar a otros administradores' });
            }

            const actualizado = await Usuario.update(id, {
                nombre: validator.sanitizeInput(nombre),
                correo: validator.sanitizeInput(correo),
                rol: validator.sanitizeInput(rol)
            });

            if (!actualizado) return res.status(404).json({ error: 'Usuario no encontrado' });
            res.json({ mensaje: 'Usuario actualizado exitosamente' });
        } catch (error) {
            console.error('Error al actualizar usuario:', error);
            res.status(500).json({ error: 'Error al actualizar usuario' });
        }
    },

    delete: async (req, res) => {
        try {
            const { id } = req.params;
            if (req.session.userId == id)
                return res.status(400).json({ error: 'No puedes eliminar tu propio usuario' });

            const objetivo = await Usuario.findById(id);
            if (!objetivo) return res.status(404).json({ error: 'Usuario no encontrado' });

            // El superadmin nunca puede ser eliminado
            if (objetivo.rol === 'superadmin') {
                return res.status(403).json({ error: 'No se puede eliminar al super administrador' });
            }
            // Solo superadmin puede eliminar a otros administradores
            if (objetivo.rol === 'administrador' && req.session.rol !== 'superadmin') {
                return res.status(403).json({ error: 'Solo el super administrador puede eliminar administradores' });
            }

            await Usuario.delete(id);
            res.json({ mensaje: 'Usuario eliminado exitosamente' });
        } catch (error) {
            console.error('Error al eliminar usuario:', error);
            res.status(500).json({ error: 'Error al eliminar usuario' });
        }
    },

    // Actualiza perfil personal (nombres, apellidos, edad, teléfono, foto)
    updatePerfil: async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, apellidos, edad, telefono, foto_perfil } = req.body;

            if (!nombre?.trim())
                return res.status(400).json({ error: 'El nombre es requerido' });

            if (edad !== undefined && edad !== null && edad !== '') {
                const edadNum = parseInt(edad);
                if (isNaN(edadNum) || edadNum < 15 || edadNum > 100)
                    return res.status(400).json({ error: 'La edad debe estar entre 15 y 100 años' });
            }

            // Limitar tamaño de foto (~2 MB base64 ≈ 2.7 MB texto)
            if (foto_perfil && foto_perfil.length > 3_500_000)
                return res.status(400).json({ error: 'La imagen es demasiado grande (máx. 2 MB)' });

            await Usuario.updatePerfil(id, {
                nombre: nombre.trim(),
                apellidos: apellidos?.trim() || null,
                edad: edad ? parseInt(edad) : null,
                telefono: telefono?.trim() || null,
                foto_perfil: foto_perfil || null
            });

            res.json({ mensaje: 'Perfil actualizado correctamente' });
        } catch (error) {
            console.error('Error al actualizar perfil:', error);
            res.status(500).json({ error: 'Error al actualizar el perfil' });
        }
    },

    // Cambia la contraseña verificando la actual
    cambiarPassword: async (req, res) => {
        try {
            const { id } = req.params;
            const { contrasena_actual, nueva_contrasena } = req.body;

            if (!contrasena_actual || !nueva_contrasena)
                return res.status(400).json({ error: 'Todos los campos son requeridos' });
            if (nueva_contrasena.length < 6)
                return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });

            const usuario = await Usuario.findByIdWithPassword(id);
            if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });

            const valida = await bcrypt.compare(contrasena_actual, usuario.contrasena);
            if (!valida) return res.status(401).json({ error: 'La contraseña actual es incorrecta' });

            const hash = await bcrypt.hash(nueva_contrasena, 10);
            await Usuario.updatePassword(id, hash);

            res.json({ mensaje: 'Contraseña actualizada correctamente' });
        } catch (error) {
            console.error('Error al cambiar contraseña:', error);
            res.status(500).json({ error: 'Error al cambiar la contraseña' });
        }
    }
};

module.exports = usuarioController;
