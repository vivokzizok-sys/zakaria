// The curves share endpoints, but cross at different heights like a folded ribbon.
export default function Wave({id}:{id:'reel'|'signal'}){
  return <div className={'wave '+id} aria-hidden="true">
    <svg viewBox="0 0 900 250" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
          <stop stopColor="var(--blue)" stopOpacity="0"/>
          <stop offset=".18" stopColor="var(--blue)"/>
          <stop offset=".35" stopColor="var(--cyber)"/>
          <stop offset=".7" stopColor="var(--accent)"/>
          <stop offset=".82" stopColor="var(--cyan)"/>
          <stop offset="1" stopColor="var(--cyan)" stopOpacity="0"/>
        </linearGradient>
      </defs>
      <g stroke={'url(#'+id+')'}>
        {Array.from({length:26},(_,i)=>
          <path key={i} opacity={.32+i*.02} d={`M-8 ${122+i*4} C185 ${-215+11*i} 210 ${378-13*i} 455 ${120+2*i} S710 ${-70+17*i} 910 ${151-4*i}`}/>)}
        <path className="spark" stroke="var(--ink)" pathLength="100" strokeDasharray="5 95" strokeWidth="2" d="M-8 146 C185 -149 210 300 455 132 S710 32 910 127"/>
      </g>
    </svg>
  </div>
}
