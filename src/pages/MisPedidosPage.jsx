
import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import axios from 'axios';

const API = 'http://localhost:3001/ecommer';

function MisPedidosPage() {
    const [pedidos, setPedidos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelado = false;

        const token =
            sessionStorage.getItem('token') ||
            localStorage.getItem('token');

        if (!token) {
            setError('Debes iniciar sesión para consultar tus pedidos.');
            setCargando(false);
            return;
        }

        axios.get(`${API}/pedido/mis-pedidos`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        })
            .then((res) => {
                if (!cancelado) {
                    setPedidos(
                        Array.isArray(res.data?.pedidos)
                            ? res.data.pedidos
                            : []
                    );
                }
            })
            .catch((error) => {
                console.error('Error al consultar los pedidos:', error);

                if (!cancelado) {
                    setError(
                        error.response?.data?.message ||
                        'No se pudo cargar tu historial de pedidos.'
                    );
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setCargando(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

    const formatoFecha = (fecha) => {
        if (!fecha) return 'Fecha no disponible';

        const fechaConvertida = new Date(fecha);

        if (Number.isNaN(fechaConvertida.getTime())) {
            return 'Fecha no disponible';
        }

        return fechaConvertida.toLocaleDateString('es-PE', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    const obtenerEstado = (pedido) => {
        const estadoEnvio = pedido.estado_envio?.toLowerCase();
        const estadoPedido = pedido.estado_pedido?.toLowerCase();

        if (estadoEnvio === 'entregado') return 'Entregado';
        if (estadoEnvio === 'en_transito') return 'En camino';
        if (estadoEnvio === 'cancelado' || estadoPedido === 'cancelado') {
            return 'Cancelado';
        }

        if (
            estadoEnvio === 'preparando' ||
            estadoPedido === 'procesando'
        ) {
            return 'En proceso';
        }

        return 'En proceso';
    };

    const estiloEstado = (estado) => {
        if (estado === 'Entregado') {
            return { background: '#dcfce7', color: '#166534' };
        }

        if (estado === 'Cancelado') {
            return { background: '#fee2e2', color: '#991b1b' };
        }

        return { background: '#dbeafe', color: '#1d4ed8' };
    };

    return (
        <main style={{
            minHeight: '100vh',
            background: '#f5f5f5',
            padding: '35px 20px'
        }}>
            <div style={{
                maxWidth: '950px',
                margin: '0 auto'
            }}>
                <Link
                    to="/"
                    style={{
                        color: '#333',
                        textDecoration: 'none',
                        display: 'inline-block',
                        marginBottom: '25px'
                    }}
                >
                    ← Volver a la tienda
                </Link>

                <h1 style={{ marginBottom: '8px' }}>
                    Mis pedidos
                </h1>

                <p style={{
                    color: '#666',
                    marginBottom: '30px'
                }}>
                    Consulta tus compras y el estado de tus envíos.
                </p>

                {cargando ? (
                    <div style={{
                        background: '#fff',
                        padding: '35px',
                        borderRadius: '10px',
                        textAlign: 'center'
                    }}>
                        Cargando tus pedidos...
                    </div>
                ) : error ? (
                    <div style={{
                        background: '#fff',
                        padding: '30px',
                        borderRadius: '10px',
                        textAlign: 'center'
                    }}>
                        <p style={{ color: '#c0392b' }}>{error}</p>
                        <Link to="/login">Iniciar sesión</Link>
                    </div>
                ) : pedidos.length === 0 ? (
                    <div style={{
                        background: '#fff',
                        padding: '40px 20px',
                        borderRadius: '10px',
                        textAlign: 'center'
                    }}>
                        <h3>Aún no tienes pedidos</h3>
                        <p style={{ color: '#666' }}>
                            Cuando realices una compra, aparecerá aquí.
                        </p>
                        <Link
                            to="/"
                            style={{
                                display: 'inline-block',
                                marginTop: '15px',
                                padding: '10px 20px',
                                background: '#222',
                                color: '#fff',
                                borderRadius: '6px',
                                textDecoration: 'none'
                            }}
                        >
                            Ir a comprar
                        </Link>
                    </div>
                ) : (
                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '18px'
                    }}>
                        {pedidos.map((pedido) => {
                            const estado = obtenerEstado(pedido);

                            const comprobante = [
                                pedido.serie,
                                pedido.numero
                            ].filter(Boolean).join('-');

                            return (
                                <article
                                    key={pedido.id_pedido}
                                    style={{
                                        background: '#fff',
                                        padding: '24px',
                                        borderRadius: '10px',
                                        boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                                    }}
                                >
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        flexWrap: 'wrap',
                                        gap: '12px'
                                    }}>
                                        <div>
                                            <h3 style={{ margin: 0 }}>
                                                Pedido #{pedido.id_pedido}
                                            </h3>

                                            <p style={{
                                                color: '#777',
                                                margin: '7px 0 0'
                                            }}>
                                                {formatoFecha(pedido.fecha_pedido)}
                                            </p>
                                        </div>

                                        <span style={{
                                            ...estiloEstado(estado),
                                            padding: '7px 13px',
                                            borderRadius: '20px',
                                            fontSize: '13px',
                                            fontWeight: '600'
                                        }}>
                                            {estado}
                                        </span>
                                    </div>

                                    <hr style={{
                                        border: 0,
                                        borderTop: '1px solid #eee',
                                        margin: '20px 0'
                                    }} />

                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                                        gap: '18px'
                                    }}>
                                        <div>
                                            <p style={{ color: '#888', margin: 0 }}>
                                                Total pagado
                                            </p>
                                            <strong style={{
                                                display: 'block',
                                                marginTop: '6px',
                                                fontSize: '18px'
                                            }}>
                                                S/ {Number(pedido.total ?? 0).toFixed(2)}
                                            </strong>
                                        </div>

                                        <div>
                                            <p style={{ color: '#888', margin: 0 }}>
                                                Empresa de envío
                                            </p>
                                            <strong style={{
                                                display: 'block',
                                                marginTop: '6px'
                                            }}>
                                                {pedido.empresa_delivery || 'Pendiente de asignación'}
                                            </strong>
                                        </div>

                                        <div>
                                            <p style={{ color: '#888', margin: 0 }}>
                                                Seguimiento
                                            </p>
                                            <strong style={{
                                                display: 'block',
                                                marginTop: '6px'
                                            }}>
                                                {pedido.codigo_seguimiento || 'Pendiente'}
                                            </strong>
                                        </div>

                                        <div>
                                            <p style={{ color: '#888', margin: 0 }}>
                                                Comprobante
                                            </p>
                                            <strong style={{
                                                display: 'block',
                                                marginTop: '6px'
                                            }}>
                                                {pedido.tipo_comprobante || 'No disponible'}
                                                {comprobante ? ` - ${comprobante}` : ''}
                                            </strong>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </main>
    );
}

export default MisPedidosPage;
