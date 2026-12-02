import { Link, useNavigate } from 'react-router-dom';
import { BackIcon } from './Icons';

export function AppHeader({ title, back }: { title?: string; back?: boolean }) {
  const navigate = useNavigate();
  return (
    <header className="app-header">
      {back ? (
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label="返回">
          <BackIcon />
        </button>
      ) : null}
      {title ? (
        <h1 className="app-header__title">{title}</h1>
      ) : (
        <Link to="/" className="brand" aria-label="車主救星首頁">
          <img src="./icon.svg" alt="" width={30} height={30} />
          <span>車主救星</span>
        </Link>
      )}
    </header>
  );
}
