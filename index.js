const express = require('express');
const sql = require('mssql');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Esta consulta extrae de forma plana y rápida las tablas y columnas
const QUERY_ESQUEMA = `
    SELECT t.name AS [tabla],
           c.name AS [columna],
           tp.name + CASE 
               WHEN tp.name IN ('varchar', 'nvarchar', 'char', 'nchar') THEN '(' + CAST(c.max_length AS VARCHAR) + ')'
               ELSE ''
           END AS [tipo]
    FROM sys.tables t
    INNER JOIN sys.columns c ON c.object_id = t.object_id
    INNER JOIN sys.types tp ON c.user_type_id = tp.user_type_id;
`;

// Función para conectar a la BD, traer los datos y organizarlos en un objeto indexado
async function obtenerEsquemaMapeado(configDB) {
    // Forzar opciones necesarias para conexiones modernas
    const config = {
        ...configDB,
        options: {
            encrypt: configDB.encrypt ?? false,
            trustServerCertificate: true // Crucial para evitar errores de certificados locales
        }
    };
    
    let pool = await sql.connect(config);
    let resultado = await pool.request().query(QUERY_ESQUEMA);
    await pool.close();

    const mapeado = {};
    resultado.recordset.forEach(row => {
        if (!mapeado[row.tabla]) {
            mapeado[row.tabla] = { columnas: {} };
        }
        mapeado[row.tabla].columnas[row.columna] = { tipo: row.tipo };
    });
    return mapeado;
}

// Algoritmo que agrupa los cambios exclusivamente por tabla modificada
function obtenerCambiosPorTabla(esquemaA, esquemaB) {
    const cambiosPorTabla = {};

    // 1. Buscar tablas/columnas eliminadas y tipos alterados
    for (const tabla in esquemaA) {
        if (!esquemaB[tabla]) {
            cambiosPorTabla[tabla] = { estado: 'eliminada', detalles: [] };
            continue;
        }

        const colsA = esquemaA[tabla].columnas;
        const colsB = esquemaB[tabla].columnas;
        const detallesCambios = [];

        for (const col in colsA) {
            if (!colsB[col]) {
                detallesCambios.push({ accion: 'columna_eliminada', columna: col });
            } else if (colsA[col].tipo !== colsB[col].tipo) {
                detallesCambios.push({ 
                    accion: 'tipo_modificado', 
                    columna: col, 
                    antes: colsA[col].tipo, 
                    ahora: colsB[col].tipo 
                });
            }
        }

        if (detallesCambios.length > 0) {
            cambiosPorTabla[tabla] = { estado: 'modificada', detalles: detallesCambios };
        }
    }

    // 2. Buscar tablas y columnas nuevas
    for (const tabla in esquemaB) {
        if (!esquemaA[tabla]) {
            cambiosPorTabla[tabla] = { estado: 'creada', detalles: [] };
            continue;
        }

        const colsA = esquemaA[tabla].columnas;
        const colsB = esquemaB[tabla].columnas;

        for (const col in colsB) {
            if (!colsA[col]) {
                if (!cambiosPorTabla[tabla]) {
                    cambiosPorTabla[tabla] = { estado: 'modificada', detalles: [] };
                }
                cambiosPorTabla[tabla].detalles.push({ 
                    accion: 'columna_agregada', 
                    columna: col,
                    tipo: colsB[col].tipo
                });
            }
        }
    }

    return cambiosPorTabla;
}

// Ruta POST que llamará nuestra app de React
app.post('/api/comparar', async (req, res) => {
    const { conexionA, conexionB } = req.body;

    try {
        // Ejecución en paralelo automático de ambas bases de datos
        const [esquemaA, esquemaB] = await Promise.all([
            obtenerEsquemaMapeado(conexionA),
            obtenerEsquemaMapeado(conexionB)
        ]);

        const diferencias = obtenerCambiosPorTabla(esquemaA, esquemaB);
        res.json({ success: true, diferencias });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// El servidor escuchará de forma interna en el puerto 5000
app.listen(5000, () => {
    console.log('Servidor de datos corriendo en http://localhost:5000');
});