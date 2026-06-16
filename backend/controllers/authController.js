const bcrypt = require('bcrypt');
const Usuario = require('../models/Usuario');
const ResetToken = require('../models/ResetToken');
const { sendPasswordReset } = require('../utils/email');
const validator = require('../middlewares/validator');

// Bloqueo de login por intentos fallidos (en memoria, por correo)
const loginAttempts = new Map();
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000;

function tiempoRestante(ms) {
    const total = Math.ceil(ms / 1000);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    if (mins > 0) return `${mins} min y ${secs} seg`;
    return `${secs} segundo${secs !== 1 ? 's' : ''}`;
}

const authController = {
    login: async (req, res) => {
        try {
            const { correo, contraseña } = req.body;

            if (!validator.validateEmail(correo))
                return res.status(400).json({ error: 'Correo electrónico inválido' });
            if (!validator.validatePassword(contraseña))
                return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });

            // Verificar bloqueo
            const intento = loginAttempts.get(correo) || { count: 0, blockedUntil: null };
            if (intento.blockedUntil) {
                const ahora = Date.now();
                if (ahora < intento.blockedUntil) {
                    const restanteMs = intento.blockedUntil - ahora;
                    return res.status(429).json({
                        error: `Cuenta bloqueada. Intenta de nuevo en ${tiempoRestante(restanteMs)}.`,
                        bloqueado: true,
                        restante_ms: restanteMs
                    });
                }
                intento.count = 0;
                intento.blockedUntil = null;
            }

            // Verificar credenciales
            const usuario = await Usuario.findByEmail(correo);
            const valida = usuario && await bcrypt.compare(contraseña, usuario.contrasena);

            if (!valida) {
                intento.count += 1;
                if (intento.count >= MAX_INTENTOS) {
                    intento.blockedUntil = Date.now() + BLOQUEO_MS;
                    loginAttempts.set(correo, intento);
                    return res.status(429).json({
                        error: 'Cuenta bloqueada 15 minutos por demasiados intentos fallidos.',
                        bloqueado: true,
                        restante_ms: BLOQUEO_MS
                    });
                }
                loginAttempts.set(correo, intento);
                const restantes = MAX_INTENTOS - intento.count;
                return res.status(401).json({
                    error: `Credenciales incorrectas. Te quedan ${restantes} intento${restantes !== 1 ? 's' : ''}.`
                });
            }

            // Verificar si la cuenta está desactivada
            if (usuario.bloqueado) {
                return res.status(403).json({ error: 'Tu cuenta ha sido desactivada. Contacta al administrador.' });
            }

            // Éxito: limpiar intentos y abrir sesión
            loginAttempts.delete(correo);
            req.session.userId   = usuario.id;
            req.session.nombre   = usuario.nombre;
            req.session.correo   = usuario.correo;
            req.session.rol      = usuario.rol;
            req.session.bloqueado = usuario.bloqueado ? true : false;

            res.json({
                mensaje: 'Login exitoso',
                usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo, rol: usuario.rol }
            });
        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({ error: 'Error al procesar el login' });
        }
    },

    logout: (req, res) => {
        req.session.destroy((err) => {
            if (err) return res.status(500).json({ error: 'Error al cerrar sesión' });
            res.clearCookie('connect.sid');
            res.json({ mensaje: 'Sesión cerrada correctamente' });
        });
    },

    checkAuth: (req, res) => {
        if (req.session && req.session.userId) {
            res.json({
                autenticado: true,
                usuario: {
                    id: req.session.userId,
                    nombre: req.session.nombre,
                    correo: req.session.correo,
                    rol: req.session.rol
                }
            });
        } else {
            res.json({ autenticado: false });
        }
    },

    // ── Recuperación de contraseña ─────────────────────────────
    forgotPassword: async (req, res) => {
        try {
            const { correo } = req.body;
            if (!correo || !validator.validateEmail(correo))
                return res.status(400).json({ error: 'Correo inválido' });

            // Respuesta genérica para no revelar si el correo existe
            const ok = { mensaje: 'Si el correo está registrado recibirás un enlace en breve.' };

            const usuario = await Usuario.findByEmail(correo);
            if (!usuario) return res.json(ok);

            // Máximo 2 tokens activos por usuario
            const activos = await ResetToken.countActivos(usuario.id);
            if (activos >= ResetToken.MAX_ACTIVOS) {
                return res.status(429).json({
                    error: 'Ya tienes solicitudes de recuperación pendientes. Revisa tu correo o espera a que expiren.'
                });
            }

            const token = await ResetToken.create(usuario.id);
            await sendPasswordReset(usuario.correo, usuario.nombre, token);

            res.json(ok);
        } catch (error) {
            console.error('Error en forgotPassword:', error);
            res.status(500).json({ error: 'Error al procesar la solicitud' });
        }
    },

    validateResetToken: async (req, res) => {
        try {
            const { token } = req.query;
            if (!token) return res.status(400).json({ valido: false, error: 'Token requerido' });
            const registro = await ResetToken.findByToken(token);
            if (!registro) return res.json({ valido: false, error: 'El enlace es inválido o ya expiró.' });
            res.json({ valido: true });
        } catch (error) {
            res.status(500).json({ valido: false, error: 'Error al validar el token' });
        }
    },

    resetPassword: async (req, res) => {
        try {
            const { token, nueva_contrasena } = req.body;
            if (!token || !nueva_contrasena)
                return res.status(400).json({ error: 'Token y nueva contraseña son requeridos' });
            if (nueva_contrasena.length < 6)
                return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });

            const registro = await ResetToken.findByToken(token);
            if (!registro) return res.status(400).json({ error: 'El enlace es inválido o ya expiró.' });

            const hash = await bcrypt.hash(nueva_contrasena, 10);
            await require('../config/database').query(
                'UPDATE usuarios SET contrasena = ? WHERE id = ?',
                [hash, registro.usuario_id]
            );
            await ResetToken.markUsed(registro.id);

            res.json({ mensaje: 'Contraseña actualizada correctamente. Ya puedes iniciar sesión.' });
        } catch (error) {
            console.error('Error en resetPassword:', error);
            res.status(500).json({ error: 'Error al restablecer la contraseña' });
        }
    }
};

module.exports = authController;
