import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/** 進入新頁面時捲回頂端；按「返回」時保留瀏覽器原本的捲動位置。 */
export function ScrollToTop() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0);
  }, [pathname, type]);
  return null;
}
