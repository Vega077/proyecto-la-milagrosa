# 🍔 La Milagrosa - Sistema de Gestión

Sistema de gestión para restaurante de comida rápida ubicado en Ocaña, Norte de Santander, Colombia.

## 📋 Tecnologías

### Backend
- Node.js
- Express.js
- MySQL (XAMPP)
- express-session
- bcrypt
- mysql2
- dotenv

### Frontend
- HTML5
- CSS3
- JavaScript Vanilla
- Font Awesome

## 🚀 Instalación

### Requisitos Previos
1. Node.js instalado
2. XAMPP con MySQL corriendo
3. Navegador web moderno

### Pasos de Instalación

1. **Clonar o copiar el proyecto**
   ```
   Copiar la carpeta del proyecto a tu ubicación deseada
   ```

2. **Iniciar MySQL en XAMPP**
   - Abrir XAMPP Control Panel
   - Iniciar Apache y MySQL
   - Asegurarse de que MySQL esté corriendo en el puerto 3306

3. **Instalar dependencias del backend**
   ```bash
   cd backend
   npm install
   ```

4. **Inicializar la base de datos**
   ```bash
   node init-db.js
   ```
   
   Esto creará:
   - La base de datos `lamilagrosa`
   - Todas las tablas necesarias
   - Usuario administrador por defecto
   - Productos de ejemplo

5. **Iniciar el servidor**
   ```bash
   node server.js
   ```
   
   O para desarrollo con auto-reload:
   ```bash
   npm run dev
   ```

## 🔑 Credenciales de Acceso

**Usuario Administrador:**
- Email: `admin@lamilagrosa.com`
- Contraseña: `admin123`

## 📁 Estructura del Proyecto

```
Proyecto Milagrosa/
├── backend/
│   ├── config/
│   │   └── database.js          # Configuración de MySQL
│   ├── controllers/
│   │   ├── authController.js    # Controlador de autenticación
│   │   ├── usuarioController.js # Controlador de usuarios
│   │   ├── productoController.js # Controlador de productos
│   │   └── dashboardController.js # Controlador del dashboard
│   ├── middlewares/
│   │   ├── auth.js              # Middleware de autenticación
│   │   ├── session.js           # Configuración de sesiones
│   │   └── validator.js         # Validaciones
│   ├── models/
│   │   ├── Usuario.js           # Modelo de usuarios
│   │   ├── Producto.js          # Modelo de productos
│   │   ├── Venta.js             # Modelo de ventas
│   │   ├── Pedido.js            # Modelo de pedidos
│   │   └── Inventario.js        # Modelo de inventario
│   ├── routes/
│   │   ├── auth.js              # Rutas de autenticación
│   │   ├── usuarios.js          # Rutas de usuarios
│   │   ├── productos.js         # Rutas de productos
│   │   └── dashboard.js         # Rutas del dashboard
│   ├── .env                     # Variables de entorno
│   ├── database.sql             # Script SQL
│   ├── init-db.js               # Script de inicialización
│   ├── package.json             # Dependencias
│   └── server.js                # Servidor principal
├── frontend/
│   ├── css/
│   │   ├── styles.css           # Estilos globales
│   │   ├── login.css            # Estilos de login
│   │   └── dashboard.css        # Estilos del dashboard
│   ├── js/
│   │   ├── login.js             # Lógica de login
│   │   └── dashboard.js         # Lógica del dashboard
│   ├── img/                     # Imágenes
│   ├── index.html               # Página principal
│   ├── login.html               # Página de login
│   └── dashboard.html           # Panel administrativo
└── README.md                    # Este archivo
```

## 🎨 Diseño Visual

El sistema utiliza una paleta de colores premium:
- **Negro**: `#0a0a0a` - Fondo principal
- **Dorado**: `#d4af37` - Acentos y elementos destacados
- **Rojo**: `#c41e3a` - Alertas y acciones importantes

## 🌐 URLs del Sistema

- **Página Principal**: http://localhost:3000
- **Login**: http://localhost:3000/login
- **Dashboard**: http://localhost:3000/dashboard

## 📊 Funcionalidades

### Sistema de Autenticación
- Login con correo y contraseña
- Sesiones seguras
- Protección de rutas
- Logout

### Panel Administrativo
- Dashboard con estadísticas
- Gestión de usuarios
- Gestión de productos
- Gestión de inventario
- Gestión de pedidos
- Gestión de ventas
- Reportes y estadísticas

### Roles de Usuario
- Administrador
- Mesero
- Cajero
- Armador
- Carnes
- Papas
- Cliente

## 🔧 Configuración

### Variables de Entorno (.env)
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=lamilagrosa
SESSION_SECRET=lamilagrosa_secret_key_2024
PORT=3000
```

## 📝 API Endpoints

### Autenticación
- `POST /api/auth/login` - Iniciar sesión
- `POST /api/auth/logout` - Cerrar sesión
- `GET /api/auth/check` - Verificar autenticación

### Usuarios
- `GET /api/usuarios` - Listar usuarios
- `GET /api/usuarios/:id` - Obtener usuario
- `POST /api/usuarios` - Crear usuario
- `PUT /api/usuarios/:id` - Actualizar usuario
- `DELETE /api/usuarios/:id` - Eliminar usuario

### Productos
- `GET /api/productos` - Listar productos
- `GET /api/productos/:id` - Obtener producto
- `GET /api/productos/low-stock` - Productos con bajo stock
- `POST /api/productos` - Crear producto
- `PUT /api/productos/:id` - Actualizar producto
- `DELETE /api/productos/:id` - Eliminar producto

### Dashboard
- `GET /api/dashboard/stats` - Estadísticas del dashboard

## 🛠️ Desarrollo

### Instalar dependencias de desarrollo
```bash
npm install --save-dev nodemon
```

### Ejecutar en modo desarrollo
```bash
npm run dev
```

## 📱 Responsive Design

El sistema es completamente responsive y se adapta a:
- Desktop
- Tablet
- Móvil

## 🔒 Seguridad

- Contraseñas encriptadas con bcrypt
- Sesiones seguras con express-session
- Validación de inputs
- Sanitización de datos
- Middleware de autenticación

## 🐛 Solución de Problemas

### Error de conexión a MySQL
- Verificar que XAMPP esté corriendo
- Verificar que MySQL esté en el puerto 3306
- Verificar las credenciales en .env

### Error al iniciar el servidor
- Verificar que las dependencias estén instaladas
- Verificar que el puerto 3000 esté disponible
- Verificar que la base de datos exista

## 📞 Soporte

Para cualquier problema o pregunta, contactar al equipo de desarrollo.
-----------------------------------
3186278982
-----------------------------------
## 📄 Licencia

Este proyecto es propiedad de La Milagrosa - Ocaña, Norte de Santander, Colombia.


