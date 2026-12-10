
import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import axios from 'axios';
import '../Checkout.css';

const API = 'http://localhost:3001/ecommer';

function PagoPage() {
  const location = useLocation();

  // Recuperar el pedido aunque se recargue la página
  const recuperarPedido = () => {
    try {
      return JSON.parse(
        sessionStorage.getItem('pedidoPendiente') || 'null'
      );
    } catch {
      return null;
    }
  };

  const pedidoGuardado = recuperarPedido();

  const idPedido = Number(
    location.state?.id_pedido ??
    pedidoGuardado?.id_pedido
  );

  const total = Number(
    location.state?.total ??
    pedidoGuardado?.total
  );

  const pedidoValido =
    Number.isInteger(idPedido) &&
    idPedido > 0 &&
    Number.isFinite(total) &&
    total > 0;

  const [metodoPago, setMetodoPago] = useState('');
  const [tipoComprobante, setTipoComprobante] = useState('boleta');

  const [datosFactura, setDatosFactura] = useState({
    ruc: '',
    razon_social: '',
    direccion_fiscal: ''
  });

  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');
  const [resultadoPago, setResultadoPago] = useState(null);

  // Desglose de IGV incluido, usando 18 % para la simulación
  const subtotal = pedidoValido
    ? Number((total / 1.18).toFixed(2))
    : 0;

  const igv = pedidoValido
    ? Number((total - subtotal).toFixed(2))
    : 0;

  const formatearPrecio = (valor) =>
    `S/ ${Number(valor).toFixed(2)}`;

  const cambiarDatoFactura = (e) => {
    const { name, value } = e.target;

    setDatosFactura((anterior) => ({
      ...anterior,
      [name]: value
    }));
  };

  // Realizar el pago simulado mediante la API de Rodick
  const confirmarPago = async (e) => {
    e.preventDefault();

    setError('');

    const token = sessionStorage.getItem('token');

    if (!pedidoValido) {
      setError('No se encontró un pedido válido.');
      return;
    }

    if (!token) {
      setError('Tu sesión no está disponible. Inicia sesión.');
      return;
    }

    if (!metodoPago) {
      setError('Selecciona un método de pago.');
      return;
    }

    if (tipoComprobante === 'factura') {
      if (!/^\d{11}$/.test(datosFactura.ruc.trim())) {
        setError('Ingresa un RUC de 11 dígitos.');
        return;
      }

      if (
        !datosFactura.razon_social.trim() ||
        !datosFactura.direccion_fiscal.trim()
      ) {
        setError('Completa los datos de facturación.');
        return;
      }
    }

    setProcesando(true);

    // Identificadores provisionales para el flujo simulado.
    // En producción debe generarlos el backend.
    const momento = Date.now();

    const codigoTransaccion = `SIM-${momento}`;

    const serie = tipoComprobante === 'factura'
      ? 'F001'
      : 'B001';

    const numero = String(momento).slice(-8);

    // Nombres y orden indicados por Rodick
    const datosPago = {
      id_pedido: idPedido,
      monto: total,
      metodo_pago: metodoPago,
      codigo_transaccion: codigoTransaccion,
      tipo_comprobante: tipoComprobante,
      serie: serie,
      numero: numero,
      subtotal: subtotal,
      igv: igv,
      total: total,
      ruc: tipoComprobante === 'factura'
        ? datosFactura.ruc.trim()
        : null,
      razon_social: tipoComprobante === 'factura'
        ? datosFactura.razon_social.trim()
        : null,
      direccion_fiscal: tipoComprobante === 'factura'
        ? datosFactura.direccion_fiscal.trim()
        : null
    };

    try {
      const respuesta = await axios.put(
        `${API}/pago`,
        datosPago,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      // No mostrar éxito si el backend rechazó la operación
      if (respuesta.data?.estado !== 'aprobado') {
        setError(
          respuesta.data?.message ||
          'El pago no fue aprobado.'
        );
        return;
      }

      setResultadoPago({
        pagoID: respuesta.data.pagoID,
        facturacionID: respuesta.data.facturacionID
      });

      // Evitar reutilizar el pedido pendiente al navegar
      sessionStorage.removeItem('pedidoPendiente');

    } catch (err) {
      console.error('Error al procesar el pago:', err);

      if (err.response?.status === 401) {
        sessionStorage.removeItem('token');
        setError('Tu sesión expiró. Inicia sesión nuevamente.');
      } else {
        setError(
          err.response?.data?.error ||
          err.response?.data?.message ||
          'No se pudo procesar el pago.'
        );
      }

    } finally {
      setProcesando(false);
    }
  };

  // Mostrar resultado de la simulación
  if (resultadoPago) {
    return (
      <main className="checkout-page">
        <div className="checkout-confirmacion">
          <div className="checkout-confirmacion-icono">
            ✓
          </div>

          <h1>¡Pago aprobado!</h1>

          <p>
            Tu compra fue procesada correctamente.
            El comprobante ha sido generado.
          </p>

          <div className="checkout-confirmacion-datos">
            <p>
              <strong>Pedido:</strong> #{idPedido}
            </p>

            <p>
              <strong>Pago:</strong> #{resultadoPago.pagoID}
            </p>

            <p>
              <strong>Comprobante:</strong>
              {' '}#{resultadoPago.facturacionID}
            </p>

            <p>
              <strong>Total:</strong> {formatearPrecio(total)}
            </p>
          </div>

          <p className="checkout-simulacion">
            Operación simulada para el proyecto académico.
          </p>

          <Link to="/" className="checkout-btn">
            Volver a la tienda
          </Link>
        </div>
      </main>
    );
  }

  // No permitir pagos sin un pedido válido
  if (!pedidoValido) {
    return (
      <main className="checkout-page">
        <div className="checkout-confirmacion">
          <h1>No hay un pedido pendiente</h1>
          <p>
            Primero debes confirmar tu carrito y tu dirección.
          </p>

          <Link to="/carrito" className="checkout-btn">
            Volver al carrito
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <Link to="/orders" className="checkout-volver">
        ← Volver al pedido
      </Link>

      <div className="checkout-header">
        <span className="checkout-eyebrow">PASO 3 DE 3</span>
        <h1>Finalizar pago</h1>
        <p>
          Selecciona cómo deseas pagar y el comprobante
          de tu compra.
        </p>
      </div>

      {error && (
        <div className="checkout-error" role="alert">
          {error}
        </div>
      )}

      <form
        className="checkout-grid"
        onSubmit={confirmarPago}
      >
        {/* MÓDULO 1: método y comprobante */}
        <section className="checkout-card">
          <div className="checkout-card-header">
            <h2>Datos del pago</h2>
          </div>

          <p className="checkout-descripcion">
            Este proyecto utiliza una pasarela simulada.
            No ingreses datos bancarios reales.
          </p>

          <div className="checkout-form">
            <h3>Método de pago</h3>

            <div className="checkout-metodos">
              {[
                { valor: 'yape', nombre: 'Yape' },
                { valor: 'plin', nombre: 'Plin' },
                { valor: 'tarjeta', nombre: 'Tarjeta simulada' },
                {
                  valor: 'transferencia',
                  nombre: 'Transferencia simulada'
                }
              ].map((opcion) => (
                <label
                  key={opcion.valor}
                  className={`checkout-metodo ${
                    metodoPago === opcion.valor
                      ? 'checkout-metodo--activo'
                      : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="metodoPago"
                    value={opcion.valor}
                    checked={metodoPago === opcion.valor}
                    onChange={(e) =>
                      setMetodoPago(e.target.value)
                    }
                  />

                  <span>{opcion.nombre}</span>
                </label>
              ))}
            </div>

            <h3>Tipo de comprobante</h3>

            <div className="checkout-metodos">
              <label className="checkout-metodo">
                <input
                  type="radio"
                  name="tipoComprobante"
                  value="boleta"
                  checked={tipoComprobante === 'boleta'}
                  onChange={(e) =>
                    setTipoComprobante(e.target.value)
                  }
                />
                <span>Boleta</span>
              </label>

              <label className="checkout-metodo">
                <input
                  type="radio"
                  name="tipoComprobante"
                  value="factura"
                  checked={tipoComprobante === 'factura'}
                  onChange={(e) =>
                    setTipoComprobante(e.target.value)
                  }
                />
                <span>Factura</span>
              </label>
            </div>

            {tipoComprobante === 'factura' && (
              <div className="checkout-form checkout-factura">
                <label htmlFor="ruc">RUC</label>
                <input
                  id="ruc"
                  name="ruc"
                  value={datosFactura.ruc}
                  onChange={cambiarDatoFactura}
                  placeholder="11 dígitos"
                  inputMode="numeric"
                  maxLength={11}
                  required
                />

                <label htmlFor="razon_social">
                  Razón social
                </label>
                <input
                  id="razon_social"
                  name="razon_social"
                  value={datosFactura.razon_social}
                  onChange={cambiarDatoFactura}
                  placeholder="Razón social"
                  required
                />

                <label htmlFor="direccion_fiscal">
                  Dirección fiscal
                </label>
                <input
                  id="direccion_fiscal"
                  name="direccion_fiscal"
                  value={datosFactura.direccion_fiscal}
                  onChange={cambiarDatoFactura}
                  placeholder="Dirección fiscal"
                  required
                />
              </div>
            )}
          </div>
        </section>

        {/* MÓDULO 2: resumen de pago */}
        <section className="checkout-card">
          <div className="checkout-card-header">
            <h2>Resumen de pago</h2>
          </div>

          <p className="checkout-descripcion">
            Pedido #{idPedido}
          </p>

          <div className="checkout-desglose">
            <div>
              <span>Subtotal sin IGV</span>
              <span>{formatearPrecio(subtotal)}</span>
            </div>

            <div>
              <span>IGV incluido (18 %)</span>
              <span>{formatearPrecio(igv)}</span>
            </div>
          </div>

          <div className="checkout-total">
            <span>Total a pagar</span>
            <strong>{formatearPrecio(total)}</strong>
          </div>

          <div className="checkout-acciones">
            <button
              type="submit"
              className="checkout-btn"
              disabled={procesando || !metodoPago}
            >
              {procesando
                ? 'Procesando pago...'
                : 'Confirmar pago'}
            </button>

            <p>
              El resultado será simulado por el backend.
            </p>
          </div>
        </section>
      </form>
    </main>
  );
}

export default PagoPage;
