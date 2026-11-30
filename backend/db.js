const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '', // En XAMPP viene vacía por defecto
    database: 'casa_del_cafe'
});

module.exports = pool;
