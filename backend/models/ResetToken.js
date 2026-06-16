const pool = require('../config/database');
const crypto = require('crypto');

const MAX_TOKENS_ACTIVOS = 2;
const EXPIRA_MS = 60 * 60 * 1000; // 1 hora

class ResetToken {
    static async ensureTable() {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS password_reset_tokens (
                id          INT AUTO_INCREMENT PRIMARY KEY,
                usuario_id  INT NOT NULL,
                token       CHAR(64) NOT NULL UNIQUE,
                expires_at  DATETIME NOT NULL,
                used        TINYINT(1) DEFAULT 0,
                created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
            )
        `);
    }

    static async countActivos(usuario_id) {
        const [rows] = await pool.query(
            'SELECT COUNT(*) AS c FROM password_reset_tokens WHERE usuario_id = ? AND used = 0 AND expires_at > NOW()',
            [usuario_id]
        );
        return rows[0].c;
    }

    static async create(usuario_id) {
        const token = crypto.randomBytes(32).toString('hex'); // 64 chars hex
        const expires_at = new Date(Date.now() + EXPIRA_MS);
        await pool.query(
            'INSERT INTO password_reset_tokens (usuario_id, token, expires_at) VALUES (?, ?, ?)',
            [usuario_id, token, expires_at]
        );
        return token;
    }

    static async findByToken(token) {
        const [rows] = await pool.query(
            'SELECT * FROM password_reset_tokens WHERE token = ? AND used = 0 AND expires_at > NOW()',
            [token]
        );
        return rows[0];
    }

    static async markUsed(id) {
        await pool.query('UPDATE password_reset_tokens SET used = 1 WHERE id = ?', [id]);
    }

    static get MAX_ACTIVOS() { return MAX_TOKENS_ACTIVOS; }
}

module.exports = ResetToken;
