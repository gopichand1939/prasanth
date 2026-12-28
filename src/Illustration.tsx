type Kind = 'journey'|'about'|'daily-life'|'subjects'|'curiosity'|'projects'|'progress'|'tests'|'future'

const scenes: Record<Kind,{planet:string;ring:string;symbol:string;label:string}> = {
  journey:{planet:'#efbd79',ring:'#a98be0',symbol:'✦',label:'MEMORIES'},
  about:{planet:'#b2a2fa',ring:'#efbd79',symbol:'✧',label:'ME, IN PROGRESS'},
  'daily-life':{planet:'#e7a971',ring:'#89cbd0',symbol:'◷',label:'GOOD RHYTHMS'},
  subjects:{planet:'#8b9ef0',ring:'#e8bf79',symbol:'∑',label:'MANY PATHS'},
  curiosity:{planet:'#bf8fe0',ring:'#8bd6d2',symbol:'⚛',label:'WONDER LAB'},
  projects:{planet:'#e4b46f',ring:'#9bc0e8',symbol:'✎',label:'IDEAS TAKE SHAPE'},
  progress:{planet:'#8fd0bd',ring:'#dca9da',symbol:'↗',label:'GROWING STEADILY'},
  tests:{planet:'#85b2e6',ring:'#e7be7a',symbol:'✓',label:'PRACTICE & GROW'},
  future:{planet:'#f0c983',ring:'#9f9fe7',symbol:'✦',label:'OPEN HORIZON'},
}

/** Original SVG artwork: gradients and layered ellipses create a soft 3D planet and orbit. */
export default function Illustration({kind}:{kind:Kind}){
  const scene=scenes[kind]
  return <div className={`scene-art scene-${kind}`} role="img" aria-label={`${scene.label.toLowerCase()} — an illustrated world of learning and possibility`}>
    <svg viewBox="0 0 260 190" aria-hidden="true">
      <defs>
        <radialGradient id="sphere" cx="31%" cy="27%" r="76%"><stop offset="0" stopColor="#fff1cf"/><stop offset=".22" stopColor={scene.planet}/><stop offset=".7" stopColor="#6c6098"/><stop offset="1" stopColor="#252b58"/></radialGradient>
        <linearGradient id="band" x1="0" x2="1" y1="0" y2="1"><stop stopColor={scene.ring}/><stop offset=".5" stopColor="#fff0c7"/><stop offset="1" stopColor={scene.planet}/></linearGradient>
        <radialGradient id="glow"><stop stopColor={scene.planet} stopOpacity=".38"/><stop offset="1" stopColor={scene.planet} stopOpacity="0"/></radialGradient>
        <filter id="soft"><feGaussianBlur stdDeviation="8"/></filter>
      </defs>
      <ellipse cx="132" cy="103" rx="106" ry="70" fill="url(#glow)" filter="url(#soft)"/>
      <ellipse cx="130" cy="104" rx="90" ry="34" fill="none" stroke={scene.ring} strokeOpacity=".24" strokeWidth="1" transform="rotate(-19 130 104)"/>
      <ellipse cx="130" cy="104" rx="74" ry="27" fill="none" stroke="url(#band)" strokeOpacity=".78" strokeWidth="4" transform="rotate(-19 130 104)"/>
      <circle cx="130" cy="91" r="48" fill="url(#sphere)"/>
      <path d="M87 82c19 8 54 10 84-1M91 101c23 8 50 7 77-2" fill="none" stroke="#f4dfbd" strokeOpacity=".22" strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="130" cy="104" rx="74" ry="27" fill="none" stroke="url(#band)" strokeWidth="4" transform="rotate(-19 130 104)" strokeDasharray="108 130" strokeDashoffset="-91"/>
      <circle cx="207" cy="56" r="13" fill={scene.ring} fillOpacity=".17"/><circle cx="207" cy="56" r="5" fill={scene.ring}/>
      <circle cx="49" cy="57" r="2" fill="#fff0ca"/><circle cx="210" cy="133" r="2" fill="#fff0ca"/><path d="M58 130l3 6 6 2-6 2-3 6-2-6-6-2 6-2z" fill="#f2d49d"/>
      <text x="130" y="171" textAnchor="middle" fill="currentColor" fontSize="8" fontFamily="monospace" letterSpacing="2">{scene.label}</text>
      <text x="130" y="98" textAnchor="middle" fill="#fff2d7" fontSize="23" fontFamily="Georgia">{scene.symbol}</text>
    </svg>
  </div>
}
