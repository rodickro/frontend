
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router';
import '../App.css';
import axios from 'axios';

const API = 'http://localhost:3001/ecommer';

// Normalizar texto para buscar sin distinguir tildes ni mayúsculas
const normalizarTexto = (texto = '') => {
    return texto
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
};

// Obtener un campo aunque el nombre cambie entre mayúsculas o alias
const obtenerCampo = (producto, campos) => {
    for (const campo of campos) {
        const valor = producto?.[campo];

        if (
            valor !== undefined &&
            valor !== null &&
            String(valor).trim() !== ''
        ) {
            return String(valor).trim();
        }
    }

    return '';
};

// Obtener las tallas de un producto
const obtenerTallasProducto = (producto) => {
    const valor = producto?.tallas ?? producto?.Tallas ?? '';

    const tallas = Array.isArray(valor)
        ? valor
        : String(valor).split('|');

    return [...new Set(
        tallas
            .map((talla) => String(talla).trim())
            .filter(Boolean)
    )];
};

// Obtener opciones únicas desde los productos
const obtenerOpcionesUnicas = (lista, campos) => {
    const opciones = lista
        .map((producto) => obtenerCampo(producto, campos))
        .filter(Boolean);

    return [...new Set(opciones)].sort((a, b) =>
        a.localeCompare(b, 'es', {
            sensitivity: 'base',
            numeric: true
        })
    );
};

// Ordenar tallas de ropa y calzado
const compararTallas = (a, b) => {
    const ordenRopa = [
        'XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'
    ];

    const indiceA = ordenRopa.indexOf(a.toUpperCase());
    const indiceB = ordenRopa.indexOf(b.toUpperCase());

    if (indiceA !== -1 && indiceB !== -1) {
        return indiceA - indiceB;
    }

    if (indiceA !== -1) return -1;
    if (indiceB !== -1) return 1;

    const numeroA = Number(a);
    const numeroB = Number(b);

    const esNumeroA = a.trim() !== '' && Number.isFinite(numeroA);
    const esNumeroB = b.trim() !== '' && Number.isFinite(numeroB);

    if (esNumeroA && esNumeroB) {
        return numeroA - numeroB;
    }

    return a.localeCompare(b, 'es', {
        numeric: true,
        sensitivity: 'base'
    });
};

// Construir correctamente la URL de las imágenes
const obtenerImagen = (ruta) => {
    if (!ruta) return null;

    if (/^https?:\/\//i.test(ruta)) {
        return ruta;
    }

    return `http://localhost:3001/${ruta.replace(/^\/+/, '')}`;
};

const coincideFiltro = (valor, filtro) => {
    return (
        filtro === 'Todos' ||
        normalizarTexto(valor) === normalizarTexto(filtro)
    );
};

function PrincipalPage() {
    const navigate = useNavigate();

    const [cartCount, setCartCount] = useState(0);
    const [productos, setProductos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [sesionActiva, setSesionActiva] = useState(false);

    // Estados de los filtros
    const [categoria, setCategoria] = useState('Todos');
    const [subcategoria, setSubcategoria] = useState('Todos');
    const [genero, setGenero] = useState('Todos');
    const [marca, setMarca] = useState('Todos');
    const [talla, setTalla] = useState('Todos');
    const [orden, setOrden] = useState('mas_vendidos');

    // Estados de búsqueda
    const [busqueda, setBusqueda] = useState('');
    const [mostrarSugerencias, setMostrarSugerencias] = useState(false);

    // Cerrar sesión
    const cerrarSesion = () => {
        sessionStorage.removeItem('token');
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');

        setSesionActiva(false);
        setCartCount(0);

        navigate('/');
    };

    // Reiniciar filtros
    const limpiarFiltros = () => {
        setCategoria('Todos');
        setSubcategoria('Todos');
        setGenero('Todos');
        setMarca('Todos');
        setTalla('Todos');
        setOrden('mas_vendidos');
        setBusqueda('');
        setMostrarSugerencias(false);
    };

    // Consultar el catálogo una sola vez
    useEffect(() => {
        let cancelado = false;

        axios.get(`${API}/principal`)
            .then((res) => {
                if (!cancelado) {
                    setProductos(
                        Array.isArray(res.data) ? res.data : []
                    );
                    setCargando(false);
                }
            })
            .catch((error) => {
                console.error('Error al traer productos:', error);

                if (!cancelado) {
                    setProductos([]);
                    setCargando(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, []);

    // Consultar la cantidad real de productos del carrito
// Consultar el carrito y validar la sesión
useEffect(() => {
    const token =
        sessionStorage.getItem('token') ||
        localStorage.getItem('token');

    if (!token) {
        setCartCount(0);
        setSesionActiva(false);
        return;
    }

    let cancelado = false;

    axios.get(`${API}/carrito`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
        .then((res) => {
            const productosCarrito = Array.isArray(res.data?.productos)
                ? res.data.productos
                : [];

            const cantidadTotal = productosCarrito.reduce(
                (total, producto) => {
                    const cantidad = Number(producto.cantidad ?? 1);

                    return total + (
                        Number.isFinite(cantidad) ? cantidad : 0
                    );
                },
                0
            );

            if (!cancelado) {
                setCartCount(cantidadTotal);
                setSesionActiva(true);
            }
        })
        .catch((error) => {
            console.error('Error al consultar el carrito:', error);

            if (!cancelado) {
                setCartCount(0);

                if ([401, 403].includes(error.response?.status)) {
                    sessionStorage.removeItem('token');
                    localStorage.removeItem('token');
                    localStorage.removeItem('usuario');

                    setSesionActiva(false);
                }
            }
        });

    return () => {
        cancelado = true;
    };
}, []);

    // Opciones dinámicas de categoría
    const categoriasDisponibles = useMemo(() => {
        return obtenerOpcionesUnicas(
            productos,
            ['Categoría', 'categoria', 'Categoria']
        );
    }, [productos]);

    // Productos correspondientes a la categoría seleccionada
    const productosCategoria = useMemo(() => {
        return productos.filter((producto) => {
            const categoriaProducto = obtenerCampo(
                producto,
                ['Categoría', 'categoria', 'Categoria']
            );

            return coincideFiltro(categoriaProducto, categoria);
        });
    }, [productos, categoria]);

    // Subcategorías disponibles según la categoría
    const subcategoriasDisponibles = useMemo(() => {
        return obtenerOpcionesUnicas(
            productosCategoria,
            ['Subcategoria', 'subcategoria', 'Subcategoría']
        );
    }, [productosCategoria]);

    // Opciones dinámicas de género
    const generosDisponibles = useMemo(() => {
        return obtenerOpcionesUnicas(
            productos,
            ['Género', 'genero', 'Genero']
        );
    }, [productos]);

    // Marcas disponibles según la categoría seleccionada
    const marcasDisponibles = useMemo(() => {
        return obtenerOpcionesUnicas(
            productosCategoria,
            ['Marca', 'marca']
        );
    }, [productosCategoria]);

    // Productos que sirven para determinar las tallas disponibles
    const productosParaTallas = useMemo(() => {
        return productos.filter((producto) => {
            const categoriaProducto = obtenerCampo(
                producto,
                ['Categoría', 'categoria', 'Categoria']
            );

            const subcategoriaProducto = obtenerCampo(
                producto,
                ['Subcategoria', 'subcategoria', 'Subcategoría']
            );

            const generoProducto = obtenerCampo(
                producto,
                ['Género', 'genero', 'Genero']
            );

            const marcaProducto = obtenerCampo(
                producto,
                ['Marca', 'marca']
            );

            return (
                coincideFiltro(categoriaProducto, categoria) &&
                coincideFiltro(subcategoriaProducto, subcategoria) &&
                coincideFiltro(generoProducto, genero) &&
                coincideFiltro(marcaProducto, marca)
            );
        });
    }, [productos, categoria, subcategoria, genero, marca]);

    // Tallas reales de los productos que coinciden con los filtros
    const tallasDisponibles = useMemo(() => {
        const conjuntoTallas = new Set();

        productosParaTallas.forEach((producto) => {
            obtenerTallasProducto(producto).forEach((tallaProducto) => {
                conjuntoTallas.add(tallaProducto);
            });
        });

        return [
            'Todos',
            ...Array.from(conjuntoTallas).sort(compararTallas)
        ];
    }, [productosParaTallas]);

    // Si una talla deja de estar disponible, volver a Todas
    useEffect(() => {
        if (
            talla !== 'Todos' &&
            !tallasDisponibles.some(
                (opcion) =>
                    normalizarTexto(opcion) === normalizarTexto(talla)
            )
        ) {
            setTalla('Todos');
        }
    }, [talla, tallasDisponibles]);

    // Si una marca deja de estar disponible, volver a Todas
    useEffect(() => {
        if (
            marca !== 'Todos' &&
            !marcasDisponibles.some(
                (opcion) =>
                    normalizarTexto(opcion) === normalizarTexto(marca)
            )
        ) {
            setMarca('Todos');
        }
    }, [marca, marcasDisponibles]);

    // Aplicar todos los filtros y el ordenamiento localmente
    const productosFiltrados = useMemo(() => {
        let resultado = productos.filter((producto) => {
            const categoriaProducto = obtenerCampo(
                producto,
                ['Categoría', 'categoria', 'Categoria']
            );

            const subcategoriaProducto = obtenerCampo(
                producto,
                ['Subcategoria', 'subcategoria', 'Subcategoría']
            );

            const generoProducto = obtenerCampo(
                producto,
                ['Género', 'genero', 'Genero']
            );

            const marcaProducto = obtenerCampo(
                producto,
                ['Marca', 'marca']
            );

            const coincideTalla =
                talla === 'Todos' ||
                obtenerTallasProducto(producto).some(
                    (tallaProducto) =>
                        normalizarTexto(tallaProducto) ===
                        normalizarTexto(talla)
                );

            return (
                coincideFiltro(categoriaProducto, categoria) &&
                coincideFiltro(subcategoriaProducto, subcategoria) &&
                coincideFiltro(generoProducto, genero) &&
                coincideFiltro(marcaProducto, marca) &&
                coincideTalla
            );
        });

        // Ordenamiento por precio
        if (orden === 'precio_asc') {
            resultado.sort((a, b) => {
                return Number(a.precio_final ?? a.precio) -
                    Number(b.precio_final ?? b.precio);
            });
        }

        if (orden === 'precio_desc') {
            resultado.sort((a, b) => {
                return Number(b.precio_final ?? b.precio) -
                    Number(a.precio_final ?? a.precio);
            });
        }

        // Los identificadores sirven como referencia si no viene fecha_registro
        if (orden === 'mas_recientes') {
            resultado.sort((a, b) => {
                const fechaA = Date.parse(a.fecha_registro || '') ||
                    Number(a.idproducto ?? a.id_producto ?? 0);

                const fechaB = Date.parse(b.fecha_registro || '') ||
                    Number(b.idproducto ?? b.id_producto ?? 0);

                return fechaB - fechaA;
            });
        }

        // Búsqueda por nombre
        const terminoNormalizado = normalizarTexto(busqueda);

        if (terminoNormalizado !== '') {
            resultado = resultado.filter((producto) =>
                normalizarTexto(producto.nombre).includes(terminoNormalizado)
            );

            resultado.sort((a, b) => {
                const nombreA = normalizarTexto(a.nombre);
                const nombreB = normalizarTexto(b.nombre);

                const empiezaA = nombreA.startsWith(terminoNormalizado) ? 0 : 1;
                const empiezaB = nombreB.startsWith(terminoNormalizado) ? 0 : 1;

                return empiezaA - empiezaB;
            });
        }

        return resultado;
    }, [
        productos,
        categoria,
        subcategoria,
        genero,
        marca,
        talla,
        orden,
        busqueda
    ]);

    const terminoNormalizado = normalizarTexto(busqueda);

    return (
        <>
            <header className="navbar">
                <div className="navbar-brand">
                    MiTienda
                </div>

                {/* Barra de búsqueda con sugerencias */}
                <div className="search-container">
                    <input
                        type="text"
                        className="search-bar"
                        placeholder="Buscar productos..."
                        value={busqueda}
                        onChange={(e) => {
                            setBusqueda(e.target.value);
                            setMostrarSugerencias(true);
                        }}
                        onFocus={() => {
                            if (busqueda.trim() !== '') {
                                setMostrarSugerencias(true);
                            }
                        }}
                        onBlur={() => {
                            setTimeout(() => {
                                setMostrarSugerencias(false);
                            }, 150);
                        }}
                    />

                    {mostrarSugerencias && terminoNormalizado !== '' && (
                        <ul className="search-suggestions">
                            {productosFiltrados.length > 0 ? (
                                productosFiltrados
                                    .slice(0, 6)
                                    .map((producto, index) => {
                                        const idProducto =
                                            producto.id_producto ??
                                            producto.idproducto;

                                        return (

                                            <li key={idProducto ?? index}>
                                                <button
                                                    type="button"
                                                    className="search-suggestion-item"
                                                    style={{
                                                        width: '100%',
                                                        textAlign: 'left',
                                                        background: 'none',
                                                        border: 'none',
                                                        cursor: 'pointer'
                                                    }}
                                                    onMouseDown={(e) => {
                                                        e.preventDefault();
                                                        setBusqueda(producto.nombre);
                                                        setMostrarSugerencias(false);
                                                    }}
                                                >
                                                    <span className="suggestion-name">
                                                        {producto.nombre}
                                                    </span>
                                                </button>
                                            </li>

                                        );
                                    })
                            ) : (
                                <li className="search-no-results">
                                    No se encontraron productos para "{busqueda}"
                                </li>
                            )}
                        </ul>
                    )}
                </div>

                <nav className="nav-links">
                    <a href="#">Contacto</a>
                    <a href="#">Términos</a>
                    <a href="#">Ayuda</a>

                    <Link to="/carrito" className="cart-link">
                        🛒 <span className="cart-badge">{cartCount}</span>
                    </Link>

{sesionActiva ? (
    <>
        <Link to="/mis-pedidos" className="btn-ingresar">
            Mis pedidos
        </Link>

        <button
            type="button"
            className="btn-ingresar"
            onClick={cerrarSesion}
            style={{ border: 'none', cursor: 'pointer' }}
        >
            Cerrar sesión
        </button>
    </>
) : (
    <Link to="/login" className="btn-ingresar">
        Ingresar
    </Link>
)}
                </nav>
            </header>

            <main className="main-container">
                <aside className="sidebar">
                    <h3>Filtros</h3>

                    <button
                        className="btn-limpiar"
                        onClick={limpiarFiltros}
                    >
                        ↻ Limpiar filtros
                    </button>

                    {/* 1. CATEGORÍA */}
                    <details className="filter-section">
                        <summary>Categoría</summary>

                        <div className="filter-list">
                            {['Todos', ...categoriasDisponibles].map((opcion) => (
                                <label
                                    className="custom-radio"
                                    key={opcion}
                                >
                                    <input
                                        type="radio"
                                        name="categoria"
                                        value={opcion}
                                        checked={categoria === opcion}
                                        onChange={(e) => {
                                            setCategoria(e.target.value);
                                            setSubcategoria('Todos');
                                            setMarca('Todos');
                                            setTalla('Todos');
                                        }}
                                    />
                                    <span>
                                        {opcion === 'Todos' ? 'Todas' : opcion}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </details>

                    {/* 2. SUBCATEGORÍA */}
                    <details className="filter-section">
                        <summary>Subcategoría</summary>

                        <div className="filter-list">
                            {[
                                'Todos',
                                ...subcategoriasDisponibles
                            ].map((opcion) => (
                                <label
                                    className="custom-radio"
                                    key={opcion}
                                >
                                    <input
                                        type="radio"
                                        name="subcategoria"
                                        value={opcion}
                                        checked={subcategoria === opcion}
                                        onChange={(e) => {
                                            setSubcategoria(e.target.value);
                                            setTalla('Todos');
                                        }}
                                    />

                                    <span>
                                        {opcion === 'Todos' ? 'Todas' : opcion}
                                    </span>
                                </label>
                            ))}

                            {subcategoriasDisponibles.length === 0 && (
                                <p>No hay subcategorías disponibles.</p>
                            )}
                        </div>
                    </details>

                    {/* 3. GÉNERO */}
                    <details className="filter-section">
                        <summary>Género</summary>

                        <div className="chip-group">
                            {['Todos', ...generosDisponibles].map((opcion) => (
                                <label
                                    className="chip-label"
                                    key={opcion}
                                >
                                    <input
                                        type="radio"
                                        name="genero"
                                        value={opcion}
                                        checked={genero === opcion}
                                        onChange={(e) => setGenero(e.target.value)}
                                    />

                                    <span>
                                        {opcion === 'Todos' ? 'Todos' : opcion}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </details>

                    {/* 4. MARCA */}
                    <details className="filter-section">
                        <summary>Marca</summary>

                        <div className="filter-list">
                            {['Todos', ...marcasDisponibles].map((opcion) => (
                                <label
                                    className="custom-radio"
                                    key={opcion}
                                >
                                    <input
                                        type="radio"
                                        name="marca"
                                        value={opcion}
                                        checked={marca === opcion}
                                        onChange={(e) => setMarca(e.target.value)}
                                    />

                                    <span>
                                        {opcion === 'Todos' ? 'Todas' : opcion}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </details>

                    {/* 5. TALLA */}
                    <details className="filter-section">
                        <summary>Talla</summary>

                        <div className="chip-group">
                            {tallasDisponibles.map((opcion) => (
                                <label
                                    className="chip-label"
                                    key={opcion}
                                >
                                    <input
                                        type="radio"
                                        name="talla"
                                        value={opcion}
                                        checked={talla === opcion}
                                        onChange={(e) => setTalla(e.target.value)}
                                    />

                                    <span>
                                        {opcion === 'Todos' ? 'Todas' : opcion}
                                    </span>
                                </label>
                            ))}
                        </div>
                    </details>
                </aside>

                <section className="catalog">
                    <div className="catalog-header">
                        <div>
                            <h2>Catálogo de Productos</h2>
                            <p>
                                Encuentra lo que necesitas, al mejor precio.
                            </p>
                        </div>

                        <div className="sort-by">
                            <label>Ordenar por: </label>

                            <select
                                value={orden}
                                onChange={(e) => setOrden(e.target.value)}
                            >
                                <option value="mas_vendidos">
                                    Más vendidos
                                </option>

                                <option value="precio_asc">
                                    Precio: menor a mayor
                                </option>

                                <option value="precio_desc">
                                    Precio: mayor a menor
                                </option>

                                <option value="mas_recientes">
                                    Más recientes
                                </option>
                            </select>
                        </div>
                    </div>

                    <div className="product-grid">
                        {cargando ? (
                            <p className="no-products-msg">
                                Cargando productos...
                            </p>
                        ) : productosFiltrados.length === 0 ? (
                            <p className="no-products-msg">
                                {terminoNormalizado !== ''
                                    ? `No se encontraron productos para "${busqueda}".`
                                    : 'No hay productos disponibles con los filtros seleccionados.'}
                            </p>
                        ) : (
                            productosFiltrados.map((producto, index) => {
                                const idProducto =
                                    producto.id_producto ??
                                    producto.idproducto;

                                // Precios y descuento devueltos por la consulta SQL.
                                const precioOriginal = Number(producto.precio ?? 0);
                                const precioFinal = Number(
                                    producto.precio_final ?? producto.precio ?? 0
                                );
                                const montoDescuento = Number(
                                    producto.monto_descuento ?? 0
                                );
                                const tieneDescuento =
                                    montoDescuento > 0 && precioFinal < precioOriginal;

                                return (
                                    <div
                                        className="product-card"
                                        key={idProducto ?? index}
                                    >
                                        <div
                                            className="product-image-placeholder"
                                            style={{ position: 'relative' }}
                                        >
                                            {producto.imagen_url ? (
                                                <img
                                                    src={obtenerImagen(producto.imagen_url)}
                                                    alt={producto.nombre}
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover'
                                                    }}
                                                />
                                            ) : (
                                                'Imagen'
                                            )}

                                            {tieneDescuento && (
                                                <span
                                                    style={{
                                                        position: 'absolute',
                                                        top: '10px',
                                                        left: '10px',
                                                        padding: '5px 10px',
                                                        borderRadius: '20px',
                                                        backgroundColor: '#dc2626',
                                                        color: '#ffffff',
                                                        fontSize: '11px',
                                                        fontWeight: '700'
                                                    }}
                                                >
                                                    OFERTA
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="product-title">
                                            {producto.nombre}
                                        </h3>

                                        <p className="product-price">
                                            {tieneDescuento ? (
                                                <>
                                                    <span
                                                        style={{
                                                            display: 'block',
                                                            color: '#6b7280',
                                                            fontSize: '0.9em',
                                                            textDecoration: 'line-through'
                                                        }}
                                                    >
                                                        S/ {precioOriginal.toFixed(2)}
                                                    </span>

                                                    <strong
                                                        style={{
                                                            display: 'block',
                                                            color: '#dc2626'
                                                        }}
                                                    >
                                                        S/ {precioFinal.toFixed(2)}
                                                    </strong>

                                                    <small
                                                        style={{
                                                            display: 'block',
                                                            color: '#15803d'
                                                        }}
                                                    >
                                                        Ahorras S/ {montoDescuento.toFixed(2)}
                                                    </small>
                                                </>
                                            ) : (
                                                `S/ ${precioFinal.toFixed(2)}`
                                            )}
                                        </p>

                                        <div className="product-actions">
                                            <Link
                                                to={`/details?id_producto=${idProducto}`}
                                                className="btn-detalles"
                                            >
                                                Ver detalles
                                            </Link>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </section>
            </main>
        </>
    );
}

export default PrincipalPage;