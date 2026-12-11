
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';

const API = 'http://localhost:3001/ecommer';

const CarritoPage = () => {
  const navigate = useNavigate();

  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [errorAccion, setErrorAccion] = useState('');
  const [eliminandoId, setEliminandoId] = useState(null);
  const [actualizandoId, setActualizandoId] = useState(null);

  // Obtener los productos del carrito
  useEffect(() => {
    const obtenerDatosDelCarrito = async () => {
      try {
        const token =
          sessionStorage.getItem('token') ||
          localStorage.getItem('token');

        if (!token) {
          throw new Error('No has iniciado sesión.');
        }

        const respuesta = await fetch(`${API}/carrito`, { method: 'GET', headers: { Authorization: `Bearer ${token}`
          }
        });

        const datos = await respuesta.json();

        if (!respuesta.ok) {
          throw new Error(
            datos.message || 'Error al obtener el carrito'
          );
        }

        setProductos(datos.productos ?? []);
        setError(null);

      } catch (err) {
        setError(err.message);

      } finally {
        setCargando(false);
      }
    };

    obtenerDatosDelCarrito();
  }, []);

  // Actualizar la cantidad de un producto del carrito
  const actualizarCantidad = async (item, nuevaCantidad) => {
    if (nuevaCantidad < 1) return;

    const stockMax = Number(item.stock_disponible);
    if (Number.isFinite(stockMax) && stockMax > 0 && nuevaCantidad > stockMax) {
      setErrorAccion(
        `Solo hay ${stockMax} unidades disponibles de "${item.producto}".`
      );
      return;
    }

    try {
      setErrorAccion('');

      const token =
        sessionStorage.getItem('token') ||
        localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      setActualizandoId(item.id_detalle_carrito);

      const respuesta = await fetch(`${API}/carrito`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          id_detalle_carrito: item.id_detalle_carrito,
          cantidad: nuevaCantidad
        })
      });

      const datos = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        throw new Error(
          datos.message || 'No se pudo actualizar la cantidad'
        );
      }

      // Actualizar cantidad e importe en la interfaz
      setProductos((actuales) =>
        actuales.map((prod) => {
          if (prod.id_detalle_carrito !== item.id_detalle_carrito) {
            return prod;
          }

          // precio_unitario ya llega con el descuento aplicado desde SQL.
          // No volvemos a restar descuentoXUnidad para evitar descontarlo dos veces.
          const precioUnit = Number(prod.precio_unitario || 0);
          const nuevoImporte = precioUnit * nuevaCantidad;

          return {
            ...prod,
            cantidad: nuevaCantidad,
            importe: nuevoImporte
          };
        })
      );

    } catch (err) {
      setErrorAccion(err.message);

    } finally {
      setActualizandoId(null);
    }
  };

  // Eliminar un producto del carrito
  const eliminarProducto = async (item) => {
    const confirmar = window.confirm(
      `¿Deseas eliminar "${item.producto}" del carrito?`
    );

    if (!confirmar) return;

    try {
      setErrorAccion('');

      const token =
        sessionStorage.getItem('token') ||
        localStorage.getItem('token');

      if (!token) {
        navigate('/login');
        return;
      }

      // Identificadores que espera el backend
      const {
        id_carrito,
        id_detalle_carrito,
        id_variante
      } = item;

      if (
        id_carrito == null ||
        id_detalle_carrito == null ||
        id_variante == null
      ) {
        throw new Error(
          'Faltan identificadores para eliminar el producto'
        );
      }

      setEliminandoId(id_detalle_carrito);

      const parametros = new URLSearchParams({
        id_carrito: String(id_carrito),
        id_detalle_carrito: String(id_detalle_carrito),
        id_variante: String(id_variante)
      });

      const respuesta = await fetch(
        `${API}/carrito?${parametros.toString()}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}`
          }
        }
      );

      const datos = await respuesta.json().catch(() => ({}));

      if (!respuesta.ok) {
        throw new Error(
          datos.message || 'No se pudo eliminar el producto'
        );
      }

      // Actualizar la interfaz sin recargar toda la página
      setProductos((actuales) =>
        actuales.filter(
          (producto) =>
            producto.id_detalle_carrito !== id_detalle_carrito
        )
      );

    } catch (err) {
      setErrorAccion(err.message);

    } finally {
      setEliminandoId(null);
    }
  };

  // Calcular el importe total
  const calcularTotal = () => {
    return productos.reduce(
      (total, producto) =>
        total + Number(producto.importe || 0),
      0
    );
  };

  const formatoPrecio = (precio) =>
    Number(precio || 0).toFixed(2);

  // Volver al catálogo
  const volverCatalogo = () => {
    navigate('/');
  };

  // Continuar con el proceso de pedido
  const continuarPago = () => {
    if (productos.length === 0) return;

    navigate('/orders');
  };

  // Estado de carga
  if (cargando) {
    return (
      <div style={styles.centrado}>
        <div style={styles.loader}></div>
        <p>Cargando tu carrito...</p>
      </div>
    );
  }

  // Estado de error al cargar el carrito
  if (error) {
    return (
      <div style={styles.error}>
        <h3>No se pudo cargar el carrito</h3>
        <p>{error}</p>

        <button
          style={styles.botonSecundario}
          onClick={volverCatalogo}
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  return (
    <div style={styles.contenedor}>

      {/* ENCABEZADO */}
      <div style={styles.encabezado}>
        <div>
          <span style={styles.subtitulo}>
            TU TIENDA ONLINE
          </span>

          <h1 style={styles.titulo}>Mi carrito</h1>

          <p style={styles.descripcion}>
            Revisa los productos que has seleccionado antes de confirmar tu compra.
          </p>
        </div>

        <div style={styles.contador}>
          <span style={styles.contadorNumero}>
            {productos.length}
          </span>

          <span>
            {productos.length === 1 ? 'Producto' : 'Productos'}
          </span>
        </div>
      </div>

      {/* MENSAJE DE ERROR DE ALGUNA ACCIÓN */}
      {errorAccion && (
        <div style={styles.errorAccion}>
          {errorAccion}
        </div>
      )}

      {/* CARRITO VACÍO */}
      {productos.length === 0 ? (
        <div style={styles.vacio}>
          <div style={styles.iconoVacio}>🛒</div>

          <h2>Tu carrito está vacío</h2>

          <p style={styles.descripcionVacio}>
            Todavía no has agregado productos.
            Explora nuestra tienda y encuentra algo que te guste.
          </p>

          <button
            style={styles.botonPrincipal}
            onClick={volverCatalogo}
          >
            Volver al catálogo
          </button>
        </div>
      ) : (

        <div style={styles.contenido}>

          {/* TABLA DE PRODUCTOS */}
          <div style={styles.tablaContenedor}>
            <div style={styles.tablaEncabezado}>
              <h2 style={styles.tablaTitulo}>
                Productos seleccionados
              </h2>

              <span style={styles.badgeArticulos}>
                {productos.length} artículos
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={styles.tabla}>
                <thead>
                  <tr>
                    <th style={styles.th}>Producto</th>
                    <th style={styles.th}>Talla</th>
                    <th style={styles.th}>Color</th>

                    <th style={{ ...styles.th, textAlign: 'right' }}>
                      Precio unit.
                    </th>

                    <th style={{ ...styles.th, textAlign: 'center' }}>
                      Cantidad
                    </th>

                    <th style={{ ...styles.th, textAlign: 'right' }}>
                      Descuento unit.
                    </th>

                    <th style={{ ...styles.th, textAlign: 'right' }}>
                      Importe
                    </th>

                    <th style={{ ...styles.th, textAlign: 'center' }}>
                      Acción
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {productos.map((item, index) => {
                    const estaEliminando =
                      eliminandoId === item.id_detalle_carrito;
                    const bloqueado =
                      actualizandoId !== null || eliminandoId !== null;
                    const cantidadActual = Number(item.cantidad || 1);
                    const precioOriginal = Number(
                      item.precio_original ?? item.precio_unitario ?? 0
                    );
                    const precioUnitario = Number(item.precio_unitario ?? 0);
                    const descuentoUnitario = Number(item.descuentoXUnidad ?? 0);
                    const tieneDescuento =
                      descuentoUnitario > 0 &&
                      precioUnitario < precioOriginal;

                    const limiteStock =
                      item.stock_disponible != null &&
                      cantidadActual >= Number(item.stock_disponible);

                    return (
                      <tr
                        key={item.id_detalle_carrito ?? index}
                        style={styles.tr}
                      >
                        <td style={styles.td}>
                          <strong>{item.producto}</strong>
                        </td>

                        <td style={styles.td}>
                          <span style={styles.etiqueta}>
                            {item.talla}
                          </span>
                        </td>

                        <td style={styles.td}>
                          {item.color}
                        </td>

                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          {tieneDescuento && (
                            <div
                              style={{
                                color: '#6b7280',
                                fontSize: '12px',
                                textDecoration: 'line-through',
                                marginBottom: '3px'
                              }}
                            >
                              S/ {formatoPrecio(precioOriginal)}
                            </div>
                          )}

                          <strong>
                            S/ {formatoPrecio(precioUnitario)}
                          </strong>
                        </td>

                        <td style={{ ...styles.td, textAlign: 'center' }}>
                          <div style={styles.cantidadControl}>
                            <button
                              type="button"
                              style={{
                                ...styles.btnCantidad,
                                opacity: bloqueado || cantidadActual <= 1 ? 0.45 : 1,
                                cursor:
                                  bloqueado || cantidadActual <= 1
                                    ? 'not-allowed'
                                    : 'pointer'
                              }}
                              onClick={() =>
                                actualizarCantidad(item, cantidadActual - 1)
                              }
                              disabled={bloqueado || cantidadActual <= 1}
                            >
                              −
                            </button>

                            <span style={styles.cantidad}>
                              {cantidadActual}
                            </span>

                            <button
                              type="button"
                              style={{
                                ...styles.btnCantidad,
                                opacity: bloqueado || limiteStock ? 0.45 : 1,
                                cursor:
                                  bloqueado || limiteStock
                                    ? 'not-allowed'
                                    : 'pointer'
                              }}
                              onClick={() =>
                                actualizarCantidad(item, cantidadActual + 1)
                              }
                              disabled={bloqueado || limiteStock}
                            >
                              +
                            </button>
                          </div>
                        </td>

                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          {tieneDescuento
                            ? `S/ ${formatoPrecio(descuentoUnitario)}`
                            : '—'}
                        </td>

                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          <strong>
                            S/ {formatoPrecio(item.importe)}
                          </strong>
                        </td>

                        <td style={{ ...styles.td, textAlign: 'center' }}>
                          <button
                            style={{
                              ...styles.btnEliminar,
                              opacity: estaEliminando ? 0.6 : 1,
                              cursor: estaEliminando
                                ? 'not-allowed'
                                : 'pointer'
                            }}
                            onClick={() => eliminarProducto(item)}
                            disabled={bloqueado}
                          >
                            {estaEliminando
                              ? 'Eliminando...'
                              : 'Eliminar'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* RESUMEN DE COMPRA */}
          <div style={styles.resumen}>
            <h2 style={styles.resumenTitulo}>
              Resumen de compra
            </h2>

            <div style={styles.resumenFila}>
              <span>Productos</span>
              <span>{productos.length}</span>
            </div>

            <div style={styles.divisor}></div>

            <div style={styles.totalFila}>
              <span>Total a pagar</span>

              <strong style={styles.totalMonto}>
                S/ {formatoPrecio(calcularTotal())}
              </strong>
            </div>

            {/* ACCIONES */}
            <button
              style={styles.botonPrincipal}
              onClick={continuarPago}
            >
              Continuar al pago
            </button>

            <button
              style={styles.botonSecundario}
              onClick={volverCatalogo}
            >
              Seguir comprando
            </button>

            <p style={styles.nota}>
              El importe mostrado corresponde a los productos de tu carrito.
            </p>
          </div>

        </div>
      )}
    </div>
  );
};

// Estilos de la página
const styles = {
  contenedor: {
    maxWidth: '1250px',
    margin: '0 auto',
    padding: '45px 25px',
    fontFamily: "'Segoe UI', Arial, sans-serif",
    color: '#1f2937',
    minHeight: '80vh'
  },

  encabezado: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '20px',
    marginBottom: '35px'
  },

  subtitulo: {
    color: '#2563eb',
    fontSize: '12px',
    letterSpacing: '2px',
    fontWeight: '700'
  },

  titulo: {
    fontSize: '34px',
    margin: '6px 0',
    fontWeight: '700',
    color: '#111827'
  },

  descripcion: {
    color: '#6b7280',
    margin: 0,
    fontSize: '15px'
  },

  contador: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    backgroundColor: '#eff6ff',
    border: '1px solid #dbeafe',
    padding: '12px 20px',
    borderRadius: '12px',
    color: '#1e40af',
    fontWeight: '500'
  },

  contadorNumero: {
    fontSize: '22px',
    fontWeight: '700',
    color: '#1d4ed8'
  },

  contenido: {
    display: 'flex',
    flexDirection: 'column',
    gap: '25px'
  },

  tablaContenedor: {
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '14px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
    overflow: 'hidden'
  },

  tablaEncabezado: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '20px 24px',
    borderBottom: '1px solid #e5e7eb',
    backgroundColor: '#f9fafb'
  },

  tablaTitulo: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '600',
    color: '#111827'
  },

  badgeArticulos: {
    fontSize: '13px',
    color: '#4b5563',
    backgroundColor: '#e5e7eb',
    padding: '4px 12px',
    borderRadius: '999px',
    fontWeight: '600'
  },

  tabla: {
    width: '100%',
    borderCollapse: 'collapse',
    minWidth: '880px'
  },

  th: {
    padding: '16px 15px',
    textAlign: 'left',
    fontSize: '12px',
    color: '#6b7280',
    backgroundColor: '#f9fafb',
    textTransform: 'uppercase',
    letterSpacing: '0.6px',
    borderBottom: '1px solid #e5e7eb'
  },

  tr: {
    transition: 'background-color 0.2s ease'
  },

  td: {
    padding: '18px 15px',
    borderBottom: '1px solid #f3f4f6',
    fontSize: '14px',
    verticalAlign: 'middle'
  },

  etiqueta: {
    backgroundColor: '#f3f4f6',
    color: '#374151',
    padding: '5px 12px',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600'
  },

  cantidadControl: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px'
  },

  btnCantidad: {
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    border: '1px solid #d1d5db',
    backgroundColor: '#ffffff',
    color: '#111827',
    fontWeight: '700',
    fontSize: '15px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  },

  cantidad: {
    display: 'inline-block',
    minWidth: '32px',
    padding: '5px 10px',
    backgroundColor: '#f3f4f6',
    borderRadius: '6px',
    fontWeight: '600'
  },

  btnEliminar: {
    backgroundColor: '#fee2e2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    padding: '8px 14px',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    transition: 'all 0.2s ease'
  },

  resumen: {
    width: '100%',
    maxWidth: '420px',
    alignSelf: 'flex-end',
    padding: '26px',
    backgroundColor: '#ffffff',
    border: '1px solid #e5e7eb',
    borderRadius: '14px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.04)',
    boxSizing: 'border-box'
  },

  resumenTitulo: {
    fontSize: '19px',
    marginTop: 0,
    marginBottom: '22px',
    color: '#111827'
  },

  resumenFila: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '14px',
    fontSize: '14px',
    color: '#4b5563'
  },

  divisor: {
    borderTop: '1px solid #e5e7eb',
    margin: '18px 0'
  },

  totalFila: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '16px',
    marginBottom: '22px'
  },

  totalMonto: {
    fontSize: '20px',
    color: '#111827'
  },

  botonPrincipal: {
    width: '100%',
    padding: '14px 20px',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '10px',
    fontSize: '15px',
    fontWeight: '600',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(37, 99, 235, 0.3)',
    marginTop: '10px'
  },

  botonSecundario: {
    width: '100%',
    padding: '13px',
    backgroundColor: '#ffffff',
    color: '#1f2937',
    border: '1px solid #d1d5db',
    borderRadius: '10px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    marginTop: '12px'
  },

  nota: {
    color: '#9ca3af',
    fontSize: '12px',
    lineHeight: '1.5',
    marginTop: '16px',
    marginBottom: 0,
    textAlign: 'center'
  },

  errorAccion: {
    padding: '13px',
    marginBottom: '20px',
    backgroundColor: '#fef2f2',
    color: '#dc2626',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    fontSize: '14px'
  },

  vacio: {
    textAlign: 'center',
    padding: '75px 20px',
    backgroundColor: '#f9fafb',
    border: '1px solid #e5e7eb',
    borderRadius: '14px'
  },

  descripcionVacio: {
    color: '#6b7280',
    maxWidth: '420px',
    margin: '10px auto 0'
  },

  iconoVacio: {
    fontSize: '55px',
    marginBottom: '15px'
  },

  centrado: {
    minHeight: '60vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    color: '#6b7280'
  },

  loader: {
    width: '35px',
    height: '35px',
    border: '4px solid #e5e7eb',
    borderTop: '4px solid #2563eb',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite'
  },

  error: {
    padding: '2rem',
    textAlign: 'center',
    color: '#dc2626'
  }
};

export default CarritoPage;