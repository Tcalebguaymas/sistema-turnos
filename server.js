const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const port = 3000;
const SECRET_KEY = 'mi_secreto_super_seguro';

app.use(express.json());
app.use(cors());

// CONEXIÓN A BASE DE DATOS (XAMPP)
const sequelize = new Sequelize('salon_de_unas', 'root', '', {
    host: 'localhost',
    dialect: 'mysql'
});

// --- MODELOS ---
const Usuario = sequelize.define('Usuario', {
    nombre: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: false, unique: true },
    password: { type: DataTypes.STRING, allowNull: false },
    rol: { type: DataTypes.ENUM('admin', 'supervisor', 'empleado'), defaultValue: 'empleado' }
});

const Turno = sequelize.define('Turno', {
    nombre_cliente: { type: DataTypes.STRING, allowNull: false },
    telefono: { type: DataTypes.STRING, allowNull: false }, // <--- NUEVO CAMPO OBLIGATORIO
    servicio: { type: DataTypes.STRING, allowNull: false },
    fecha: { type: DataTypes.STRING, allowNull: false },
    hora: { type: DataTypes.STRING, allowNull: false },
    estado: { type: DataTypes.STRING, defaultValue: 'pendiente' }
});

Usuario.hasMany(Turno);
Turno.belongsTo(Usuario);

// --- RUTAS ---

// Login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const usuario = await Usuario.findOne({ where: { email } });
        if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });
        const validPassword = await bcrypt.compare(password, usuario.password);
        if (!validPassword) return res.status(401).json({ error: 'Contraseña incorrecta' });
        const token = jwt.sign({ id: usuario.id, rol: usuario.rol, nombre: usuario.nombre }, SECRET_KEY);
        res.json({ token, rol: usuario.rol, nombre: usuario.nombre, id: usuario.id });
    } catch (error) { res.status(500).json({ error: 'Error de servidor' }); }
});

// Crear Admin (Ejecutar una vez)
app.get('/api/crear-admin', async (req, res) => {
    try {
        const passwordHash = await bcrypt.hash('admin123', 10);
        await Usuario.create({ nombre: 'Admin Principal', email: 'admin@salon.com', password: passwordHash, rol: 'admin' });
        res.json({ message: 'Admin creado' });
    } catch (e) { res.json({ message: 'El admin ya existe' }); }
});

// Obtener lista de empleados
app.get('/api/empleados-lista', async (req, res) => {
    const empleados = await Usuario.findAll({ where: { rol: 'empleado' }, attributes: ['id', 'nombre'] });
    res.json(empleados);
});

// Crear Turno (Ahora recibe telefono)
app.post('/api/turnos', async (req, res) => {
    try {
        const { nombre_cliente, telefono, servicio, fecha, hora, UsuarioId } = req.body;
        const empleadoAsignado = UsuarioId ? UsuarioId : null;

        const turno = await Turno.create({
            nombre_cliente, telefono, servicio, fecha, hora, UsuarioId: empleadoAsignado
        });
        res.json({ message: 'Turno creado', turno });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error al crear turno' });
    }
});

// Ver Turnos
app.get('/api/turnos', async (req, res) => {
    const { usuarioId, rol } = req.query;
    let whereClause = {};
    if (rol === 'empleado' && usuarioId) whereClause = { UsuarioId: usuarioId };

    const turnos = await Turno.findAll({
        where: whereClause,
        include: { model: Usuario, attributes: ['nombre'] }
    });
    res.json(turnos);
});

// Asignar Empleado
app.put('/api/turnos/:id', async (req, res) => {
    try {
        await Turno.update({ UsuarioId: req.body.usuarioId }, { where: { id: req.params.id } });
        res.json({ message: 'Actualizado' });
    } catch (error) { res.status(500).json({ error: 'Error al actualizar' }); }
});

// Cancelar Turno
app.delete('/api/turnos/:id', async (req, res) => {
    await Turno.destroy({ where: { id: req.params.id } });
    res.json({ message: 'Eliminado' });
});

// Crear Usuario Interno
app.post('/api/usuarios', async (req, res) => {
    try {
        const { nombre, email, password, rol } = req.body;
        const passwordHash = await bcrypt.hash(password, 10);
        await Usuario.create({ nombre, email, password: passwordHash, rol });
        res.json({ message: 'Usuario creado' });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

// INICIO 
// IMPORTANTE: La primera vez que corras este código nuevo, cambia force: false a force: true
// para que se cree la columna "telefono". Luego vuelve a ponerlo en false.
sequelize.sync({ force: false }).then(() => {
    console.log('Base de datos sincronizada');
    app.listen(port, () => console.log(`Servidor corriendo en http://localhost:${port}`));
});