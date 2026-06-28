import React, { useState } from 'react';

export default function App() {
  // Estados para las dos conexiones
  const [dbA, setDbA] = useState({ server: 'localhost', database: '', user: 'sa', password: '' });
  const [dbB, setDbB] = useState({ server: 'localhost', database: '', user: 'sa', password: '' });
  
  const [resultado, setResultado] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);

  const manejarCambioInput = (e, db, setDb) => {
    const { name, value } = e.target;
    setDb({ ...db, [name]: value });
  };

  const iniciarComparacion = async () => {
    setCargando(true);
    setError(null);
    setResultado(null);

    try {
      const respuesta = await fetch('http://localhost:5000/api/comparar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conexionA: dbA, conexionB: dbB })
      });

      const datos = await respuesta.json();
      
      if (datos.success) {
        setResultado(datos.diferencias);
      } else {
        setError(datos.error || "Ocurrió un error inesperado al conectar.");
      }
    } catch (err) {
      setError("No se pudo conectar con el servidor backend. Asegúrate de que esté corriendo.");
    } finally {
      setCargando(false);
    }
  };

  return (
    <div style={{ padding: '30px', fontFamily: '-apple-system, sans-serif', maxWidth: '1100px', margin: '0 auto', color: '#333' }}>
      <h1 style={{ fontSize: '24px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px' }}>
        SQL Server Automatic Schema Diff
      </h1>

      {/* FORMULARIOS DE CONEXIÓN */}
      <div style={{ display: 'flex', gap: '25px', margin: '25px 0' }}>
        {/* BASE DE DATOS ORIGEN */}
        <div style={{ flex: 1, padding: '20px', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
          <h3 style={{ marginTop: 0, color: '#1e293b' }}>1. Base de Datos Origen (A)</h3>
          {['server', 'database', 'user', 'password'].map((campo) => (
            <div key={campo} style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', textTransform: 'capitalize', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>{campo}:</label>
              <input
                type={campo === 'password' ? 'password' : 'text'}
                name={campo}
                value={dbA[campo]}
                onChange={(e) => manejarCambioInput(e, dbA, setDbA)}
                style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }}
              />
            </div>
          ))}
        </div>

        {/* BASE DE DATOS DESTINO */}
        <div style={{ flex: 1, padding: '20px', border: '1px solid #cbd5e1', borderRadius: '8px', backgroundColor: '#f8fafc' }}>
          <h3 style={{ marginTop: 0, color: '#1e293b' }}>2. Base de Datos Destino (B)</h3>
          {['server', 'database', 'user', 'password'].map((campo) => (
            <div key={campo} style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', textTransform: 'capitalize', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>{campo}:</label>
              <input
                type={campo === 'password' ? 'password' : 'text'}
                name={campo}
                value={dbB[campo]}
                onChange={(e) => manejarCambioInput(e, dbB, setDbB)}
                style={{ width: '100%', padding: '8px', border: '1px solid #94a3b8', borderRadius: '4px', boxSizing: 'border-box' }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* BOTÓN DE ACCIÓN */}
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <button
          onClick={iniciarComparacion}
          disabled={cargando}
          style={{
            padding: '12px 40px',
            fontSize: '16px',
            fontWeight: 'bold',
            backgroundColor: cargando ? '#94a3b8' : '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: cargando ? 'not-allowed' : 'pointer'
          }}
        >
          {cargando ? 'Conectando y Analizando...' : 'Comparar Estructuras'}
        </button>
      </div>

      {/* MENSAJES DE ERROR */}
      {error && (
        <div style={{ padding: '15px', backgroundColor: '#fef2f2', border: '1px solid #fee2e2', color: '#dc2626', borderRadius: '6px', marginBottom: '20px', fontFamily: 'monospace' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* RENDERIZADO DE RESULTADOS AL GRANO */}
      {resultado && (
        <div style={{ fontFamily: 'monospace' }}>
          <h2 style={{ fontSize: '18px', borderBottom: '1px solid #cbd5e1', paddingBottom: '8px', color: '#1e293b' }}>
            Tablas con Diferencias Detectadas ({Object.keys(resultado).length})
          </h2>

          {Object.keys(resultado).length === 0 ? (
            <div style={{ color: '#16a34a', fontWeight: 'bold', padding: '15px', backgroundColor: '#f0fdf4', borderRadius: '6px' }}>
              ✅ ¡Las bases de datos son estructuralmente idénticas!
            </div>
          ) : (
            Object.entries(resultado).map(([nombreTabla, info]) => {
              let fondo = '#fff'; let borde = '#e2e8f0'; let etiqueta = '';
              if (info.estado === 'creada') { fondo = '#f0fdf4'; borde = '#bbf7d0'; etiqueta = '➕ NUEVA'; }
              else if (info.estado === 'eliminada') { fondo = '#fef2f2'; borde = '#fecaca'; etiqueta = '❌ ELIMINADA'; }
              else { fondo = '#fffbeb'; borde = '#fef3c7'; etiqueta = '⚠️ CAMBIOS'; }

              return (
                <div key={nombreTabla} style={{ backgroundColor: fondo, border: `1px solid ${borde}`, borderRadius: '6px', padding: '15px', marginBottom: '15px' }}>
                  <div style={{ fontSize: '15px', fontWeight: 'bold' }}>
                    <span style={{ fontSize: '11px', marginRight: '10px', padding: '2px 6px', borderRadius: '4px', background: '#334155', color: '#fff' }}>{etiqueta}</span>
                    {nombreTabla}
                  </div>

                  {info.detalles.length > 0 && (
                    <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px' }}>
                      {info.detalles.map((cambio, idx) => (
                        <li key={idx} style={{ margin: '4px 0', color: cambio.accion === 'columna_agregada' ? '#16a34a' : cambio.accion === 'columna_eliminada' ? '#dc2626' : '#b45309' }}>
                          {cambio.accion === 'columna_agregada' && <>Columna agregada: <b>{cambio.columna}</b> <code>({cambio.tipo})</code></>}
                          {cambio.accion === 'columna_eliminada' && <>Columna eliminada: <b>{cambio.columna}</b></>}
                          {cambio.accion === 'tipo_modificado' && <>Tipo modificado en <b>{cambio.columna}</b>: {cambio.antes} ➔ <b>{cambio.ahora}</b></>}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}