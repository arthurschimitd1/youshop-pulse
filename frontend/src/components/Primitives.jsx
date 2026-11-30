import {Link} from 'react-router-dom';
export function Brand({dark=false}){return <div className={`brand ${dark?'brand-dark':''}`}><span>pulse<span className="brand-dot">.</span></span><small>Inteligência comercial</small></div>}
export function Risk({level}){return <span className={`risk ${riskClassName(level)}`}><i/>{level}</span>};function riskClassName(s){return({'Baixo':'low','Moderado':'moderate','Alto':'high','Crítico':'critical'}[s]||'')}
export function SectionTitle({eyebrow,title,children}){return <div className="section-title"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1></div>{children}</div>}
export function Empty({title='Sem dados para exibir',detail=''}){return <div className="empty"><strong>{title}</strong>{detail&&<p>{detail}</p>}</div>}
export function Loading(){return <div className="loading"><span/>Carregando dados sintéticos…</div>}
export function ProducerLink({producer,children}){return <Link to={`/produtores/${producer.id}`}>{children||producer.name}</Link>}
