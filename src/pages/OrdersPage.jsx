
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import axios from 'axios';
import '../Checkout.css';

const API = 'http://localhost:3001/ecommer';

const formularioInicial = {
  direccion: '',
  referencia: '',
  distrito: '',
  provincia: '',
  departamento: ''
};

function OrdersPage() {
  const navigate = useNavigate();

  const [productos, setProductos] = useState([]);
  const [direcciones, setDirecciones] = useState([]);
  const [idDireccion, setIdDireccion] = useState('');

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [formulario, setFormulario] = useState(formularioInicial);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  // Consultar el carrito y las direcciones del cliente autenticado
  useEffect(() => {
    const controller = new AbortController();
    const token = sessionStorage.getItem('token');

    if (!token) {
      setError('Debes iniciar sesión para realizar un pedido.');
      setCargando(false);
      return;
    }

    const cargarInformacion = async () => {
      try {
        const configuracion = {
          headers: {
            Authorization: `Bearer ${token}`
          },
          signal: controller.signal
        };

        const [respuestaCarrito, respuestaDirecciones] =
          await Promise.all([
            axios.get(`${API}/carrito`, configuracion),
            axios.get(`${API}/direccion`, configuracion)
          ]);

        if (controller.signal.aborted) return;

        // Carrito de Gian: { productos: [...] }
        const listaProductos = respuestaCarrito.data?.productos;

        setProductos(
          Array.isArray(listaProductos) ? listaProductos : []
        );

        // Rodick devuelve false si no hay direcciones
        const listaDirecciones = respuestaDirecciones.data?.direcciones;

        if (Array.isArray(listaDirecciones)) {
          setDirecciones(listaDirecciones);
          setMostrarFormulario(listaDirecciones.length === 0);
        } else {
          setDirecciones([]);
          setMostrarFormulario(true);
        }

      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) {
          return;
        }

        console.error('Error al cargar el pedido:', err);

        if (err.response?.status === 401) {
          sessionStorage.removeItem('token');
          setError('Tu sesión expiró. Inicia sesión nuevamente.');
        } else {
          setError(
            err.response?.data?.message ||
            'No se pudo cargar el carrito o las direcciones.'
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setCargando(false);
        }
      }
    };

    cargarInformacion();

    return () => controller.abort();
  }, []);

  // Cada producto trae su importe desde el backend
  const total = productos.reduce(
    (acumulado, producto) =>
      acumulado + Number(producto.importe || 0),
    0
  );

  // Todos los productos pertenecen al mismo carrito
  const idCarrito = Number(productos[0]?.id_carrito);

  const formatearPrecio = (valor) =>
    `S/ ${Number(valor).toFixed(2)}`;

  // Actualizar los campos de la nueva dirección
  const cambiarCampo = (e) => {
    const { name, value } = e.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value
    }));
  };

  // Registrar una nueva dirección mediante PUT
  const guardarDireccion = async (e) => {
    e.preventDefault();

    const token = sessionStorage.getItem('token');

    if (!token) {
      setError('Debes iniciar sesión nuevamente.');
      return;
    }

    setGuardando(true);
    setError('');
    setMensaje('');

    // Respetamos los nombres y el orden solicitado por Rodick
    const datosDireccion = {
      direccion: formulario.direccion.trim(),
      referencia: formulario.referencia.trim(),
      distrito: formulario.distrito.trim(),
      provincia: formulario.provincia.trim(),
      departamento: formulario.departamento.trim()
    };

    try {
      const respuesta = await axios.put(
        `${API}/direccion`,
        datosDireccion,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      // Rodick devuelve el ID como idDireccion
      const nuevoId = Number(respuesta.data?.idDireccion);

      if (!Number.isInteger(nuevoId) || nuevoId <= 0) {
        throw new Error(
          'El servidor no devolvió el ID de la dirección.'
        );
      }

      // Añadir la dirección a la lista sin recargar la página
      const nuevaDireccion = {
        id_direccion: nuevoId,
        ...datosDireccion
      };

      setDirecciones((anteriores) => [
        ...anteriores,
        nuevaDireccion
      ]);

      // Seleccionar automáticamente la dirección registrada
      setIdDireccion(String(nuevoId));
      setMostrarFormulario(false);
      setFormulario(formularioInicial);
      setMensaje('Dirección registrada correctamente.');

    } catch (err) {
      console.error('Error al guardar dirección:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'No se pudo guardar la dirección.'
      );

    } finally {
      setGuardando(false);
    }
  };

  // Generar el pedido y continuar a la página de pagos
  const realizarPedido = async () => {
    if (!idDireccion) {
      setError('Selecciona una dirección de entrega.');
      return;
    }

    if (
      !Number.isInteger(idCarrito) ||
      idCarrito <= 0 ||
      productos.length === 0
    ) {
      setError('No hay un carrito válido para realizar el pedido.');
      return;
    }

    if (!Number.isFinite(total) || total <= 0) {
      setError('No se pudo calcular el importe del pedido.');
      return;
    }

    const token = sessionStorage.getItem('token');

    if (!token) {
      setError('Debes iniciar sesión nuevamente.');
      return;
    }

    setProcesando(true);
    setError('');

    // El backend solo necesita el ID de dirección y carrito
    const datosPedido = {
      id_direccion: Number(idDireccion),
      id_carrito: idCarrito
    };

    try {
      const respuesta = await axios.put(
        `${API}/pedido`,
        datosPedido,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      // Rodick devuelve pedidoID cuando el pedido fue creado
      const idPedido = Number(respuesta.data?.pedidoID);

      if (!Number.isInteger(idPedido) || idPedido <= 0) {
        throw new Error(
          respuesta.data?.message ||
          'El servidor no confirmó la creación del pedido.'
        );
      }

      // Conservar la información para la siguiente página
      const pedidoPendiente = {
        id_pedido: idPedido,
        total: Number(total.toFixed(2))
      };

      sessionStorage.setItem(
        'pedidoPendiente',
        JSON.stringify(pedidoPendiente)
      );

      // Navegación sin recargar toda la aplicación
      navigate('/pago', {
        state: pedidoPendiente
      });

    } catch (err) {
      console.error('Error al generar pedido:', err);

      setError(
        err.response?.data?.message ||
        err.message ||
        'No se pudo generar el pedido.'
      );

    } finally {
      setProcesando(false);
    }
  };

  if (cargando) {
    return (
      <main className="checkout-page">
        <p>Cargando información del pedido...</p>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <Link to="/carrito" className="checkout-volver">
        ← Volver al carrito
      </Link>

      <div className="checkout-header">
        <span className="checkout-eyebrow">PASO 2 DE 3</span>
        <h1>Confirmar pedido</h1>
        <p>
          Revisa los productos y selecciona dónde quieres recibirlos.
        </p>
      </div>

      {error && (
        <div className="checkout-error" role="alert">
          {error}
        </div>
      )}

      {mensaje && (
        <div className="checkout-mensaje" role="status">
          {mensaje}
        </div>
      )}

      {!sessionStorage.getItem('token') ? (
<Link
  to="/login"
  state={{ from: '/orders' }}
  className="checkout-btn"
>
  Ir a iniciar sesión
</Link>
      ) : (
        <div className="checkout-grid">

          {/* MÓDULO 1: resumen del carrito */}
          <section className="checkout-card">
            <div className="checkout-card-header">
              <h2>Resumen de tu pedido</h2>
              <span>{productos.length} productos</span>
            </div>

            {productos.length === 0 ? (
              <div className="checkout-vacio">
                <p>Tu carrito está vacío.</p>
                <Link to="/">Explorar productos</Link>
              </div>
            ) : (
              <>
                <div className="checkout-lista-productos">
                  {productos.map((item, index) => (
                    <div
                      className="checkout-producto"
                      key={item.id_detalle_carrito ?? index}
                    >
                      <div className="checkout-producto-icono">
                        🛍️
                      </div>

                      <div>
                        <h3>{item.producto}</h3>

                        <p>
                          Talla {item.talla} · {item.color}
                        </p>

                        <span>
                          Cantidad: {item.cantidad}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Sin precios individuales: solo el total */}
                <div className="checkout-total">
                  <span>Importe total</span>
                  <strong>{formatearPrecio(total)}</strong>
                </div>
              </>
            )}
          </section>

          {/* MÓDULO 2: direcciones */}
          <section className="checkout-card">
            <div className="checkout-card-header">
              <h2>Dirección de entrega</h2>
            </div>

            <p className="checkout-descripcion">
              Selecciona una dirección guardada o registra una nueva.
            </p>

            {direcciones.length > 0 && (
              <div className="checkout-direcciones">
                {direcciones.map((item) => {
                  const seleccionada =
                    idDireccion === String(item.id_direccion);

                  return (
                    <label
                      key={item.id_direccion}
                      className={`checkout-direccion ${
                        seleccionada
                          ? 'checkout-direccion--activa'
                          : ''
                      }`}
                    >
                      <input
                        type="radio"
                        name="direccionEntrega"
                        value={item.id_direccion}
                        checked={seleccionada}
                        onChange={(e) => {
                          setIdDireccion(e.target.value);
                          setError('');
                        }}
                      />

                      <span>
                        <strong>{item.direccion}</strong>

                        <small>
                          {item.distrito}, {item.provincia},
                          {' '}{item.departamento}
                        </small>

                        {item.referencia && (
                          <small>
                            Referencia: {item.referencia}
                          </small>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {!mostrarFormulario && (
              <button
                type="button"
                className="checkout-btn-secundario"
                onClick={() => {
                  setMostrarFormulario(true);
                  setError('');
                }}
              >
                + Agregar nueva dirección
              </button>
            )}

            {mostrarFormulario && (
              <form
                className="checkout-form"
                onSubmit={guardarDireccion}
              >
                <h3>Nueva dirección</h3>

                <label htmlFor="direccion">Dirección</label>
                <input
                  id="direccion"
                  name="direccion"
                  placeholder="Av. Principal 123"
                  value={formulario.direccion}
                  onChange={cambiarCampo}
                  required
                />

                <label htmlFor="referencia">Referencia</label>
                <input
                  id="referencia"
                  name="referencia"
                  placeholder="Frente al parque (opcional)"
                  value={formulario.referencia}
                  onChange={cambiarCampo}
                />

                <label htmlFor="distrito">Distrito</label>
                <input
                  id="distrito"
                  name="distrito"
                  placeholder="Distrito"
                  value={formulario.distrito}
                  onChange={cambiarCampo}
                  required
                />

                <div className="checkout-form-fila">
                  <div>
                    <label htmlFor="provincia">Provincia</label>
                    <input
                      id="provincia"
                      name="provincia"
                      placeholder="Provincia"
                      value={formulario.provincia}
                      onChange={cambiarCampo}
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="departamento">Departamento</label>
                    <input
                      id="departamento"
                      name="departamento"
                      placeholder="Departamento"
                      value={formulario.departamento}
                      onChange={cambiarCampo}
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="checkout-btn-secundario"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : 'Guardar dirección'}
                </button>

                {direcciones.length > 0 && (
                  <button
                    type="button"
                    className="checkout-btn-texto"
                    onClick={() => setMostrarFormulario(false)}
                  >
                    Cancelar
                  </button>
                )}
              </form>
            )}

            <div className="checkout-acciones">
              <button
                type="button"
                className="checkout-btn"
                onClick={realizarPedido}
                disabled={
                  !idDireccion ||
                  productos.length === 0 ||
                  procesando
                }
              >
                {procesando
                  ? 'Generando pedido...'
                  : 'Realizar pedido'}
              </button>

              <p>
                Continuarás a la página de pago simulado.
              </p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default OrdersPage;
