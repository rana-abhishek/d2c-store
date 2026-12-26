// Pack artwork: jars, tins and pouches as SVG strings.
let uid = 0;
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const P = [
  { id:'mango', n:['Raw Mango','Pickle'], h:'आम का अचार', w:'300 g', p:320, k:'jar', c:'#C98A1B', bits:'mango', a:'#2E6B3A', cat:'Pickles', heat:2 },
  { id:'chilli', n:['Stuffed Red','Chilli Pickle'], h:'भरवां मिर्च', w:'300 g', p:340, k:'jar', c:'#A32416', bits:'chilli', a:'#C2301C', cat:'Pickles', heat:3 },
  { id:'lime', n:['Lime &','Ginger Pickle'], h:'नींबू अदरक', w:'300 g', p:290, k:'jar', c:'#C9A227', bits:'lime', a:'#8A9A1E', cat:'Pickles', heat:1 },
  { id:'garlic', n:['Garlic','Pickle'], h:'लहसुन का अचार', w:'300 g', p:330, k:'jar', c:'#B4561E', bits:'garlic', a:'#7A2E4D', cat:'Pickles', heat:2 },
  { id:'tamarind', n:['Tamarind &','Date Chutney'], h:'इमली खजूर', w:'250 g', p:260, k:'squat', c:'#5A2416', bits:'paste', a:'#5B2A1C', cat:'Chutneys', heat:1 },
  { id:'sweet', n:['Sweet Mango','Chutney'], h:'मीठी कैरी', w:'250 g', p:280, k:'squat', c:'#D98A1C', bits:'paste', a:'#D9821A', cat:'Chutneys', heat:1 },
  { id:'garam', n:['Garam','Masala'], h:'गरम मसाला', w:'100 g', p:240, k:'tin', a:'#8C2F1B', cat:'Spices', heat:2 },
  { id:'haldi', n:['Ground','Turmeric'], h:'हल्दी', w:'150 g', p:180, k:'tin', a:'#D99A12', cat:'Spices', heat:0 },
  { id:'peanut', n:['Masala','Peanuts'], h:'मसाला मूंगफली', w:'200 g', p:150, k:'pouch', a:'#B5401F', cat:'Snacks', heat:2 },
  { id:'banana', n:['Banana','Chips'], h:'केले के चिप्स', w:'180 g', p:160, k:'pouch', a:'#3E7A3A', cat:'Snacks', heat:0 },
];
export const by = id => P.find(x => x.id === id);

function bits(kind, r, y0, y1) {
  let s = '';
  for (let y = y0; y < y1 + 14; y += 17) for (let x = 12; x < 196; x += 22) {
    const cx = x + r()*12 - 6, cy = y + r()*10 - 5, a = r()*180, t = r();
    if (kind === 'mango') s += `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="M-13 7 L-9 -9 Q2 -13 13 -6 L10 8 Z" fill="${t>.5?'#E3B13C':'#D49A2A'}"/><path d="M-9 -9 Q2 -13 13 -6 L12 -2 Q2 -9 -10 -5 Z" fill="#5E7A2B"/></g>`;
    if (kind === 'chilli') s += `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="M-17 0 Q-5 -11 17 3 Q-3 5 -17 0Z" fill="${t>.5?'#D8321C':'#BE2413'}"/><path d="M-11 -2 Q-2 -6 7 -1" stroke="#F28A6B" stroke-width="1.6" fill="none" opacity=".7"/></g>`;
    if (kind === 'lime') s += t>.35 ? `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="M-14 0 A14 14 0 0 1 14 0 Z" fill="#9DA62A"/><path d="M-11 0 A11 11 0 0 1 11 0 Z" fill="#E9D36A"/><path d="M0 0V-10M0 0L-7 -7M0 0L7 -7" stroke="#B9A233" stroke-width="1.2"/></g>` : `<rect x="${cx-9}" y="${cy-2}" width="19" height="5" rx="2" fill="#EBCB84" transform="rotate(${a} ${cx} ${cy})"/>`;
    if (kind === 'garlic') s += `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="M-11 4 Q-9 -9 4 -9 Q13 -5 10 5 Q0 11 -11 4Z" fill="${t>.5?'#EBC38C':'#DDA768'}"/><path d="M-6 3 Q-3 -5 5 -5" stroke="#B9763A" stroke-width="1.3" fill="none"/></g>`;
    if (kind === 'paste' && t > .45) s += `<circle cx="${cx}" cy="${cy}" r="${1+r()*2.4}" fill="${t>.75?'#F3C98A':'#2B0F08'}" opacity=".55"/>`;
  }
  return s;
}
// style: a = colour paper label, b = small white framed label, c = patterned full wrap
function label(p, st, x, y, w, h) {
  const cx = x + w/2, F = { a:['Anek Latin',700,'Anek Devanagari'], b:['Tiro Devanagari Hindi',400,'Tiro Devanagari Hindi'], c:['Rozha One',400,'Rozha One'] }[st];
  const long = Math.max(...p.n.map(s => s.length)), fs = Math.min(st==='b'?21:25, (w-(st==='b'?30:22))/(long*(st==='a'?.53:st==='b'?.52:.6)));
  const bg = st==='b' ? '#FFFFFF' : p.a, fg = st==='b' ? '#4A1526' : '#FFFFFF', my = y + h*(h<110 ? (st==='c'?.6:.52) : .47);
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>`;
  if (st==='a') s += `<rect x="${x}" y="${y+h-21}" width="${w}" height="21" fill="#D3E05A"/>`;
  if (st==='b') s += `<rect x="${x+5}" y="${y+5}" width="${w-10}" height="${h-10}" fill="none" stroke="${p.a}" stroke-width="1.4"/>`;
  if (st==='c') { for (let i=0;i*16<w;i++) for (const yy of [y,y+h-14]) s += `<path d="M${x+i*16} ${yy+14}L${x+i*16+8} ${yy}L${x+Math.min(i*16+16,w)} ${yy+14}Z" fill="#F8D7DB"/>`; }
  const t = (txt,yy,size,fam,wt,f=fg) => `<text x="${cx}" y="${yy}" text-anchor="middle" font-family="${fam}" font-weight="${wt}" font-size="${size}" fill="${f}">${txt.replace('&','&amp;')}</text>`;
  s += t(p.n[0], my-3, fs, F[0], F[1]) + t(p.n[1], my+fs-4, fs, F[0], F[1]);
  s += t(p.h, y+(st==='c'?27:st==='b'?(h<110?21:24):(h<110?18:22)), h<110?11.5:12.5, F[2], st==='a'?600:400, st==='b'?p.a:fg);
  if (!(st==='c' && h<110)) s += t('Kairi Lane, '+p.w, y+h-(st==='c'?19:st==='b'?13:6.5), 10.5, st==='a'?'Anek Latin':st==='b'?'Hind':'Mukta', 600, st==='a'?'#17472F':fg);
  return s;
}
export function pack(id, st, cls='') {
  const p = by(id), u = 'k' + (++uid), r = rnd(id.length*7919 + id.charCodeAt(0)*31);
  const lid = { a:'#17472F', b:'#C9A45C', c:'#25307A' }[st];
  const wrap = (vb, body) => `<svg class="pack ${cls}" viewBox="${vb}" role="img" aria-label="${p.n.join(' ').replace('&','&amp;')}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  if (p.k === 'jar' || p.k === 'squat') {
    const H = p.k==='jar' ? 280 : 216, b = H-6;
    const body = `M34 50 Q12 60 12 88 V${b-22} Q12 ${b} 34 ${b} H166 Q188 ${b} 188 ${b-22} V88 Q188 60 166 50 Z`;
    const ly = p.k==='jar' ? 112 : 88, lh = p.k==='jar' ? 122 : 100;
    return wrap(`0 0 200 ${H}`, `<defs><clipPath id="${u}"><path d="${body}"/></clipPath><linearGradient id="${u}g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
<g clip-path="url(#${u})"><rect width="200" height="${H}" fill="#EDF1E6"/><rect y="68" width="200" height="${H}" fill="${p.c}"/>${bits(p.bits,r,74,H)}<rect y="64" width="200" height="7" fill="${p.c}" opacity=".75"/>
${label(p,st,12,ly,176,lh)}<rect width="200" height="${H}" fill="url(#${u}g)"/><rect x="24" y="66" width="9" height="${H-96}" rx="4.5" fill="#fff" opacity=".38"/></g>
<path d="${body}" fill="none" stroke="#1c2b1c" stroke-opacity=".22" stroke-width="1.5"/>
<rect x="28" y="10" width="144" height="36" rx="5" fill="${lid}"/><rect x="28" y="10" width="144" height="8" rx="4" fill="#fff" opacity=".22"/><path d="${Array.from({length:17},(_,i)=>`M${36+i*8} 22V42`).join('')}" stroke="#000" stroke-opacity=".16" stroke-width="2"/><rect x="34" y="46" width="132" height="5" fill="#fff" opacity=".7"/>`);
  }
  if (p.k === 'tin') return wrap('0 0 160 236', `<defs><linearGradient id="${u}g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".22" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient></defs>
<rect x="10" y="34" width="140" height="196" rx="5" fill="${p.a}"/>${label(p,st,10,64,140,134)}<rect x="10" y="34" width="140" height="196" rx="5" fill="url(#${u}g)"/><rect x="6" y="8" width="148" height="30" rx="5" fill="${lid}"/><rect x="6" y="8" width="148" height="30" rx="5" fill="url(#${u}g)"/><rect x="8" y="224" width="144" height="7" rx="3" fill="${lid}"/>`);
  return wrap('0 0 180 256', `<defs><linearGradient id="${u}g" x1="0" x2="1" y1="0" y2=".2"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".25" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient></defs>
<path d="M14 8H166L172 60Q178 150 170 250H10Q2 150 8 60Z" fill="${st==='b'?'#F4E9D2':p.a}"/>${label(p,st,16,74,148,132)}<path d="M14 8H166L172 60Q178 150 170 250H10Q2 150 8 60Z" fill="url(#${u}g)"/><path d="M13 30H167" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-dasharray="4 4"/><circle cx="90" cy="19" r="5" fill="#fff" opacity=".75"/>`);
}
