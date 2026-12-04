import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';
import { EmergencyCard } from '../components/EmergencyCard';
import { PhotoShare } from '../components/PhotoShare';
import { evaluate } from '../lib/selfCheck';
import type { Answers } from '../lib/selfCheck';
import { evaluateTire } from '../lib/tireCheck';
import type { TireAnswers } from '../lib/tireCheck';

interface Question {
  key: string;
  title: string;
  hint?: string;
  options: { value: string; label: string }[];
}

interface CheckSet {
  title: string;
  questions: Question[];
  evaluate: (a: Record<string, string>) => { verdict: 'repair' | 'assess' | 'replace'; title: string; price: string | null; reasons: string[] };
  cta: { repair: string; replace: string };
  disclaimer: string;
}

// 道路救援沒有自我檢查
const CHECKS: Record<'glass' | 'tire', CheckSet> = {
  glass: {
    title: '能不能修？自我檢查',
    questions: [
      { key: 'size', title: '破損點有多大？', hint: '拿一枚硬幣放在旁邊比比看', options: [
        { value: 'small', label: '10 元硬幣以內' }, { value: 'medium', label: '50 元硬幣以內' }, { value: 'large', label: '比 50 元硬幣大' }] },
      { key: 'crack', title: '有沒有延伸出長長的裂痕？', options: [
        { value: 'none', label: '沒有，只有一個點' }, { value: 'short', label: '有，15 公分以內' }, { value: 'long', label: '有，超過 15 公分' }] },
      { key: 'position', title: '破損在哪個位置？', options: [
        { value: 'center', label: '玻璃中間或副駕前方' }, { value: 'driver', label: '駕駛正前方視線區' }, { value: 'edge', label: '離玻璃邊緣 5 公分內' }] },
      { key: 'inner', title: '從車內摸玻璃，摸得到破損嗎？', hint: '前檔是兩層玻璃夾一層膠膜，通常只有外層破', options: [
        { value: 'no', label: '摸不到，內側平滑' }, { value: 'yes', label: '摸得到' }, { value: 'unsure', label: '不確定' }] },
    ],
    evaluate: (a) => evaluate(a as unknown as Answers),
    cta: { repair: '找附近修補店家', replace: '仍找附近店家詢問' },
    disclaimer: '本判斷僅供參考，最終以店家現場檢查為準。修補後可能留有輕微痕跡，並非 100% 無痕。',
  },
  tire: {
    title: '能不能補？補胎自我檢查',
    questions: [
      { key: 'position', title: '破洞在輪胎哪個位置？', hint: '胎面＝有花紋、貼地的那一圈；胎壁＝側面有字的地方', options: [
        { value: 'tread', label: '胎面中央（有花紋的地方）' }, { value: 'shoulder', label: '胎肩（胎面和側面的轉角）' }, { value: 'sidewall', label: '胎壁（側面）' }] },
      { key: 'size', title: '被什麼扎到？洞有多大？', options: [
        { value: 'small', label: '釘子、螺絲這類小洞' }, { value: 'large', label: '割裂，或洞比鉛筆還粗' }] },
      { key: 'bulge', title: '輪胎側面有沒有鼓起一個包？', options: [
        { value: 'no', label: '沒有' }, { value: 'yes', label: '有' }, { value: 'unsure', label: '不確定' }] },
      { key: 'droveFlat', title: '發現沒氣之後，有沒有繼續開一段路？', options: [
        { value: 'no', label: '沒有，發現就停下來' }, { value: 'yes', label: '有，開了一段（超過 1–2 公里）' }, { value: 'unsure', label: '不確定' }] },
      { key: 'patched', title: '這條輪胎以前補過幾次？', options: [
        { value: 'none_or_once', label: '沒補過或補過 1 次' }, { value: 'twice_plus', label: '2 次以上' }] },
    ],
    evaluate: (a) => evaluateTire(a as unknown as TireAnswers),
    cta: { repair: '找附近補胎店', replace: '找附近輪胎行換胎' },
    disclaimer: '本判斷僅供參考，最終以店家拆胎檢查為準。',
  },
};

export function SelfCheckPage() {
  const [params] = useSearchParams();
  const service: 'glass' | 'tire' = params.get('service') === 'tire' ? 'tire' : 'glass';
  const check = CHECKS[service];
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const done = check.questions.every((q) => answers[q.key] != null);
  const result = done ? check.evaluate(answers) : null;
  const findHref = service === 'tire' ? '/?service=tire&step=road' : '/';

  return (
    <div className="page page--check">
      <AppHeader back title={check.title} />
      <main className="content">
        {check.questions.map((q, i) => (
          <fieldset key={q.key} className="card question">
            <legend>{i + 1}. {q.title}</legend>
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
            {result.price ? <p className="verdict__price">{result.verdict === 'replace' && service === 'tire' ? '' : '行情約 '}<strong>{result.price}</strong></p> : null}
            <ul>
              {result.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <Link to={findHref} className="btn btn--cta">
              {result.verdict === 'replace' ? check.cta.replace : check.cta.repair}
            </Link>
            <p className="muted small">{check.disclaimer}</p>
          </section>
        ) : (
          <p className="muted center">回答完 {check.questions.length} 題就會顯示結果</p>
        )}
        {result ? <PhotoShare service={service} /> : null}
        <EmergencyCard service={service} />
      </main>
    </div>
  );
}
