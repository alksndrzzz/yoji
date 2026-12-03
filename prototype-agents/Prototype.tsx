// PROTOTYPE (throwaway): three variants of the «Агенты» tab, chosen by ?v=a|b|c. Mock data only, no network.
import VariantA from './VariantA';
import VariantB from './VariantB';
import VariantC from './VariantC';
import VariantD from './VariantD';

const V = { a: ['A · Колонки', VariantA], b: ['B · Почта', VariantB], c: ['C · Штаб', VariantC], d: ['D · Список и чат', VariantD] } as const;
export default function Prototype() {
  const q = new URLSearchParams(location.search).get('v');
  const k = (q === 'b' || q === 'c' || q === 'd' ? q : 'a') as keyof typeof V;
  const Cmp = V[k][1];
  const th = new URLSearchParams(location.search).get('theme');
  return (
    <>
      <Cmp />
      <div style={{ position: 'fixed', bottom: 12, left: '50%', transform: 'translateX(-50%)', zIndex: 99, display: 'flex', gap: 6, alignItems: 'center', background: '#111', color: '#fff', padding: '6px 10px', borderRadius: 99, font: '12px system-ui', boxShadow: '0 4px 20px #0006' }}>
        <b style={{ color: '#ffb83d' }}>PROTOTYPE</b>
        {(Object.keys(V) as (keyof typeof V)[]).map((x) => (
          <a key={x} href={`?v=${x}${th === 'dark' ? '&theme=dark' : ''}`} style={{ color: x === k ? '#000' : '#fff', background: x === k ? '#fff' : 'transparent', padding: '3px 9px', borderRadius: 99, textDecoration: 'none' }}>{V[x][0]}</a>
        ))}
        <a href={`?v=${k}${th === 'dark' ? '' : '&theme=dark'}`} style={{ color: '#fff', border: '1px solid #666', padding: '3px 9px', borderRadius: 99, textDecoration: 'none' }}>{th === 'dark' ? '☀ Светлая' : '☾ Тёмная'}</a>
      </div>
    </>
  );
}
