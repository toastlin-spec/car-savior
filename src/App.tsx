import { APIProvider } from '@vis.gl/react-google-maps';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GOOGLE_MAPS_API_KEY, hasMapsKey } from './lib/config';
import { HighwayPage } from './pages/HighwayPage';
import { HomePage } from './pages/HomePage';
import { ResultsPage } from './pages/ResultsPage';
import { ScrollToTop } from './components/ScrollToTop';
import { SelfCheckPage } from './pages/SelfCheckPage';
import { ShopPage } from './pages/ShopPage';

function AppRoutes() {
  return (
    <HashRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/shop/:id" element={<ShopPage />} />
        <Route path="/check" element={<SelfCheckPage />} />
        <Route path="/tire/highway" element={<HighwayPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default function App() {
  // 沒有金鑰時不載入 Google Maps，App 以「清單＋導航連結」模式運作。
  if (!hasMapsKey) return <AppRoutes />;
  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} language="zh-TW" region="TW">
      <AppRoutes />
    </APIProvider>
  );
}
