import { CATS, type Cat, type Share } from "@/lib/share";
// The same list of switches on the invite page and the You page.
export function ShareList({ share, flip }: { share: Share; flip?: (c: Cat) => void }) {
  return (<div style={{ marginTop: 6 }}>{CATS.map(([k, name, what]) => <label className="sw" key={k}><span>{name}<small>{what}</small></span>
    {flip ? <input type="checkbox" checked={share[k]} onChange={() => flip(k)} /> : <input type="checkbox" name={k} defaultChecked={share[k]} />}</label>)}</div>);
}
