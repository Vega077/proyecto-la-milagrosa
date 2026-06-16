const pool = require('../config/database');

class Auditoria {
    static async ensureTable() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS auditoria (
                id          BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                usuario_id  INT NULL,
                usuario_nombre VARCHAR(150) NOT NULL DEFAULT 'Sistema',
                usuario_rol    VARCHAR(50)  NOT NULL DEFAULT 'sistema',
                accion      VARCHAR(100) NOT NULL,
                modulo      VARCHAR(60)  NOT NULL,
                descripcion TEXT         NOT NULL,
                ip          VARCHAR(45)  NOT NULL DEFAULT '',
                es_critica  TINYINT(1)   NOT NULL DEFAULT 0,
                timestamp   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
    }

    static async registrar({ usuario_id, usuario_nombre, usuario_rol, accion, modulo, descripcion, ip, es_critica }) {
        await pool.query(
            `INSERT INTO auditoria (usuario_id, usuario_nombre, usuario_rol, accion, modulo, descripcion, ip, es_critica)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                usuario_id   || null,
                usuario_nombre || 'Sistema',
                usuario_rol    || 'sistema',
                accion,
                modulo,
                descripcion,
                ip || '',
                es_critica ? 1 : 0
            ]
        );
    }

    static async findAll({ page = 1, limit = 50, usuario_id, modulo, accion, fecha_inicio, fecha_fin, solo_criticas } = {}) {
        const conditions = [];
        const params = [];

        if (usuario_id) { conditions.push('usuario_id = ?'); params.push(usuario_id); }
        if (modulo)     { conditions.push('modulo = ?');      params.push(modulo); }
        if (accion)     { conditions.push('accion LIKE ?');   params.push(`%${accion}%`); }
        if (fecha_inicio) { conditions.push('DATE(timestamp) >= ?'); params.push(fecha_inicio); }
        if (fecha_fin)    { conditions.push('DATE(timestamp) <= ?'); params.push(fecha_fin); }
        if (solo_criticas) { conditions.push('es_critica = 1'); }

        const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const [rows] = await pool.query(
            `SELECT * FROM auditoria ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
            [...params, parseInt(limit), offset]
        );
        const [[{ total }]] = await pool.query(
            `SELECT COUNT(*) AS total FROM auditoria ${where}`,
            params
        );
        return { rows, total, page: parseInt(page), limit: parseInt(limit) };
    }

    static async findByUsuario(usuario_id, { page = 1, limit = 20 } = {}) {
        const offset = (parseInt(page) - 1) * parseInt(limit);
        const [rows] = await pool.query(
            'SELECT * FROM auditoria WHERE usuario_id = ? ORDER BY id DESC LIMIT ? OFFSET ?',
            [usuario_id, parseInt(limit), offset]
        );
        const [[{ total }]] = await pool.query(
            'SELECT COUNT(*) AS total FROM auditoria WHERE usuario_id = ?',
            [usuario_id]
        );
        return { rows, total };
    }

    static async getModulos() {
        const [rows] = await pool.query(
            'SELECT DISTINCT modulo FROM auditoria ORDER BY modulo'
        );
        return rows.map(r => r.modulo);
    }
}

module.exports = Auditoria;
