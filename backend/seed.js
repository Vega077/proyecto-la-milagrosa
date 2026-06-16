require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const pool  = require('./config/database');
const bcrypt = require('bcrypt');

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const ts   = (date, h, m, s) =>
    `${date} ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
const randTs = (date, startH = 11, endH = 22) =>
    ts(date, rand(startH, endH), rand(0, 59), rand(0, 59));

// ── Revenue targets (COP) ─────────────────────────────────────────────────────
// Week 1 total: 31 024 000  |  Week 2 total: 31 121 000
const days = [
    { date: '2026-05-13', target: 5_100_000, label: 'Mié sem1' },
    { date: '2026-05-14', target: 4_924_000, label: 'Jue sem1' },
    { date: '2026-05-15', target: 6_600_000, label: 'Vie sem1' },
    { date: '2026-05-16', target: 8_400_000, label: 'Sáb sem1' },
    { date: '2026-05-17', target: 6_000_000, label: 'Dom sem1' },
    { date: '2026-05-20', target: 5_421_000, label: 'Mié sem2' },
    { date: '2026-05-21', target: 5_100_000, label: 'Jue sem2' },
    { date: '2026-05-22', target: 7_200_000, label: 'Vie sem2' },
    { date: '2026-05-23', target: 7_900_000, label: 'Sáb sem2' },
    { date: '2026-05-24', target: 5_500_000, label: 'Dom sem2' },
];

const clientes = [
    'Juan Pérez','María González','Carlos Ramírez','Ana Martínez','Luis Hernández',
    'Sofía Torres','Diego Flores','Valentina Ruiz','Sebastián Castro','Isabella Moreno',
    'Mateo Jiménez','Camila Vargas','Andrés Díaz','Laura Sánchez','Nicolás López',
    'Juliana Herrera','Felipe Gómez','Daniela Ospina','Alejandro Reyes','Paula Castro',
    'Manuela Ríos','Santiago Morales','Gabriela Pinto','Ricardo Suárez','Natalia Vega',
];
const observaciones = [
    'Sin cebolla','Bien cocido','Término medio','Sin sal en las papas',
    'Sin pepinillos','Extra salsa BBQ','Sin mostaza','Para llevar',
    null, null, null, null,
];
const ubicaciones = ['sala1','sala2','terraza','domicilio_recoge','domicilio_envio'];
const metodos     = ['efectivo','tarjeta','transferencia'];

const materiales = [
    { nombre: 'Carne de res',       unidad: 'kg',       min: 10 },
    { nombre: 'Pechuga de pollo',   unidad: 'kg',       min: 8  },
    { nombre: 'Pan para hamburguesa', unidad: 'unidades', min: 30 },
    { nombre: 'Lechuga',            unidad: 'kg',       min: 5  },
    { nombre: 'Tomate',             unidad: 'kg',       min: 5  },
    { nombre: 'Queso cheddar',      unidad: 'kg',       min: 4  },
    { nombre: 'Papas a la francesa',unidad: 'kg',       min: 15 },
    { nombre: 'Aceite vegetal',     unidad: 'litros',   min: 8  },
    { nombre: 'Cebolla cabezona',   unidad: 'kg',       min: 5  },
    { nombre: 'Salsa BBQ',          unidad: 'litros',   min: 3  },
    { nombre: 'Salsa rosada',       unidad: 'litros',   min: 3  },
    { nombre: 'Aros de cebolla',    unidad: 'kg',       min: 5  },
    { nombre: 'Helado vainilla',    unidad: 'litros',   min: 4  },
    { nombre: 'Brownie',            unidad: 'unidades', min: 20 },
    { nombre: 'Gaseosa 2L',         unidad: 'unidades', min: 20 },
];

async function main() {
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();

        // ── Products ───────────────────────────────────────────────────────────
        const [products] = await conn.query(
            'SELECT id, precio, categoria FROM productos WHERE activo = 1'
        );
        const burgers  = products.filter(p => p.categoria === 'hamburguesa');
        const sides    = products.filter(p => p.categoria === 'acompanamiento');
        const drinks   = products.filter(p => p.categoria === 'bebida');
        const desserts = products.filter(p => p.categoria === 'postre');

        // Helper: build a realistic order and return items + total
        function buildOrder() {
            const items = [];
            // 1-3 burgers
            const nb = rand(1, 3);
            for (let i = 0; i < nb; i++) items.push({ prod: pick(burgers), qty: 1 });
            // 0-2 sides (70% chance each)
            if (Math.random() < 0.85) items.push({ prod: pick(sides), qty: rand(1,2) });
            if (Math.random() < 0.55) items.push({ prod: pick(sides), qty: 1 });
            // 1-3 drinks
            const nd = rand(1, 3);
            for (let i = 0; i < nd; i++) items.push({ prod: pick(drinks), qty: 1 });
            // 0-1 dessert (40%)
            if (Math.random() < 0.40) items.push({ prod: pick(desserts), qty: 1 });
            const total = items.reduce((s,i) => s + parseFloat(i.prod.precio) * i.qty, 0);
            return { items, total };
        }

        // ── Users ──────────────────────────────────────────────────────────────
        const hash = await bcrypt.hash('Pass123!', 10);
        const [adminRows] = await conn.query(
            "SELECT id FROM usuarios WHERE rol = 'administrador' LIMIT 1"
        );
        const adminId = adminRows[0].id;

        const userDefs = [
            { nombre: 'Ana García',        correo: 'ana@lamilagrosa.com',     rol: 'mesero'  },
            { nombre: 'Luis Martínez',     correo: 'luis@lamilagrosa.com',    rol: 'mesero'  },
            { nombre: 'Carlos Rodríguez',  correo: 'carlos@lamilagrosa.com',  rol: 'cajero'  },
            { nombre: 'Paola Herrera',     correo: 'paola@lamilagrosa.com',   rol: 'cajero'  },
            { nombre: 'Mario Pinto',       correo: 'mario@lamilagrosa.com',   rol: 'armador' },
            { nombre: 'Sandra Ríos',       correo: 'sandra@lamilagrosa.com',  rol: 'carnes'  },
            { nombre: 'Javier Mora',       correo: 'javier@lamilagrosa.com',  rol: 'papas'   },
        ];

        const allUsers   = [{ id: adminId, rol: 'administrador' }];
        const meseroList = [];
        const cajeroList = [];

        for (const u of userDefs) {
            const [r] = await conn.query(
                'INSERT IGNORE INTO usuarios (nombre, correo, contrasena, rol) VALUES (?, ?, ?, ?)',
                [u.nombre, u.correo, hash, u.rol]
            );
            const id = r.insertId
                ? r.insertId
                : (await conn.query('SELECT id FROM usuarios WHERE correo = ?', [u.correo]))[0][0].id;
            allUsers.push({ id, rol: u.rol });
            if (u.rol === 'mesero')  meseroList.push(id);
            if (u.rol === 'cajero')  cajeroList.push(id);
        }
        // admin can act as mesero/cajero too
        meseroList.push(adminId);
        cajeroList.push(adminId);
        console.log(`✔ Usuarios: ${allUsers.length}`);

        // ── Materias primas ────────────────────────────────────────────────────
        const mpIds = [];
        for (const mp of materiales) {
            const [r] = await conn.query(
                'INSERT IGNORE INTO materias_primas (nombre, unidad, stock_minimo) VALUES (?, ?, ?)',
                [mp.nombre, mp.unidad, mp.min]
            );
            const id = r.insertId
                ? r.insertId
                : (await conn.query('SELECT id FROM materias_primas WHERE nombre = ?', [mp.nombre]))[0][0].id;
            mpIds.push(id);
        }
        console.log(`✔ Materias primas: ${mpIds.length}`);

        // ── Initial stock (2026-05-12) ─────────────────────────────────────────
        for (const mpId of mpIds) {
            await conn.query(
                `INSERT INTO inventario (materia_prima_id, cantidad, movimiento, descripcion, usuario_id, fecha)
                 VALUES (?, ?, 'entrada', 'Compra inicial - proveedor semanal', ?, ?)`,
                [mpId, rand(40, 80), adminId, '2026-05-12 08:30:00']
            );
        }

        // ── Pedidos, ventas, facturas per day ──────────────────────────────────
        let grandTotal = 0;
        let totalPedidos = 0;

        for (const day of days) {
            let dayRevenue    = 0;
            let dayCompleted  = 0;
            let dayPedidos    = 0;

            // Keep creating pedidos until we reach at least 90% of revenue target
            while (dayRevenue < day.target * 0.92) {
                const datetime = randTs(day.date, 11, 22);
                const cliente  = pick(clientes);
                const ubicacion = pick(ubicaciones);
                const usuario  = pick(meseroList);
                const cajero   = pick(cajeroList);
                const { items, total } = buildOrder();

                // Estado: 82% completado, 9% cancelado, 5% en_proceso, 4% pendiente
                const r = Math.random();
                const estado =
                    r < 0.82 ? 'completado' :
                    r < 0.91 ? 'cancelado'  :
                    r < 0.96 ? 'en_proceso' : 'pendiente';

                const [pRes] = await conn.query(
                    `INSERT INTO pedidos (cliente, estado, total, observaciones, usuario_id, ubicacion, fecha)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [cliente, estado, total, pick(observaciones), usuario, ubicacion, datetime]
                );
                const pedidoId = pRes.insertId;

                for (const item of items) {
                    const sub = parseFloat(item.prod.precio) * item.qty;
                    await conn.query(
                        `INSERT INTO detalles_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
                         VALUES (?, ?, ?, ?, ?)`,
                        [pedidoId, item.prod.id, item.qty, item.prod.precio, sub]
                    );
                }

                // Venta + Factura
                if (estado === 'completado' || estado === 'cancelado') {
                    const ventaEstado   = estado === 'completado' ? 'completada' : 'cancelada';
                    const facturaEstado = estado === 'completado' ? 'pagada'     : 'anulada';
                    const metodo        = pick(metodos);
                    const [vRes] = await conn.query(
                        `INSERT INTO ventas (usuario_id, pedido_id, total, metodo_pago, estado, fecha)
                         VALUES (?, ?, ?, ?, ?, ?)`,
                        [cajero, pedidoId, total, metodo, ventaEstado, datetime]
                    );
                    await conn.query(
                        `INSERT INTO facturas (pedido_id, venta_id, cliente, subtotal, impuesto, total, estado, fecha)
                         VALUES (?, ?, ?, ?, 0, ?, ?, ?)`,
                        [pedidoId, vRes.insertId, cliente, total, total, facturaEstado, datetime]
                    );
                } else {
                    const [vRes] = await conn.query(
                        `INSERT INTO ventas (usuario_id, pedido_id, total, metodo_pago, estado, fecha)
                         VALUES (?, ?, ?, 'otro', 'pendiente', ?)`,
                        [cajero, pedidoId, total, datetime]
                    );
                    await conn.query(
                        `INSERT INTO facturas (pedido_id, venta_id, cliente, subtotal, impuesto, total, estado, fecha)
                         VALUES (?, ?, ?, ?, 0, ?, 'pendiente', ?)`,
                        [pedidoId, vRes.insertId, cliente, total, total, datetime]
                    );
                }

                if (estado === 'completado') { dayRevenue += total; dayCompleted++; }
                dayPedidos++;

                // Safety valve
                if (dayPedidos >= 200) break;
            }

            // Daily inventory usage (salidas during cooking)
            for (const mpId of mpIds) {
                if (Math.random() > 0.15) {
                    await conn.query(
                        `INSERT INTO inventario (materia_prima_id, cantidad, movimiento, descripcion, usuario_id, fecha)
                         VALUES (?, ?, 'salida', 'Consumo del día - cocina', ?, ?)`,
                        [mpId, rand(3, 12), pick(allUsers).id,
                         ts(day.date, rand(12,14), rand(0,59), 0)]
                    );
                }
            }

            grandTotal  += dayRevenue;
            totalPedidos += dayPedidos;
            console.log(
                `✔ ${day.label} (${day.date}) | pedidos: ${dayPedidos} (${dayCompleted} completados)` +
                ` | ingresos: $${dayRevenue.toLocaleString('es-CO')}`
            );
        }

        // ── Weekly restocks ────────────────────────────────────────────────────
        for (const [fecha, desc] of [
            ['2026-05-19 09:00:00', 'Reabastecimiento inicio semana 2'],
            ['2026-05-25 09:00:00', 'Reabastecimiento fin de temporada'],
        ]) {
            for (const mpId of mpIds) {
                if (Math.random() > 0.15) {
                    await conn.query(
                        `INSERT INTO inventario (materia_prima_id, cantidad, movimiento, descripcion, usuario_id, fecha)
                         VALUES (?, ?, 'entrada', ?, ?, ?)`,
                        [mpId, rand(20, 50), desc, adminId, fecha]
                    );
                }
            }
        }

        await conn.commit();
        console.log('─'.repeat(60));
        console.log(`✅ Seed completado!`);
        console.log(`   Total pedidos : ${totalPedidos}`);
        console.log(`   Total ingresos: $${grandTotal.toLocaleString('es-CO')} COP`);
        console.log(`   Sem 1 aprox   : ~$${Math.round(grandTotal * days.slice(0,5).reduce((s,d)=>s+d.target,0) / days.reduce((s,d)=>s+d.target,0)).toLocaleString('es-CO')}`);

    } catch (err) {
        await conn.rollback();
        console.error('❌ Error en seed:', err.message);
        process.exit(1);
    } finally {
        conn.release();
        process.exit(0);
    }
}

main();
