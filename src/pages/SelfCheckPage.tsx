import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { EmergencyCard } from '../components/EmergencyCard';
import type { Answers } from '../lib/selfCheck';
import { evaluate } from '../lib/selfCheck';

type Q<K extends keyof Answers> = { key: K; title: string; hint?: string; options: { value: Answers[K]; label: string }[] };

const QUESTIONS: [Q<'size'>, Q<'crack'>, Q<'position'>, Q<'inner'>] = [
  {
    key: 'size',
    title: '1. 破損點有多大？',
    hint: '拿一枚硬幣放在旁邊比比看',
    options: [
      { value: 'small', label: '10 元硬幣以內' },
      { value: 'medium', label: '50 元硬幣以內' },
      { value: 'large', label: '比 50 元硬幣大' },
    ],
  },
  {
    key: 'crack',
    title: '2. 有沒有延伸出長長的裂痕？',
    options: [
      { value: 'none', label: '沒有，只有一個點' },
      { value: 'short', label: '有，15 公分以內' },
      { value: 'long', label: '有，超過 15 公分' },
    ],
  },
  {
    key: 'position',
    title: '3. 破損在哪個位置？',
    options: [
      { value: 'center', label: '玻璃中間或副駕前方' },
      { value: 'driver', label: '駕駛正前方視線區' },
      { value: 'edge', label: '離玻璃邊緣 5 公分內' },
    ],
  },
  {
    key: 'inner',
    title: '4. 從車內摸玻璃，摸得到破損嗎？',
    hint: '前檔是兩層玻璃夾一層膠膜，通常只有外層破',
    options: [
      { value: 'no', label: '摸不到，內側平滑' },
      { value: 'yes', label: '摸得到' },
      { value: 'unsure', label: '不確定' },
    ],
  },
];

export function SelfCheckPage() {
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const done = QUESTIONS.every((q) => answers[q.key] != null);
  const result = done ? evaluate(answers as Answers) : null;

  return (
    <div className="page page--check">
      <AppHeader back title="能不能修？自我檢查" />
      <main className="content">
        {QUESTIONS.map((q) => (
          <fieldset key={q.key} className="card question">
            <legend>{q.title}</legend>
            {q.hint ? <p className="muted small">{q.hint}</p> : null}
            <div className="options">
              {q.options.map((o) => (
                <label key={o.value} className={`option${answers[q.key] === o.value ? ' option--on' : ''}`}>
                  <input
                    type="radio"
                    name={q.key}
                    value={o.value}
                    checked={answers[q.key] === o.value}
                    onChange={() => setAnswers((a) => ({ ...a, [q.key]: o.value }))}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        {result ? (
          <section className={`card verdict verdict--${result.verdict}`} aria-live="polite">
            <h2>{result.title}</h2>
            {result.price ? <p className="verdict__price">行情約 <strong>{result.price}</strong></p> : null}
            <ul>
              {result.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <Link to="/" className="btn btn--cta">
              {result.verdict === 'replace' ? '仍找附近店家詢問' : '找附近修補店家'}
            </Link>
            <p className="muted small">本判斷僅供參考，最終以店家現場檢查為準。修補後可能留有輕微痕跡，並非 100% 無痕。</p>
          </section>
        ) : (
          <p className="muted center">回答完 4 題就會顯示結果</p>
        )}
        <EmergencyCard />
      </main>
    </div>
  );
}
