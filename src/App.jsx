
import { Routes, Route, Navigate } from 'react-router';

import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import PrincipalPage from './pages/PrincipalPage.jsx';
import DetailsPage from './pages/DetailsPage.jsx';
import CarritoPage from './pages/CarritoPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import PagoPage from './pages/PagoPage.jsx';
import AdminPage from './pages/AdminPage.jsx';
import MisPedidosPage from './pages/MisPedidosPage.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<PrincipalPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/details" element={<DetailsPage />} />
      <Route path="/carrito" element={<CarritoPage />} />
      <Route path="/orders" element={<OrdersPage />} />
      <Route path="/pago" element={<PagoPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="/mis-pedidos" element={<MisPedidosPage />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
