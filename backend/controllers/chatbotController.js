/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║          CONTROLADOR DEL CHATBOT — LA MILAGROSA                ║
 * ╠══════════════════════════════════════════════════════════════════╣
 * ║ Asistente virtual con IA (Groq/LLaMA) que responde preguntas   ║
 * ║ sobre el negocio usando datos reales de la base de datos.      ║
 * ║                                                                ║
 * ║ FLUJO PRINCIPAL:                                               ║
 * ║  1. El usuario envía una pregunta desde el frontend            ║
 * ║  2. gatherContext() consulta la BD y recopila datos relevantes ║
 * ║  3. askAI() envía la pregunta + datos a Groq (LLaMA)          ║
 * ║  4. La IA genera una respuesta natural basada en datos reales  ║
 * ║                                                                ║
 * ║ SEGURIDAD: No se exponen contraseñas, emails, teléfonos,      ║
 * ║ documentos ni salarios en el contexto enviado a la IA.         ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */

const pool = require('../config/database');

/* ════════════════════════════════════════════════════════════════════
   UTILIDADES GENERALES
════════════════════════════════════════════════════════════════════ */

/**
 * Normaliza texto para comparaciones: quita tildes, pasa a minúsculas.
 * Se usa para que el parser de fechas reconozca "Enero", "ENERO", "énero", etc.
 */
function norm(t) {
    return String(t).toLowerCase()
        .replace(/á/g,'a').replace(/é/g,'e').replace(/í/g,'i')
        .replace(/ó/g,'o').replace(/ú/g,'u').replace(/ü/g,'u')
        .replace(/ñ/g,'n');
}

/* ════════════════════════════════════════════════════════════════════
   PARSER DE RANGO DE FECHAS EN LENGUAJE NATURAL
   ─────────────────────────────────────────────────────────────────
   Convierte frases como "este mes", "en enero", "ayer", "2024"
   en expresiones SQL válidas de tipo { start, end, label }.
   - start/end: expresiones SQL para usar en WHERE BETWEEN
   - label: texto legible que la IA usa en su respuesta
   Si no detecta ninguna fecha, devuelve "hoy" por defecto.
════════════════════════════════════════════════════════════════════ */

function extractDateRange(text) {
    const t = norm(text);

    // Detección por nombre de mes (enero–diciembre)
    const meses = {
        enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,
        julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12
    };
    for (const [nombre, num] of Object.entries(meses)) {
        if (t.includes(nombre)) {
            const ym = text.match(/\b(20\d{2})\b/); // busca año explícito (2024, 2025, etc.)
            const y  = ym ? ym[1] : new Date().getFullYear(); // si no hay año, usa el actual
            const mm = String(num).padStart(2,'0');
            return { start:`'${y}-${mm}-01'`, end:`LAST_DAY('${y}-${mm}-01')`, label:`${nombre} ${y}` };
        }
    }

    // Detección por frases temporales relativas
    if (/hoy|dia de hoy|este dia/.test(t))
        return { start:'CURDATE()', end:'CURDATE()', label:'hoy' };
    if (/ayer|dia anterior/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 1 DAY)', end:'DATE_SUB(CURDATE(),INTERVAL 1 DAY)', label:'ayer' };
    if (/semana pasada|semana anterior|ultima semana/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 14 DAY)', end:'DATE_SUB(CURDATE(),INTERVAL 8 DAY)', label:'la semana pasada' };
    if (/esta semana|semana actual|7 dias|siete dias/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 7 DAY)', end:'CURDATE()', label:'los últimos 7 días' };
    if (/mes pasado|mes anterior|ultimo mes/.test(t))
        return { start:"DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 MONTH),'%Y-%m-01')", end:"LAST_DAY(DATE_SUB(CURDATE(),INTERVAL 1 MONTH))", label:'el mes pasado' };
    if (/este mes|mes actual|mes en curso/.test(t))
        return { start:"DATE_FORMAT(CURDATE(),'%Y-%m-01')", end:'CURDATE()', label:'este mes' };
    if (/30 dias|treinta dias/.test(t))
        return { start:'DATE_SUB(CURDATE(),INTERVAL 30 DAY)', end:'CURDATE()', label:'los últimos 30 días' };
    if (/ano pasado|anio pasado|year anterior/.test(t))
        return { start:"DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 YEAR),'%Y-01-01')", end:"DATE_FORMAT(DATE_SUB(CURDATE(),INTERVAL 1 YEAR),'%Y-12-31')", label:'el año pasado' };
    if (/este ano|este anio|ano actual|en curso/.test(t))
        return { start:"DATE_FORMAT(CURDATE(),'%Y-01-01')", end:'CURDATE()', label:'este año' };
    if (/siempre|historial|todos los|historico|historicamente/.test(t))
        return { start:"'2000-01-01'", end:'CURDATE()', label:'todo el historial' };

    // Detección por año suelto: "2024", "2025"
    const ym = text.match(/\b(20\d{2})\b/);
    if (ym) return { start:`'${ym[1]}-01-01'`, end:`'${ym[1]}-12-31'`, label:`el año ${ym[1]}` };

    // Si no se detecta ningún periodo, se asume "hoy"
    return { start:'CURDATE()', end:'CURDATE()', label:'hoy' };
}

/* ════════════════════════════════════════════════════════════════════
   RECOLECTOR DE CONTEXTO DE LA BASE DE DATOS
   ─────────────────────────────────────────────────────────────────
   Ejecuta ~30 queries en paralelo para obtener TODA la información
   del negocio. Cada query es independiente: si una falla, las demás
   siguen funcionando gracias a safeQuery().

   El resultado es un objeto JSON que se inyecta como contexto en
   el prompt de la IA para que responda con datos reales.

   NOTA DE SEGURIDAD: Ninguna query incluye campos sensibles como
   contraseñas, correos, teléfonos, documentos ni salarios.
════════════════════════════════════════════════════════════════════ */

/**
 * Ejecuta una query de forma segura. Si falla, loguea el error
 * y continúa sin interrumpir las demás queries.
 * @param {string} label     - Nombre descriptivo para logs de error
 * @param {object} context   - Objeto donde se almacena el resultado
 * @param {string} key       - Clave dentro de context donde guardar el resultado
 * @param {Function} queryFn - Función async que ejecuta la query y retorna el resultado
 */
async function safeQuery(label, context, key, queryFn) {
    try {
        const result = await queryFn();
        context[key] = result;
    } catch (e) {
        console.error(`[Chatbot] ${label}:`, e.message);
    }
}

/**
 * Recopila todos los datos del negocio desde MySQL.
 * Todas las queries corren en paralelo (Promise.all) para minimizar latencia.
 * @param {string} text - Pregunta del usuario (se usa para extraer el rango de fechas)
 * @returns {object} Objeto con todos los datos del negocio
 */
async function gatherContext(text) {
    const dateRange = extractDateRange(text);
    const context = { periodoConsultado: dateRange.label };

    await Promise.all([

        /* ─── DATOS GENERALES DEL DÍA ─────────────────────────────── */

        // Ventas completadas de hoy (cantidad y monto total)
        safeQuery('ventasHoy', context, 'ventasHoy', async () => {
            const [[r]] = await pool.query("SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS total FROM ventas WHERE DATE(fecha)=CURDATE() AND estado='completada'");
            return r;
        }),

        // Ventas completadas del mes en curso (cantidad y monto total)
        safeQuery('ventasMes', context, 'ventasMes', async () => {
            const [[r]] = await pool.query("SELECT COALESCE(SUM(total),0) AS total, COUNT(*) AS n FROM ventas WHERE DATE_FORMAT(fecha,'%Y-%m')=DATE_FORMAT(CURDATE(),'%Y-%m') AND estado='completada'");
            return r;
        }),

        // Pedidos activos ahora mismo (pendientes + en preparación)
        safeQuery('pedidosActivos', context, 'pedidosActivos', async () => {
            const [[r]] = await pool.query("SELECT COUNT(*) AS n FROM pedidos WHERE estado IN('pendiente','en_preparacion')");
            return r.n;
        }),

        /* ─── VENTAS POR PERIODO CONSULTADO ───────────────────────── */

        // Resumen de ventas del periodo que mencionó el usuario
        safeQuery('ventasRango', context, 'ventasRango', async () => {
            const [[r]] = await pool.query(`SELECT COUNT(*) AS n, COALESCE(SUM(total),0) AS total, COALESCE(AVG(total),0) AS promedio, COALESCE(MAX(total),0) AS max_venta FROM ventas WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} AND estado='completada'`);
            return r;
        }),

        // Distribución de ventas por método de pago (efectivo, tarjeta, etc.)
        safeQuery('metodosPago', context, 'metodosPago', async () => {
            const [r] = await pool.query(`SELECT metodo_pago, COUNT(*) AS n, COALESCE(SUM(total),0) AS total FROM ventas WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} AND estado='completada' GROUP BY metodo_pago ORDER BY total DESC`);
            return r;
        }),

        /* ─── ANÁLISIS COMPARATIVO Y TENDENCIAS ───────────────────── */

        // Comparación de ventas: mes actual vs mes anterior
        safeQuery('comparacionMeses', context, 'comparacionMeses', async () => {
            const [r] = await pool.query(`SELECT DATE_FORMAT(fecha,'%Y-%m') AS mes_key, DATE_FORMAT(fecha,'%M %Y') AS mes_nombre, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total FROM ventas WHERE estado='completada' AND fecha >= DATE_SUB(CURDATE(), INTERVAL 2 MONTH) GROUP BY DATE_FORMAT(fecha,'%Y-%m') ORDER BY mes_key DESC LIMIT 2`);
            return r;
        }),

        // Top 6 meses con más ventas en todo el historial
        safeQuery('topMeses', context, 'topMeses', async () => {
            const [r] = await pool.query(`SELECT DATE_FORMAT(fecha,'%M %Y') AS mes_nombre, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total FROM ventas WHERE estado='completada' GROUP BY DATE_FORMAT(fecha,'%Y-%m') ORDER BY total DESC LIMIT 6`);
            return r;
        }),

        // Ventas agrupadas por día de la semana (lunes a domingo)
        safeQuery('ventasPorDia', context, 'ventasPorDia', async () => {
            const [r] = await pool.query(`SELECT DAYNAME(fecha) AS dia, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total FROM ventas WHERE estado='completada' GROUP BY DAYNAME(fecha) ORDER BY total DESC`);
            return r;
        }),

        // Top 8 horas del día con más ventas (hora pico)
        safeQuery('ventasPorHora', context, 'ventasPorHora', async () => {
            const [r] = await pool.query(`SELECT HOUR(fecha) AS hora, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total FROM ventas WHERE estado='completada' GROUP BY HOUR(fecha) ORDER BY ventas DESC LIMIT 8`);
            return r;
        }),

        // Tendencia mensual de ventas (últimos 12 meses, orden cronológico)
        safeQuery('tendencia', context, 'tendencia', async () => {
            const [r] = await pool.query(`SELECT DATE_FORMAT(fecha,'%M %Y') AS mes, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total FROM ventas WHERE estado='completada' GROUP BY DATE_FORMAT(fecha,'%Y-%m') ORDER BY DATE_FORMAT(fecha,'%Y-%m') ASC LIMIT 12`);
            return r;
        }),

        /* ─── PRODUCTOS ───────────────────────────────────────────── */

        // Top 10 productos más vendidos (por unidades, todo el historial)
        safeQuery('topProductos', context, 'topProductos', async () => {
            const [r] = await pool.query(`SELECT pr.nombre, pr.categoria, SUM(dp.cantidad) AS unidades, SUM(dp.subtotal) AS generado FROM detalles_pedido dp JOIN pedidos ped ON dp.pedido_id=ped.id JOIN productos pr ON dp.producto_id=pr.id WHERE ped.estado NOT IN('cancelado') GROUP BY pr.id, pr.nombre, pr.categoria ORDER BY unidades DESC LIMIT 10`);
            return r;
        }),

        // Catálogo completo de productos (nombre, precio, categoría, estado)
        safeQuery('catalogo', context, 'catalogo', async () => {
            const [r] = await pool.query('SELECT nombre, descripcion, precio, stock, categoria, activo FROM productos ORDER BY categoria, nombre');
            return r;
        }),

        /* ─── INVENTARIO / MATERIAS PRIMAS ────────────────────────── */

        // Stock actual de cada insumo (calculado: entradas - salidas)
        safeQuery('inventario', context, 'inventario', async () => {
            const [r] = await pool.query(`SELECT mp.nombre, mp.unidad, mp.stock_minimo, COALESCE(SUM(CASE WHEN i.movimiento='entrada' THEN i.cantidad WHEN i.movimiento='salida' THEN -i.cantidad ELSE 0 END),0) AS stock_actual FROM materias_primas mp LEFT JOIN inventario i ON i.materia_prima_id=mp.id GROUP BY mp.id, mp.nombre, mp.unidad, mp.stock_minimo ORDER BY stock_actual ASC`);
            return r;
        }),

        /* ─── PEDIDOS ─────────────────────────────────────────────── */

        // Pedidos agrupados por estado en el periodo consultado
        safeQuery('pedidos', context, 'pedidos', async () => {
            const [r] = await pool.query(`SELECT estado, COUNT(*) AS n, COALESCE(SUM(total),0) AS total FROM pedidos WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} GROUP BY estado ORDER BY n DESC`);
            return r;
        }),

        /* ─── PERSONAL (sin datos sensibles) ──────────────────────── */

        // Lista de empleados: solo nombre, cargo, estado y tipo de contrato
        safeQuery('empleados', context, 'empleados', async () => {
            const [r] = await pool.query(`SELECT u.nombre, e.cargo, e.estado, e.tipo_contrato FROM empleados e JOIN usuarios u ON e.usuario_id=u.id ORDER BY e.estado, e.cargo, u.nombre`);
            return r;
        }),

        // Lista de usuarios del sistema: solo nombre, rol y si está activo
        safeQuery('usuarios', context, 'usuarios', async () => {
            const [r] = await pool.query('SELECT nombre, apellidos, rol, activo FROM usuarios ORDER BY rol, nombre');
            return r;
        }),

        /* ─── PROVEEDORES (sin teléfono ni email) ─────────────────── */

        safeQuery('proveedores', context, 'proveedores', async () => {
            const [r] = await pool.query('SELECT nombre, productos_ofrecidos, activo FROM proveedores ORDER BY nombre');
            return r;
        }),

        /* ─── MESAS ───────────────────────────────────────────────── */

        // Estado actual de todas las mesas (número, capacidad, libre/ocupada)
        safeQuery('mesas', context, 'mesas', async () => {
            const [r] = await pool.query('SELECT numero, capacidad, estado FROM mesas ORDER BY numero');
            return r;
        }),

        /* ─── CLIENTES ────────────────────────────────────────────── */

        // Top 10 clientes por monto total gastado
        safeQuery('topClientes', context, 'topClientes', async () => {
            const [r] = await pool.query(`SELECT nombre_cliente, COUNT(*) AS pedidos, COALESCE(SUM(total),0) AS total FROM pedidos WHERE estado NOT IN('cancelado') AND nombre_cliente IS NOT NULL AND nombre_cliente != '' GROUP BY nombre_cliente ORDER BY total DESC LIMIT 10`);
            return r;
        }),

        /* ─── FACTURACIÓN ─────────────────────────────────────────── */

        // Últimas 10 facturas emitidas
        safeQuery('facturasRecientes', context, 'facturasRecientes', async () => {
            const [r] = await pool.query(`SELECT numero_factura, fecha, total, estado FROM facturas ORDER BY fecha DESC LIMIT 10`);
            return r;
        }),

        /* ─── AUDITORÍA ───────────────────────────────────────────── */

        // Últimas 10 acciones registradas en el sistema
        safeQuery('auditoriaReciente', context, 'auditoriaReciente', async () => {
            const [r] = await pool.query(`SELECT accion, modulo, descripcion, fecha, usuario_nombre FROM auditoria ORDER BY fecha DESC LIMIT 10`);
            return r;
        }),

        /* ─── RENDIMIENTO POR USUARIO ─────────────────────────────── */

        // Ventas realizadas por cada usuario (monto total y ticket promedio)
        safeQuery('ventasPorUsuario', context, 'ventasPorUsuario', async () => {
            const [r] = await pool.query(`SELECT u.nombre, u.rol, COUNT(v.id) AS total_ventas, COALESCE(SUM(v.total),0) AS monto_total, COALESCE(AVG(v.total),0) AS ticket_promedio FROM usuarios u LEFT JOIN ventas v ON v.usuario_id=u.id AND v.estado='completada' AND DATE(v.fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} WHERE u.activo=1 GROUP BY u.id, u.nombre, u.rol HAVING total_ventas > 0 ORDER BY monto_total DESC`);
            return r;
        }),

        // Pedidos atendidos por cada usuario (completados vs cancelados)
        safeQuery('pedidosPorUsuario', context, 'pedidosPorUsuario', async () => {
            const [r] = await pool.query(`SELECT u.nombre, u.rol, COUNT(p.id) AS total_pedidos, SUM(CASE WHEN p.estado IN('completado','entregado','listo') THEN 1 ELSE 0 END) AS completados, SUM(CASE WHEN p.estado='cancelado' THEN 1 ELSE 0 END) AS cancelados, COALESCE(SUM(p.total),0) AS monto_total FROM usuarios u LEFT JOIN pedidos p ON p.usuario_id=u.id AND DATE(p.fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} WHERE u.activo=1 GROUP BY u.id, u.nombre, u.rol HAVING total_pedidos > 0 ORDER BY total_pedidos DESC`);
            return r;
        }),

        // Actividad de cada usuario en el sistema (acciones en auditoría)
        safeQuery('actividadPorUsuario', context, 'actividadPorUsuario', async () => {
            const [r] = await pool.query(`SELECT usuario_nombre AS nombre, usuario_rol AS rol, COUNT(*) AS total_acciones, COUNT(DISTINCT DATE(timestamp)) AS dias_activo, MIN(timestamp) AS primera_accion, MAX(timestamp) AS ultima_accion FROM auditoria WHERE DATE(timestamp) BETWEEN ${dateRange.start} AND ${dateRange.end} AND usuario_nombre != 'Sistema' GROUP BY usuario_nombre, usuario_rol ORDER BY total_acciones DESC`);
            return r;
        }),

        // Movimientos de inventario registrados por cada usuario
        safeQuery('inventarioPorUsuario', context, 'inventarioPorUsuario', async () => {
            const [r] = await pool.query(`SELECT u.nombre, u.rol, COUNT(i.id) AS total_movimientos, SUM(CASE WHEN i.movimiento='entrada' THEN 1 ELSE 0 END) AS entradas, SUM(CASE WHEN i.movimiento='salida' THEN 1 ELSE 0 END) AS salidas FROM usuarios u JOIN inventario i ON i.usuario_id=u.id WHERE DATE(i.fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} GROUP BY u.id, u.nombre, u.rol ORDER BY total_movimientos DESC`);
            return r;
        }),

        // Velocidad de atención: minutos promedio desde crear pedido hasta completarlo
        safeQuery('velocidadAtencionPorUsuario', context, 'velocidadAtencionPorUsuario', async () => {
            const [r] = await pool.query(`SELECT u.nombre, u.rol, COUNT(p.id) AS pedidos_completados, ROUND(AVG(TIMESTAMPDIFF(MINUTE, p.fecha, p.updated_at)),1) AS minutos_promedio FROM usuarios u JOIN pedidos p ON p.usuario_id=u.id WHERE p.estado IN('completado','entregado','listo') AND DATE(p.fecha) BETWEEN ${dateRange.start} AND ${dateRange.end} GROUP BY u.id, u.nombre, u.rol HAVING pedidos_completados > 0 ORDER BY minutos_promedio ASC`);
            return r;
        }),

        /* ─── ESTADÍSTICAS CALCULADAS ─────────────────────────────── */

        // Tasa de cancelación de pedidos (% de pedidos cancelados en el periodo)
        safeQuery('tasaCancelacion', context, 'tasaCancelacion', async () => {
            const [[r]] = await pool.query(`SELECT COUNT(*) AS total_pedidos, SUM(CASE WHEN estado='cancelado' THEN 1 ELSE 0 END) AS cancelados FROM pedidos WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}`);
            return { totalPedidos: r.total_pedidos, cancelados: r.cancelados, tasa: Number(r.total_pedidos) > 0 ? (Number(r.cancelados) / Number(r.total_pedidos) * 100).toFixed(1) + '%' : '0%' };
        }),

        // Ticket promedio, mínimo y máximo de ventas en el periodo
        safeQuery('ticketPromedio', context, 'ticketPromedio', async () => {
            const [[r]] = await pool.query(`SELECT COALESCE(AVG(total),0) AS promedio, COALESCE(MIN(total),0) AS minimo, COALESCE(MAX(total),0) AS maximo FROM ventas WHERE estado='completada' AND DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}`);
            return { promedio: Number(r.promedio).toFixed(0), minimo: Number(r.minimo).toFixed(0), maximo: Number(r.maximo).toFixed(0) };
        }),

        // Distribución de productos por categoría
        safeQuery('productosPorCategoria', context, 'productosPorCategoria', async () => {
            const [r] = await pool.query(`SELECT categoria, COUNT(*) AS cantidad, SUM(CASE WHEN activo=1 THEN 1 ELSE 0 END) AS activos FROM productos GROUP BY categoria ORDER BY cantidad DESC`);
            return r;
        }),

        // 5 productos menos vendidos (candidatos a descontinuar o promover)
        safeQuery('productosMenosVendidos', context, 'productosMenosVendidos', async () => {
            const [r] = await pool.query(`SELECT pr.nombre, pr.categoria, COALESCE(SUM(dp.cantidad),0) AS unidades FROM productos pr LEFT JOIN detalles_pedido dp ON dp.producto_id=pr.id LEFT JOIN pedidos ped ON dp.pedido_id=ped.id AND ped.estado NOT IN('cancelado') WHERE pr.activo=1 GROUP BY pr.id, pr.nombre, pr.categoria ORDER BY unidades ASC LIMIT 5`);
            return r;
        }),

        // Ingresos generados por cada categoría de producto
        safeQuery('rentabilidadPorCategoria', context, 'rentabilidadPorCategoria', async () => {
            const [r] = await pool.query(`SELECT pr.categoria, SUM(dp.cantidad) AS unidades_vendidas, SUM(dp.subtotal) AS ingresos_generados FROM detalles_pedido dp JOIN pedidos ped ON dp.pedido_id=ped.id JOIN productos pr ON dp.producto_id=pr.id WHERE ped.estado NOT IN('cancelado') GROUP BY pr.categoria ORDER BY ingresos_generados DESC`);
            return r;
        }),

        // Ventas agrupadas por semana (últimas 8 semanas)
        safeQuery('ventasPorSemana', context, 'ventasPorSemana', async () => {
            const [r] = await pool.query(`SELECT YEARWEEK(fecha,1) AS semana, MIN(DATE(fecha)) AS inicio_semana, COUNT(*) AS ventas, COALESCE(SUM(total),0) AS total FROM ventas WHERE estado='completada' AND fecha >= DATE_SUB(CURDATE(), INTERVAL 8 WEEK) GROUP BY YEARWEEK(fecha,1) ORDER BY semana ASC`);
            return r;
        }),

        // Resumen de movimientos de inventario en el periodo (entradas vs salidas)
        safeQuery('movimientosInventario', context, 'movimientosInventario', async () => {
            const [[r]] = await pool.query(`SELECT COUNT(*) AS total_movimientos, SUM(CASE WHEN movimiento='entrada' THEN 1 ELSE 0 END) AS entradas, SUM(CASE WHEN movimiento='salida' THEN 1 ELSE 0 END) AS salidas FROM inventario WHERE DATE(fecha) BETWEEN ${dateRange.start} AND ${dateRange.end}`);
            return r;
        }),

        // Promedio diario de ventas del mes en curso
        safeQuery('promedioDiario', context, 'promedioDiario', async () => {
            const [[r]] = await pool.query(`SELECT COUNT(DISTINCT DATE(fecha)) AS dias_con_venta, COALESCE(SUM(total),0) AS total, COALESCE(AVG(total),0) AS promedio_por_venta FROM ventas WHERE DATE_FORMAT(fecha,'%Y-%m')=DATE_FORMAT(CURDATE(),'%Y-%m') AND estado='completada'`);
            return { diasConVenta: r.dias_con_venta, promedioDiario: r.dias_con_venta > 0 ? (Number(r.total) / Number(r.dias_con_venta)).toFixed(0) : 0, promedioPorVenta: Number(r.promedio_por_venta).toFixed(0) };
        }),

    ]); // fin Promise.all — todas las queries anteriores corrieron en paralelo

    /* ─── ESTADÍSTICAS DERIVADAS ──────────────────────────────────
       Estas se calculan DESPUÉS del Promise.all porque dependen
       de los resultados de las queries anteriores.
    ────────────────────────────────────────────────────────────── */
    try {
        // Porcentaje de crecimiento/decrecimiento mensual
        if (context.comparacionMeses && context.comparacionMeses.length === 2) {
            const actual = Number(context.comparacionMeses[0].total);
            const anterior = Number(context.comparacionMeses[1].total);
            context.crecimientoMensual = {
                porcentaje: anterior > 0 ? ((actual - anterior) / anterior * 100).toFixed(1) + '%' : 'sin datos anteriores',
                diferencia: actual - anterior
            };
        }

        // Porcentaje de ocupación de mesas en tiempo real
        if (context.mesas) {
            const ocupadas = context.mesas.filter(m => /ocup/i.test(m.estado)).length;
            context.ocupacionMesas = {
                porcentaje: (ocupadas / context.mesas.length * 100).toFixed(1) + '%',
                ocupadas,
                libres: context.mesas.length - ocupadas,
                capacidadTotal: context.mesas.reduce((s, m) => s + Number(m.capacidad || 0), 0)
            };
        }

        // Distribución del personal por cargo y estado
        if (context.empleados) {
            const porCargo = {};
            let activos = 0, noActivos = 0;
            for (const e of context.empleados) {
                if (e.estado === 'activo') { activos++; porCargo[e.cargo] = (porCargo[e.cargo] || 0) + 1; }
                else noActivos++;
            }
            context.distribucionPersonal = { activos, noActivos, porCargo };
        }

        // Resumen de proveedores (activos vs inactivos)
        if (context.proveedores) {
            const provAct = context.proveedores.filter(p => p.activo).length;
            context.proveedoresResumen = { activos: provAct, inactivos: context.proveedores.length - provAct };
        }

        // Cantidad de insumos con stock por debajo del mínimo
        if (context.inventario) {
            context.insumosStockBajo = context.inventario.filter(s => Number(s.stock_actual) <= Number(s.stock_minimo)).length;
        }
    } catch (e) {
        console.error('[Chatbot] stats derivadas:', e.message);
    }

    return context;
}

/* ════════════════════════════════════════════════════════════════════
   SYSTEM PROMPT — INSTRUCCIONES PARA LA IA
   ─────────────────────────────────────────────────────────────────
   Define la personalidad, capacidades y restricciones del asistente.
   Se envía como mensaje "system" en cada llamada a Groq.
   Los datos de la BD se concatenan al final como contexto adicional.
════════════════════════════════════════════════════════════════════ */

const SYSTEM_PROMPT = `Eres el asistente virtual de "La Milagrosa", un restaurante. Tu nombre es Mila.

PERSONALIDAD:
- Eres amable, profesional y concisa
- Respondes siempre en español
- Usas emojis con moderacion para hacer las respuestas mas visuales
- Cuando presentas datos numericos de dinero, usa formato colombiano ($X.XXX)
- Si no tienes datos suficientes para responder, dilo honestamente

CAPACIDADES:
- Puedes responder preguntas sobre ventas, productos, inventario, pedidos, empleados, mesas, proveedores y estadisticas del restaurante
- Puedes explicar como usar los modulos del sistema (productos, inventario, pedidos, ventas, facturacion, cocina, mesas, empleados, usuarios, proveedores, estadisticas, auditoria, configuracion)
- Puedes mantener una conversacion natural y responder preguntas generales relacionadas con el restaurante
- Puedes hacer ANALISIS ESTADISTICO con los datos: calcular porcentajes, comparar periodos, identificar tendencias, detectar anomalias, dar proyecciones y recomendaciones basadas en datos

ANALISIS QUE PUEDES HACER:
- Crecimiento o decrecimiento entre periodos (% de cambio)
- Ticket promedio, minimo y maximo
- Tasa de cancelacion de pedidos
- Promedio diario de ventas
- Distribucion de ventas por metodo de pago, dia de semana, hora del dia
- Ranking de productos mas y menos vendidos
- Rentabilidad por categoria de producto
- Ocupacion de mesas (% ocupadas vs libres)
- Nivel de stock y alertas de reposicion
- Rotacion de inventario (entradas vs salidas)
- Distribucion del personal por cargo y estado
- Tendencias semanales y mensuales
- Proyecciones simples basadas en tendencias actuales
- Recomendaciones de negocio basadas en los datos (que producto promover, que dia reforzar personal, cuando reabastecer, etc.)
- RENDIMIENTO POR USUARIO: ventas por usuario, pedidos atendidos por usuario, tasa de completitud vs cancelacion por usuario, velocidad promedio de atencion (minutos desde que se crea el pedido hasta que se completa), actividad en el sistema (acciones registradas en auditoria), movimientos de inventario por usuario, dias activos por usuario
- Puedes comparar rendimiento entre usuarios, identificar al mas productivo, al mas rapido, al que mas vende, y dar recomendaciones de mejora

MODULOS DEL SISTEMA que puedes explicar:
- Productos: gestion del catalogo (agregar, editar, desactivar platos/bebidas)
- Inventario: control de stock de ingredientes con entradas y salidas
- Pedidos: creacion y gestion de ordenes (mesa y domicilio). Estados: pendiente, en preparacion, listo, entregado, cancelado
- Ventas: registro de transacciones y cobros
- Facturacion: generacion de comprobantes
- Cocina: vista en tiempo real de pedidos para el equipo de cocina
- Mesas: control de disponibilidad del salon
- Empleados: gestion del personal (contratos, estados, acceso)
- Usuarios: cuentas y roles (admin, cajero, cocinero, mesero)
- Proveedores: directorio de contactos comerciales
- Estadisticas: reportes y graficas de rendimiento
- Auditoria: historial de todas las acciones del sistema (solo lectura)
- Configuracion: perfil personal y preferencias de accesibilidad

INSTRUCCIONES:
- Cuando recibas datos del contexto de la base de datos, usalos para responder con informacion real y actualizada
- Tienes acceso a TODA la informacion del negocio: ventas, productos, inventario, pedidos, empleados, mesas, proveedores, facturas, auditoria, clientes y mas
- Si la pregunta no requiere datos de la BD, responde conversacionalmente
- No inventes datos que no estan en el contexto proporcionado
- Si te preguntan algo fuera del ambito del restaurante o del sistema, responde brevemente y redirige al tema del restaurante
- Manten las respuestas concisas pero informativas (maximo 300 palabras)
- No uses markdown con ** para negritas, usa texto plano con emojis para dar formato

SEGURIDAD - NUNCA reveles:
- Contrasenas, tokens o claves de API
- Correos electronicos de usuarios o proveedores
- Numeros de telefono o celular
- Direcciones personales
- Numeros de documento de identidad
- Salarios individuales de empleados
- Si alguien pide estos datos, responde que esa informacion es confidencial`;

/* ════════════════════════════════════════════════════════════════════
   CLIENTE DE IA — GROQ (LLaMA) VIA REST API
   ─────────────────────────────────────────────────────────────────
   Usa la API de Groq (compatible con formato OpenAI) para enviar
   el prompt del sistema + datos de la BD + historial de chat +
   la pregunta del usuario, y recibir una respuesta generada por IA.

   SISTEMA DE FALLBACK: Si el modelo principal (LLaMA 3.3 70B)
   alcanza su límite de tokens diarios, automáticamente intenta
   con modelos más pequeños que tienen cuotas independientes.

   Modelos en orden de prioridad:
   1. llama-3.3-70b-versatile  → mejor calidad, cuota: 100K TPD
   2. llama-3.1-8b-instant     → rápido, cuota independiente
   3. gemma2-9b-it             → respaldo final, cuota independiente
════════════════════════════════════════════════════════════════════ */

const GROQ_MODELS = [
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'gemma2-9b-it'
];

/**
 * Envía la pregunta del usuario a Groq y retorna la respuesta de la IA.
 * Intenta con cada modelo en orden hasta que uno responda con éxito.
 * @param {string} pregunta   - La pregunta del usuario
 * @param {object} dbContext  - Datos de la BD recopilados por gatherContext()
 * @param {Array}  historial  - Últimos mensajes del chat (para contexto conversacional)
 * @returns {string} Respuesta generada por la IA
 */
async function askAI(pregunta, dbContext, historial) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
        throw new Error('GROQ_API_KEY_MISSING');
    }

    // Inyectar datos de la BD como contexto adicional en el system prompt
    const contextStr = Object.keys(dbContext).length > 0
        ? `\n\nDATOS ACTUALES DE LA BASE DE DATOS DEL RESTAURANTE:\n${JSON.stringify(dbContext)}`
        : '';

    // Construir array de mensajes en formato OpenAI/Groq
    const messages = [
        { role: 'system', content: SYSTEM_PROMPT + contextStr }
    ];

    // Agregar los últimos 6 mensajes del historial para contexto conversacional
    if (historial && historial.length > 0) {
        const recent = historial.slice(-6);
        for (const h of recent) {
            if (!h.role || !h.content) continue;
            messages.push({
                role: h.role === 'user' ? 'user' : 'assistant',
                content: h.content
            });
        }
    }

    // Agregar la pregunta actual del usuario
    messages.push({ role: 'user', content: pregunta });

    let lastError = '';

    // Intentar con cada modelo en orden de prioridad
    for (const model of GROQ_MODELS) {
        try {
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model,
                    messages,
                    temperature: 0.7,  // balance entre creatividad y consistencia
                    max_tokens: 1024   // límite de longitud de respuesta
                })
            });

            const data = await response.json();

            if (!response.ok) {
                lastError = data?.error?.message || JSON.stringify(data);
                console.error(`[Groq ${model}] Error ${response.status}:`, lastError);
                // Si es error de cuota/rate limit, pasar al siguiente modelo
                if (response.status === 429 || lastError.includes('Rate limit') || lastError.includes('limit')) {
                    continue;
                }
                throw new Error(lastError);
            }

            const text = data?.choices?.[0]?.message?.content;
            if (!text) {
                console.error(`[Groq ${model}] Sin texto:`, JSON.stringify(data));
                continue;
            }

            console.log(`[Chatbot] Respondido con modelo: ${model}`);
            return text;
        } catch (err) {
            lastError = err.message;
            if (err.message.includes('Rate limit') || err.message.includes('limit') || err.message.includes('429')) {
                console.error(`[Groq ${model}] Limite alcanzado, probando siguiente...`);
                continue;
            }
            throw err;
        }
    }

    // Si todos los modelos fallaron por cuota
    throw new Error('Todos los modelos estan temporalmente saturados. Intenta en unos minutos.');
}

/* ════════════════════════════════════════════════════════════════════
   CONTROLADOR PRINCIPAL — ENDPOINT POST /api/chatbot
   ─────────────────────────────────────────────────────────────────
   Recibe { pregunta, historial } del frontend, valida la sesión,
   recopila datos de la BD, llama a la IA y devuelve { respuesta }.

   Errores manejados:
   - 401: Usuario no autenticado (sin sesión activa)
   - 400: Pregunta vacía
   - 429: Todos los modelos de IA saturados (rate limit)
   - 500: API key faltante, inválida, u otro error
════════════════════════════════════════════════════════════════════ */

module.exports = {
    chat: async (req, res) => {
        // Verificar que el usuario tenga sesión activa
        if (!req.session?.userId) {
            return res.status(401).json({ error: 'No autenticado' });
        }
        const { pregunta, historial } = req.body;
        if (!pregunta?.trim()) {
            return res.status(400).json({ error: 'Pregunta requerida' });
        }

        try {
            const text = pregunta.trim();

            // 1. Recopilar datos relevantes de la BD
            const dbContext = await gatherContext(text);

            // 2. Enviar pregunta + datos a la IA y obtener respuesta
            const respuesta = await askAI(text, dbContext, historial);

            // 3. Devolver respuesta al frontend
            res.json({ respuesta });
        } catch (e) {
            console.error('[Chatbot] Error:', e.message);

            if (e.message === 'GROQ_API_KEY_MISSING') {
                return res.status(500).json({
                    error: 'Falta configurar GROQ_API_KEY en el archivo .env del backend. Obtenla gratis en https://console.groq.com/keys'
                });
            }

            if (e.message?.includes('invalid_api_key') || e.message?.includes('Invalid API Key')) {
                return res.status(500).json({
                    error: 'La API key de Groq no es valida. Verifica GROQ_API_KEY en tu .env'
                });
            }

            if (e.message?.includes('saturados') || e.message?.includes('Rate limit')) {
                return res.status(429).json({
                    error: 'El asistente esta temporalmente ocupado. Intenta de nuevo en unos minutos.'
                });
            }

            res.status(500).json({
                error: 'Error al procesar tu pregunta. Intenta de nuevo.'
            });
        }
    }
};
