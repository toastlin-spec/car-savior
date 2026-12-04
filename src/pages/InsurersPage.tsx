import { Link } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { InsurerList } from '../components/InsurerList';

/** 產險公司道路救援專線（不需要定位） */
export function InsurersPage() {
  return (
    <div className="page page--insurers">
      <AppHeader back title="保險公司道路救援" />
      <main className="content">
        <p className="muted small">多數車險附贈免費道路救援（拖吊約 20–100 公里、接電、送油、換備胎，依保單）。找到你的保險公司，直接撥打救援專線。</p>
        <InsurerList />
        <Link to="/rescue/highway" className="card link-card">
          <span aria-hidden="true">🛣️</span>
          <div>
            <strong>在國道上？</strong>
            <span className="muted">先看安全步驟、1968／110 與國道特約拖吊</span>
          </div>
          <span className="chev" aria-hidden="true">›</span>
        </Link>
      </main>
    </div>
  );
}
