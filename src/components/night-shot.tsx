/* Original timed animatics for editorial review. The game carries all clues in captions too. */
export function Badge({blank=false}:{blank?:boolean}) {
  return <g>
    <rect x="-27" y="-37" width="54" height="76" rx="3" fill="#070f12" transform="translate(3 5)" opacity=".7"/>
    <rect x="-27" y="-37" width="54" height="76" rx="3" fill="url(#bone)"/>
    <path d="M-27 -26H27M-21 21H21M-21 26H9" stroke="#41494b" strokeWidth="2"/>
    <rect x="-16" y="-21" width="32" height="37" fill={blank?"#b6b6a5":"#4a5e61"}/>
    {blank ? <path d="M-9 9L8 -13M2 11L9 0" stroke="#e7e1d2" opacity=".7"/> : <>
      <path d="M-15 16L-12 9L-4 5V-4H4V5L13 10L15 16" fill="#192526"/>
      <ellipse cy="-6" rx="8" ry="11" fill="#afb3a4"/>
      <path d="M-8 -1Q-14 -20 0 -18Q12 -18 8 -1L5 -10L-3 -8L-7 -11Z" fill="#16292b"/></>}
    <circle cx="17" cy="28" r="7" fill="none" stroke="#a4362c"/>
    <path d="M14 26H20M14 29H20" stroke="#a4362c"/>
  </g>;
}
function Eyes() {
  return <g className="qh-stare">{[-32,32].map(x=><g key={x} transform={"translate("+x+" 0)"}>
    <path d="M-21 0Q-6 -17 20 -2Q3 12 -21 0" fill="#cdd2b9"/>
    <circle cy="-1" r="8" fill="#081416"/><circle cx="2" cy="-3" r="1.6" fill="#cc6552"/>
  </g>)}</g>;
}
export function StudentCard({id,blank=false,changed=false}:{id:string;blank?:boolean;changed?:boolean}){
  return <g>
    <Badge blank={blank}/>
    {!blank && <>
      <path d="M-5 -7h2m6 0h2" stroke="#2a2522" strokeWidth=".95" strokeLinecap="round"/>
      {id==="0017"?<path d="M-5 -3Q0 3 5 -3Q0 -2 -5 -3" fill="#eee8cf" stroke="#6f3029" strokeWidth=".7"/>:
      <path d="M-4 -2Q0 -2 4 -2" className={changed?"qh-new-smile":""} stroke="#712920" strokeWidth="1" fill="none"/>}
    </>}
    <rect x="-22" y="18" width="32" height="16" fill="#dad2b8"/>
    <text x="-6" y="30" textAnchor="middle" fontSize="10" letterSpacing="1" fill="#29231e" fontFamily="monospace">{id}</text>
  </g>
}
function SetPiece({round,compared}:{round:number;compared:boolean}) {
  switch(round){
    case 0: return <>
      <path d="M45 0V132H355V0" stroke="#9ba29b" strokeWidth="5" fill="#132927"/>
      <path d="M51 0V126H349V0" stroke="#4a645b" fill="url(#pool)"/>
      <text x="77" y="94" fontSize="25" letterSpacing="6" fill="#c2c3aa">今日值日</text>
      <text x="233" y="106" fontSize="60" className="qh-write" fill="#f8e9d0" transform="rotate(-8 233 106)">你</text>
      <path d="M282 99L314 83" stroke="#f9eedb" strokeWidth="6" className="qh-write"/>
      <path d="M-10 185L48 145H352L412 185V270H-10" fill="#273836"/>
      <path d="M0 195H400M0 212H400" stroke="#55615a"/>
      {[0,1,2,3,4,5].map(i=><g key={i} transform={"translate("+(70+i*51)+" 180) skewX("+((i-2)*-3)+") scale(.75 .63)"}>
        <g className={i===5?"qh-slide":""}><Badge blank={i===5}/></g>
      </g>)}
    </>;
    case 1: return <>
      <rect x="184" y="0" width="155" height="240" fill="#101e20" stroke="#859495" strokeWidth="3"/>
      <rect x="196" y="5" width="128" height="208" fill="url(#glass)"/>
      <g className="qh-turn"><path d="M228 86Q260 72 292 86V130H228ZM223 145H297V156H223Z" fill="#1d3231"/>
      <path d="M259 120V188M233 183L260 171L287 183" stroke="#1a3132" strokeWidth="7"/></g>
      <path d="M171 25L354 183M165 168L349 11" stroke="#ccc7a7" strokeWidth="18" opacity=".85"/>
      <path d="M171 25L354 183M165 168L349 11" stroke="#782a26" strokeDasharray="3 9" strokeWidth="9"/>
      <circle cx="95" cy="116" r="54" fill="#0b181a" stroke="#577576" strokeWidth="8"/>
      {[45,34,23,12].map(r=><circle className="qh-pulse" key={r} cx="95" cy="116" r={r} fill="none" stroke="#708486" strokeWidth="3"/>)}
      <circle cx="95" cy="116" r="7" fill="#c85340"/>
    </>;
    case 2: return <>
      <path d="M0 0H400L315 44V166L400 260H0L85 166V44Z" fill="url(#glass)" opacity=".5"/>
      <rect x="92" y="36" width="216" height="133" rx="2" stroke="#889991" strokeWidth="5" fill="#081114"/>
      <g transform="translate(200 96)"><Eyes/></g>
      <path d="M213 39L146 166H116L183 39M244 38L176 166H166L234 38" fill="#aacab9" opacity=".12"/>
      <g transform="translate(201 180) rotate(-6)"><rect x="-83" y="-21" width="166" height="49" fill="url(#bone)"/>
        <text textAnchor="middle" y="10" fontSize="22" letterSpacing="3" fill="#682d29">对视即入藏</text>
      </g>
    </>;
    case 3: return <>
      {[0,1,2,3,4].map(i=><path key={i} d={"M0 "+(54+i*18)+"H273v11H0"} fill="#101c1e" stroke="#4b6261"/>)}
      <path d="M-20 25L178 121V175M49 55V152M113 85V169" fill="none" stroke="#101b1e" strokeWidth="8"/>
      <path d="M0 141H410V260H0" fill="url(#glass)"/>
      <path d="M0 172H400M0 204H400M100 141L62 260M200 141V260M300 141L345 260" stroke="#546563"/>
      <path d="M0 152L188 167L98 256H0M176 165L186 164L240 260H226" fill="#1b3032"/>
      <g className="qh-breathe" fill="#0e1e24"><ellipse cx="270" cy="44" rx="16" ry="22"/>
        <path d="M260 56L241 67L226 95L198 92L184 98L233 106L246 93L249 165L266 165L271 115L281 165H300L295 66L278 57"/>
        <path d="M247 67L270 82L290 66M270 81V112" fill="none" stroke="#95aea7" strokeWidth="3"/></g>
    </>;
    case 4: return <>
      <rect x="58" y="21" width="284" height="113" stroke="#5e6f6f" strokeWidth="7" fill="url(#glass)"/>
      <path d="M117 134Q143 88 191 88H210Q252 90 283 134" fill="#a9b9ae"/>
      <ellipse cx="201" cy="70" rx="30" ry="36" fill="#101a1d" className="qh-turn"/>
      <path d="M169 63L161 28Q202 15 240 28L233 63Z" fill="url(#bone)"/>
      <path d="M0 125H400V245H0" fill="#38484a"/>
      <g className="qh-tray">
        <path d="M105 137H293L351 218H43Z" fill="#8a302a" stroke="#d3664a" strokeWidth="4"/>
        <path d="M124 150Q128 200 200 200Q269 200 276 150Z" fill="url(#bone)"/>
        <ellipse cx="200" cy="150" rx="77" ry="25" fill="#182222" stroke="#c3c8b8" strokeWidth="4"/>
        <g transform="translate(200 150) scale(.77 .66)"><Eyes/></g>
        <circle cx="128" cy="184" r="8" fill="#ac8c54" stroke="#42341d" strokeWidth="2"/>
        <path d="M125 184h6" stroke="#514027" strokeWidth="3" strokeDasharray="2 2"/>
        <g transform="translate(296 174) rotate(-28)" fill="#b7b8aa"><ellipse cy="-15" rx="7" ry="11"/><rect x="-2" y="-9" width="4" height="33" rx="2"/></g>
      </g>
    </>;
    case 5: return <>
      {[0,1].map(i=><g key={i} transform={"translate("+(i?273:124)+" "+(i?103:141)+") rotate("+(i?4:-7)+")"}>
        <path d="M-60 -63H60V63H-60Z" fill="url(#bone)"/>
        <path d="M-60 -63H60V-40H-60Z" fill={i?"#82342c":"#344b50"}/>
        <text fill="#193033" textAnchor="middle" y="-12" fontSize="14" letterSpacing="5">{i?"招领室":"补领凭证"}</text>
        <text fill="#161e20" textAnchor="middle" y="35" fontSize="40">{i?"周四":"周三"}</text>
        {i===1 && <path className="qh-page" d="M-60 -40H60V63H-60Z" fill="#bab7a7"/>}
      </g>)}
    </>;
    case 6: return <>
      <rect x="91" y="0" width="219" height="185" fill="#172827" stroke="#567071" strokeWidth="6"/>
      <g className="qh-knock"><rect x="151" y="69" width="98" height="50" fill="#c3c2ad"/>
        <text x="200" y="107" textAnchor="middle" fontSize="37" fill="#16282a">404</text></g>
      <circle cx="120" cy="138" r="12" fill="url(#glass)" stroke="#0c2021" strokeWidth="3"/>
      <path d="M95 178H307L384 260H16Z" fill="url(#bone)"/>
      <path d="M149 177H185L165 248H90ZM216 177H249L308 249H239" fill="#0a1719" className="qh-slide"/>
    </>;
    case 7: return <>
      <path d="M51 181V35H344V193M55 75H340M56 159H336M264 78V160M311 78V160M265 100H311M265 130H311" fill="none" stroke="#0d181b" strokeWidth="9"/>
      <path d="M61 81H256V154H61Z" fill="url(#glass)"/>
      <path d="M62 147Q157 134 254 147V157H62Z" fill="#b4c5b7"/>
      <path d="M57 37H236Q223 108 245 153Q163 138 130 151Q85 143 58 152Z" className="qh-curtain" fill="url(#bone)"/>
      <path d="M78 40L73 139M99 40L96 117M127 40L133 145M164 40L159 132M198 40L201 128" stroke="#294547" opacity=".2" strokeWidth="6"/>
      <rect x="133" y="156" width="58" height="31" fill="#b5b8a6" transform="rotate(4 161 170)" className="qh-knock"/>
    </>;
    case 8: return <>
      <rect x="110" y="9" width="180" height="215" rx="52" fill="url(#glass)" stroke="#667d7a" strokeWidth="8"/>
      <path d="M120 37L280 138V182L111 73M113 89L272 196V210L113 103" fill="#d1ded1" opacity=".15"/>
      <path d="M139 218Q148 145 192 151H211Q258 156 263 218" fill="#081a1c"/>
      <ellipse cx="200" cy="122" rx="29" ry="42" fill="#102326" className="qh-breathe"/>
      <rect x="154" y="34" width="92" height="31" fill="#284b42"/><text x="200" y="56" textAnchor="middle" fontSize="20" fill="#c1ecd0" letterSpacing="5">出口</text>
      {[0,1,2,3].map(i=><path key={i} d={"M293 "+(83+i*22)+"l19 -6"} className="qh-write" style={{animationDelay:(i*1.1)+"s"}} stroke="#ee8469" strokeWidth="5"/>)}
    </>;
    default: return <>
      {Array.from({length:15},(_,i)=><path key={i} d={"M"+(i*30)+" 0v264"} stroke="#0c191b" strokeWidth="13"/>)}
      <path d="M0 59H400V250H0" fill="#302f28"/>
      {[71,95,155,174,183,235].map(y=><path key={y} d={"M0 "+y+"h400"} stroke="#92826b" opacity=".16"/>)}
      <g transform="translate(145 114) rotate(-8) scale(1.76)"><StudentCard id="0006" changed={compared}/></g>
      <g transform="translate(253 115) rotate(7) scale(1.76)"><StudentCard id="0017"/></g>
    </>;
  }
}
export function NightShot({round,compared=false}:{round:number;compared?:boolean}) {
  return <svg className={round===9?"qh-shot gate":"qh-shot"} aria-hidden="true" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
    <defs>
      <radialGradient id="pool" cx=".52" cy=".44" r=".69"><stop stopColor="#537573"/><stop offset="1" stopColor="#081114"/></radialGradient>
      <linearGradient id="bone" x2=".6" y2="1"><stop stopColor="#efebd8"/><stop offset="1" stopColor="#95a095"/></linearGradient>
      <linearGradient id="glass" x2=".2" y2="1"><stop stopColor="#426969"/><stop offset=".57" stopColor="#a3bbb0"/><stop offset="1" stopColor="#304d50"/></linearGradient>
      <radialGradient id="shade" r=".66"><stop offset=".3" stopOpacity="0"/><stop offset="1" stopColor="#01090b" stopOpacity=".96"/></radialGradient>
      <filter id="grain"><feTurbulence numOctaves="2" type="fractalNoise" baseFrequency=".65" stitchTiles="stitch"/></filter>
    </defs>
    <rect width="400" height="250" fill="url(#pool)"/>
    <g className="qh-camera"><SetPiece round={round} compared={compared}/></g>
    <rect width="400" height="250" filter="url(#grain)" opacity=".19"/>
    <rect width="400" height="250" fill="url(#shade)"/>
  </svg>;
}
