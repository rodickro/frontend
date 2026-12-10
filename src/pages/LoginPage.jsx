
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router';
import axios from 'axios';
import '../Auth.css';

const API = 'http://localhost:3001/ecommer';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  // Recuperar la página desde la que se solicitó iniciar sesión
  const rutaAnterior = location.state?.from;

  const destino = ['/orders', '/carrito'].includes(rutaAnterior)
    ? rutaAnterior
    : '/';

  const [correo, setCorreo] = useState('');
  const [contraseña, setContraseña] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const iniciarSesion = async (e) => {
    e.preventDefault();

    setError('');
    setCargando(true);

    const datosLogin = {
      correo: correo.trim(),
      contraseña
    };

    try {
      const respuesta = await axios.post(
        `${API}/login`,
        datosLogin
      );

      const token = respuesta.data?.token;
      const usuario = respuesta.data?.usuario;

      if (!token || typeof token !== 'string') {
        setError('El servidor no devolvió un token de sesión.');
        return;
      }

      // Guardar el token en ambos almacenamientos
      // para mantener compatibilidad con las páginas existentes.
      sessionStorage.setItem('token', token);
      localStorage.setItem('token', token);

      // Guardar los datos del usuario para el panel administrador.
      if (usuario) {
        localStorage.setItem('usuario', JSON.stringify(usuario));
      } else {
        localStorage.removeItem('usuario');
      }

      console.log('Inicio de sesión:', respuesta.data.mensaje);

      // Redirigir según el rol del usuario.
      if (Number(usuario?.id_rol) === 2) {
        navigate('/admin', { replace: true });
      } else {
        navigate(destino, { replace: true });
      }

    } catch (err) {
      console.error(
        'Error al iniciar sesión:',
        err.response?.data ?? err
      );

      if (err.response) {
        setError(
          err.response.data?.mensaje ||
          err.response.data?.error ||
          'No se pudo iniciar sesión.'
        );
      } else {
        setError('No se pudo conectar con el servidor.');
      }

    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <h1>Tienda Online</h1>
        <h2>Bienvenido de nuevo</h2>

        <form className="auth-form" onSubmit={iniciarSesion}>

          <div className="auth-field">
            <label htmlFor="correo">Correo electrónico</label>
            <input
              className="auth-input"
              id="correo"
              type="email"
              placeholder="ejemplo@correo.com"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="contraseña">Contraseña</label>
            <input
              className="auth-input"
              id="contraseña"
              type="password"
              placeholder="Ingresa tu contraseña"
              value={contraseña}
              onChange={(e) => setContraseña(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          <button
            className="auth-button"
            type="submit"
            disabled={cargando}
          >
            {cargando ? 'Ingresando...' : 'Iniciar sesión'}
          </button>

        </form>

        {error && (
          <p className="auth-error">{error}</p>
        )}

        <div className="auth-footer">
          <p>¿Todavía no tienes una cuenta?</p>
          <Link to="/register">Crear cuenta</Link>
        </div>

      </div>
    </div>
  );
}

export default LoginPage;
