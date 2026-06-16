const session = require('express-session');

const INACTIVIDAD_MS = 35 * 60 * 1000; // 35 min (frontend avisa a los 30 min)

const sessionConfig = session({
    secret: process.env.SESSION_SECRET || 'lamilagrosa_secret_key_2024',
    resave: false,
    saveUninitialized: false,
    rolling: true,           // renueva el cookie con cada petición
    cookie: {
        secure: false,       // true en producción con HTTPS
        httpOnly: true,
        sameSite: 'lax',
        maxAge: INACTIVIDAD_MS
    }
});

module.exports = sessionConfig;
