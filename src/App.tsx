import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StockProvider } from './context/StockContext';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Produits from './pages/Produits';
import BonsReception from './pages/BonsReception';
import BonsSortie from './pages/BonsSortie';
import Devis from './pages/Devis';
import Historique from './pages/Historique';
import Alertes from './pages/Alertes';

export default function App() {
  return (
    <StockProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="produits" element={<Produits />} />
            <Route path="bons-reception" element={<BonsReception />} />
            <Route path="bons-sortie" element={<BonsSortie />} />
            <Route path="devis" element={<Devis />} />
            <Route path="historique" element={<Historique />} />
            <Route path="alertes" element={<Alertes />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StockProvider>
  );
}
