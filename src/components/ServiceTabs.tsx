import type { ServiceType } from '../types';
import { SERVICES } from '../types';

export function ServiceTabs({ value, onChange }: { value: ServiceType; onChange: (s: ServiceType) => void }) {
  return (
    <div className="service-tabs" role="tablist" aria-label="服務類別">
      {(Object.keys(SERVICES) as ServiceType[]).map((key) => {
        const s = SERVICES[key];
        return (
          <button
            key={key}
            role="tab"
            aria-selected={value === key}
            disabled={!s.available}
            className={`service-tab${value === key ? ' service-tab--on' : ''}`}
            onClick={() => onChange(key)}
          >
            {s.tabLabel}
            {!s.available ? <span className="soon">即將推出</span> : null}
          </button>
        );
      })}
    </div>
  );
}
