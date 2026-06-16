const pool = require('../config/database');

class MateriaPrima {
    static async findAll() {
        const [rows] = await pool.query('SELECT * FROM materias_primas ORDER BY nombre ASC');
        return rows;
    }

    static async search(q) {
        const [rows] = await pool.query(
            'SELECT * FROM materias_primas WHERE nombre LIKE ? ORDER BY nombre ASC LIMIT 10',
            [`%${q}%`]
        );
        return rows;
    }

    static async findOrCreate(nombre, unidad = 'unidades') {
        const [existing] = await pool.query(
            'SELECT id FROM materias_primas WHERE nombre = ?', [nombre]
        );
        if (existing.length) return existing[0].id;
        const [result] = await pool.query(
            'INSERT INTO materias_primas (nombre, unidad) VALUES (?, ?)', [nombre, unidad]
        );
        return result.insertId;
    }

    static async updateStockMinimo(id, stock_minimo) {
        await pool.query('UPDATE materias_primas SET stock_minimo = ? WHERE id = ?', [stock_minimo, id]);
    }
}

module.exports = MateriaPrima;
