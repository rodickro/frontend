import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router';
import axios from 'axios';
import '../App.css';

const API_ADMIN = 'http://localhost:3001/ecommer/admin';
const SERVER_URL = 'http://localhost:3001';

function AdminPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  // Estados Dashboard
  const [resumen, setResumen] = useState({
    ventas_totales: 0,
    total_pedidos: 0,
    total_clientes: 0,
    productos_activos: 0
  });
  const [rankingCompradores, setRankingCompradores] = useState([]);
  const [productosMasVendidos, setProductosMasVendidos] = useState([]);

  // Estados Productos
  const [productos, setProductos] = useState([]);
  const [editandoProdId, setEditandoProdId] = useState(null);
  const [formProd, setFormProd] = useState({ nombre: '', precio: '', estado: 'activo', descripcion: '' });

  // Estados Clientes
  const [clientes, setClientes] = useState([]);
  const [editandoCliId, setEditandoCliId] = useState(null);
  const [formCli, setFormCli] = useState({ nombres: '', apellidos: '', telefono: '', correo: '' });

  // Estados Promociones
  const [promociones, setPromociones] = useState([]);
  const [formPromo, setFormPromo] = useState({
    nombre: '',
    descripcion: '',
    tipo_descuento: 'porcentaje',
    valor_descuento: '',
    fecha_inicio: '2026-12-01',
    fecha_fin: '2026-12-31',
    estado: 'activo',
    id_producto: ''
  });

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      headers: {
        Authorization: `Bearer ${token}`
      }
    };
  };

  const manejarErrorAuth = (err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      setError(err.response?.data?.mensaje || 'Sesión no autorizada para administrador.');
      setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
      return true;
    }
    return false;
  };

  const cargarDashboard = async () => {
    try {
      const { data } = await axios.get(`${API_ADMIN}/dashboard`, getAuthHeaders());
      setResumen(data.resumen || {});
      setRankingCompradores(data.rankingCompradores || []);
      setProductosMasVendidos(data.productosMasVendidos || []);
    } catch (err) {
      if (!manejarErrorAuth(err)) {
        setError('No se pudo cargar el resumen de ventas.');
      }
    }
  };

  const cargarProductos = async () => {
    try {
      const { data } = await axios.get(`${API_ADMIN}/productos`, getAuthHeaders());
      setProductos(data || []);
    } catch (err) {
      if (!manejarErrorAuth(err)) {
        setError('No se pudieron cargar los productos.');
      }
    }
  };

  const cargarClientes = async () => {
    try {
      const { data } = await axios.get(`${API_ADMIN}/clientes`, getAuthHeaders());
      setClientes(data || []);
    } catch (err) {
      if (!manejarErrorAuth(err)) {
        setError('No se pudieron cargar los clientes.');
      }
    }
  };

  const cargarPromociones = async () => {
    try {
      const { data } = await axios.get(`${API_ADMIN}/promociones`, getAuthHeaders());
      setPromociones(data || []);
    } catch (err) {
      if (!manejarErrorAuth(err)) {
        setError('No se pudieron cargar las promociones.');
      }
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const usuarioRaw = localStorage.getItem('usuario');
    const usuario = usuarioRaw ? JSON.parse(usuarioRaw) : null;

    if (!token || Number(usuario?.id_rol) !== 2) {
      navigate('/login', { replace: true });
      return;
    }

    cargarDashboard();
    cargarProductos();
  }, []);

  useEffect(() => {
    setMensaje('');
    setError('');
    if (tab === 'dashboard') cargarDashboard();
    if (tab === 'productos') cargarProductos();
    if (tab === 'clientes') cargarClientes();
    if (tab === 'promociones') {
      cargarPromociones();
      if (productos.length === 0) cargarProductos();
    }
  }, [tab]);

  const iniciarEdicionProducto = (prod) => {
    setEditandoProdId(prod.id_producto);
    setFormProd({
      nombre: prod.nombre,
      precio: prod.precio,
      estado: prod.estado,
      descripcion: prod.descripcion || ''
    });
  };

  const guardarProducto = async (id) => {
    try {
      await axios.put(`${API_ADMIN}/productos/${id}`, formProd, getAuthHeaders());
      setMensaje('Producto actualizado correctamente.');
      setEditandoProdId(null);
      cargarProductos();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar producto.');
    }
  };

  const iniciarEdicionCliente = (cli) => {
    setEditandoCliId(cli.id_cliente);
    setFormCli({
      nombres: cli.nombres,
      apellidos: cli.apellidos,
      telefono: cli.telefono || '',
      correo: cli.correo
    });
  };

  const guardarCliente = async (id) => {
    try {
      await axios.put(`${API_ADMIN}/clientes/${id}`, formCli, getAuthHeaders());
      setMensaje('Cliente actualizado correctamente.');
      setEditandoCliId(null);
      cargarClientes();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al actualizar cliente.');
    }
  };

  const eliminarCliente = async (id) => {
    try {
      await axios.delete(`${API_ADMIN}/clientes/${id}`, getAuthHeaders());
      setMensaje('Cliente eliminado correctamente.');
      cargarClientes();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'No se pudo eliminar el cliente.');
    }
  };

  const crearPromocion = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_ADMIN}/promociones`, formPromo, getAuthHeaders());
      setMensaje('Promoción creada correctamente.');
      setFormPromo({
        nombre: '',
        descripcion: '',
        tipo_descuento: 'porcentaje',
        valor_descuento: '',
        fecha_inicio: '2026-12-01',
        fecha_fin: '2026-12-31',
        estado: 'activo',
        id_producto: ''
      });
      cargarPromociones();
    } catch (err) {
      setError(err.response?.data?.mensaje || 'Error al crear promoción.');
    }
  };

  const cerrarSesion = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('usuario');
  sessionStorage.removeItem('token');
  navigate('/login', { replace: true });
};

  const opcionesMenu = [
    { id: 'dashboard', label: 'Resumen y Rankings', desc: 'KPIs, compradores y top ventas' },
    { id: 'productos', label: 'Productos e Inventario', desc: 'Precios, stock y estado' },
    { id: 'clientes', label: 'Clientes', desc: 'Gestión de cuentas registradas' },
    { id: 'promociones', label: 'Promociones', desc: 'Descuentos y campañas' }
  ];

  const titulosSeccion = {
    dashboard: {
      titulo: 'Resumen y Rankings',
      subtitulo: 'Indicadores generales de ventas y desempeño del catálogo.'
    },
    productos: {
      titulo: 'Productos e Inventario',
      subtitulo: 'Administra precios, disponibilidad y estado de los productos.'
    },
    clientes: {
      titulo: 'Gestión de Clientes',
      subtitulo: 'Consulta, edita o administra los clientes de la tienda.'
    },
    promociones: {
      titulo: 'Gestión de Promociones',
      subtitulo: 'Crea y supervisa descuentos aplicados a los productos.'
    }
  };

  const seccionActual = titulosSeccion[tab];

  return (
    <div className="admin-layout-wrapper">
      {/* Barra superior alineada al estilo de MiTienda */}
      <header className="navbar">
        <div className="navbar-brand">
          <Link to="/" className="admin-brand-link">
            MiTienda <span className="admin-role-badge">Admin</span>
          </Link>
        </div>

        <nav className="nav-links">

          <button
            type="button"
            onClick={cerrarSesion}
            className="btn-ingresar admin-logout-btn"
          >
            Cerrar Sesión
          </button>
        </nav>
      </header>

      <main className="main-container admin-main-container">
        {/* Panel lateral izquierdo */}
        <aside className="sidebar admin-sidebar">
        <div className="admin-sidebar-header">
          <h3>Panel Administrador</h3>
          <p className="admin-sidebar-subtitle">Navegación del sistema</p>
        </div>
          <div className="admin-menu-list">
            {opcionesMenu.map((item) => {
              const activa = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`admin-menu-item ${activa ? 'is-active' : ''}`}
                >
                  <span className="admin-menu-title">{item.label}</span>
                  <span className="admin-menu-desc">{item.desc}</span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Contenido principal */}
        <section className="catalog admin-content">
          <div className="catalog-header admin-content-header">
            <div>
              <h2>{seccionActual.titulo}</h2>
              <p>{seccionActual.subtitulo}</p>
            </div>
          </div>

          {mensaje && <div className="admin-alert admin-alert-success">{mensaje}</div>}
          {error && <div className="admin-alert admin-alert-error">{error}</div>}

          {tab === 'dashboard' && (
            <>
              <div className="admin-kpi-grid">
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Ventas Totales</span>
                  <strong className="admin-kpi-value">
                    S/ {Number(resumen.ventas_totales || 0).toFixed(2)}
                  </strong>
                </div>
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Total Pedidos</span>
                  <strong className="admin-kpi-value">{resumen.total_pedidos || 0}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Clientes Registrados</span>
                  <strong className="admin-kpi-value">{resumen.total_clientes || 0}</strong>
                </div>
                <div className="admin-kpi-card">
                  <span className="admin-kpi-label">Productos Activos</span>
                  <strong className="admin-kpi-value">{resumen.productos_activos || 0}</strong>
                </div>
              </div>

              <div className="admin-section-block">
                <div className="admin-section-banner">
                  <h3>Ranking de Compradores</h3>
                </div>
                <div className="admin-table-card">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Cliente</th>
                        <th>Correo</th>
                        <th>Pedidos</th>
                        <th>Total Gastado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rankingCompradores.map((item, idx) => (
                        <tr key={item.id_cliente}>
                          <td>{idx + 1}</td>
                          <td>{item.cliente}</td>
                          <td>{item.correo}</td>
                          <td>{item.total_pedidos}</td>
                          <td><strong>S/ {Number(item.total_gastado).toFixed(2)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="admin-section-block">
                <div className="admin-section-banner">
                  <h3>Productos Más Vendidos</h3>
                </div>
                <div className="admin-table-card">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Producto</th>
                        <th>Precio</th>
                        <th>Unidades Vendidas</th>
                        <th>Ingresos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productosMasVendidos.map((prod, idx) => (
                        <tr key={prod.id_producto}>
                          <td>{idx + 1}</td>
                          <td>{prod.nombre}</td>
                          <td>S/ {Number(prod.precio).toFixed(2)}</td>
                          <td>{prod.unidades_vendidas}</td>
                          <td><strong>S/ {Number(prod.ingresos_generados).toFixed(2)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'productos' && (
            <div className="admin-section-block">
              <div className="admin-section-banner">
                <h3>Catálogo e Inventario ({productos.length})</h3>
              </div>
              <div className="admin-table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Imagen</th>
                      <th>Nombre</th>
                      <th>Precio</th>
                      <th>Stock Disp.</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {productos.map((prod) => (
                      <tr key={prod.id_producto}>
                        <td>{prod.id_producto}</td>
                        <td>
                          {prod.imagen_url && (
                            <img
                              src={`${SERVER_URL}${prod.imagen_url.startsWith('/') ? '' : '/'}${prod.imagen_url}`}
                              alt={prod.nombre}
                              className="admin-thumb-img"
                            />
                          )}
                        </td>
                        <td>
                          {editandoProdId === prod.id_producto ? (
                            <input
                              className="admin-inline-input"
                              value={formProd.nombre}
                              onChange={(e) => setFormProd({ ...formProd, nombre: e.target.value })}
                            />
                          ) : (
                            prod.nombre
                          )}
                        </td>
                        <td>
                          {editandoProdId === prod.id_producto ? (
                            <input
                              type="number"
                              step="0.01"
                              className="admin-inline-input admin-input-sm"
                              value={formProd.precio}
                              onChange={(e) => setFormProd({ ...formProd, precio: e.target.value })}
                            />
                          ) : (
                            `S/ ${Number(prod.precio).toFixed(2)}`
                          )}
                        </td>
                        <td>{prod.stock_disponible}</td>
                        <td>
                          {editandoProdId === prod.id_producto ? (
                            <select
                              className="admin-inline-select"
                              value={formProd.estado}
                              onChange={(e) => setFormProd({ ...formProd, estado: e.target.value })}
                            >
                              <option value="activo">activo</option>
                              <option value="inactivo">inactivo</option>
                            </select>
                          ) : (
                            <span className={`admin-status-pill ${prod.estado === 'activo' ? 'is-active' : 'is-inactive'}`}>
                              {prod.estado}
                            </span>
                          )}
                        </td>
                        <td>
                          {editandoProdId === prod.id_producto ? (
                            <div className="admin-action-group">
                              <button
                                type="button"
                                className="btn-agregar admin-btn-sm"
                                onClick={() => guardarProducto(prod.id_producto)}
                              >
                                Guardar
                              </button>
                              <button
                                type="button"
                                className="btn-detalles admin-btn-sm"
                                onClick={() => setEditandoProdId(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn-detalles admin-btn-sm"
                              onClick={() => iniciarEdicionProducto(prod)}
                            >
                              Editar
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'clientes' && (
            <div className="admin-section-block">
              <div className="admin-section-banner">
                <h3>Clientes Registrados ({clientes.length})</h3>
              </div>
              <div className="admin-table-card">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Nombres</th>
                      <th>Apellidos</th>
                      <th>Correo</th>
                      <th>Teléfono</th>
                      <th>Rol</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientes.map((cli) => (
                      <tr key={cli.id_cliente}>
                        <td>{cli.id_cliente}</td>
                        <td>
                          {editandoCliId === cli.id_cliente ? (
                            <input
                              className="admin-inline-input"
                              value={formCli.nombres}
                              onChange={(e) => setFormCli({ ...formCli, nombres: e.target.value })}
                            />
                          ) : (
                            cli.nombres
                          )}
                        </td>
                        <td>
                          {editandoCliId === cli.id_cliente ? (
                            <input
                              className="admin-inline-input"
                              value={formCli.apellidos}
                              onChange={(e) => setFormCli({ ...formCli, apellidos: e.target.value })}
                            />
                          ) : (
                            cli.apellidos
                          )}
                        </td>
                        <td>
                          {editandoCliId === cli.id_cliente ? (
                            <input
                              className="admin-inline-input"
                              value={formCli.correo}
                              onChange={(e) => setFormCli({ ...formCli, correo: e.target.value })}
                            />
                          ) : (
                            cli.correo
                          )}
                        </td>
                        <td>
                          {editandoCliId === cli.id_cliente ? (
                            <input
                              className="admin-inline-input admin-input-sm"
                              value={formCli.telefono}
                              onChange={(e) => setFormCli({ ...formCli, telefono: e.target.value })}
                            />
                          ) : (
                            cli.telefono || '-'
                          )}
                        </td>
                        <td>
                          <span className={`admin-role-pill ${Number(cli.id_rol) === 2 ? 'is-admin' : 'is-client'}`}>
                            {Number(cli.id_rol) === 2 ? 'Admin' : 'Cliente'}
                          </span>
                        </td>
                        <td>
                          {editandoCliId === cli.id_cliente ? (
                            <div className="admin-action-group">
                              <button
                                type="button"
                                className="btn-agregar admin-btn-sm"
                                onClick={() => guardarCliente(cli.id_cliente)}
                              >
                                Guardar
                              </button>
                              <button
                                type="button"
                                className="btn-detalles admin-btn-sm"
                                onClick={() => setEditandoCliId(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <div className="admin-action-group">
                              <button
                                type="button"
                                className="btn-detalles admin-btn-sm"
                                onClick={() => iniciarEdicionCliente(cli)}
                              >
                                Editar
                              </button>
                              {Number(cli.id_rol) !== 2 && (
                                <button
                                  type="button"
                                  className="admin-btn-danger admin-btn-sm"
                                  onClick={() => eliminarCliente(cli.id_cliente)}
                                >
                                  Eliminar
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'promociones' && (
            <>
              <div className="admin-section-block">
                <div className="admin-section-banner">
                  <h3>Nueva Promoción</h3>
                </div>
                <div className="admin-form-card">
                  <form onSubmit={crearPromocion} className="admin-promo-grid">
                    <input
                      className="admin-inline-input"
                      placeholder="Nombre promoción"
                      value={formPromo.nombre}
                      onChange={(e) => setFormPromo({ ...formPromo, nombre: e.target.value })}
                      required
                    />
                    <input
                      className="admin-inline-input"
                      placeholder="Descripción"
                      value={formPromo.descripcion}
                      onChange={(e) => setFormPromo({ ...formPromo, descripcion: e.target.value })}
                    />
                    <select
                      className="admin-inline-select"
                      value={formPromo.tipo_descuento}
                      onChange={(e) => setFormPromo({ ...formPromo, tipo_descuento: e.target.value })}
                    >
                      <option value="porcentaje">Porcentaje (%)</option>
                      <option value="monto">Monto fijo (S/)</option>
                    </select>
                    <input
                      type="number"
                      step="0.01"
                      className="admin-inline-input"
                      placeholder="Valor descuento"
                      value={formPromo.valor_descuento}
                      onChange={(e) => setFormPromo({ ...formPromo, valor_descuento: e.target.value })}
                      required
                    />
                    <select
                      className="admin-inline-select"
                      value={formPromo.id_producto}
                      onChange={(e) => setFormPromo({ ...formPromo, id_producto: e.target.value })}
                    >
                      <option value="">Asignar a producto (opcional)</option>
                      {productos.map((p) => (
                        <option key={p.id_producto} value={p.id_producto}>
                          {p.id_producto} - {p.nombre}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn-agregar admin-submit-btn">
                      Crear Promoción
                    </button>
                  </form>
                </div>
              </div>

              <div className="admin-section-block">
                <div className="admin-section-banner">
                  <h3>Promociones Registradas</h3>
                </div>
                <div className="admin-table-card">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Nombre</th>
                        <th>Tipo</th>
                        <th>Valor</th>
                        <th>Vigencia</th>
                        <th>Estado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promociones.map((promo) => (
                        <tr key={promo.id_promocion}>
                          <td>{promo.id_promocion}</td>
                          <td>{promo.nombre}</td>
                          <td>{promo.tipo_descuento}</td>
                          <td>{promo.valor_descuento}</td>
                          <td>
                            {String(promo.fecha_inicio).slice(0, 10)} al {String(promo.fecha_fin).slice(0, 10)}
                          </td>
                          <td>
                            <span className={`admin-status-pill ${promo.estado === 'activo' ? 'is-active' : 'is-inactive'}`}>
                              {promo.estado}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminPage;