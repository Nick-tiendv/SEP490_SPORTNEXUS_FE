/* eslint-disable react-refresh/only-export-components -- file này xuất dữ liệu bộ đồ (TET_KITS), không xuất component */
// Bộ đồ Tết của 5 con cóc, ghép vào khung MascotToad.jsx (cùng tọa độ, cùng tên trường với KITS).
// Bản gốc: public/mascot/toad-*-tet.svg.
const RED = '#d62828'
const RED_DARK = '#a31621'
const GOLD = '#ffc83d'
const GOLD_DARK = '#c98a0b'
const LEAF_DARK = '#1c5a30'
const ROSE = '#d81b60'
const BLOSSOM = '#ff8fb1'
const BLOSSOM_LIGHT = '#ffb3c9'
const SILK = '#ffd9e4'
const WOOD = '#5a2a1a'
const BLACK = '#23262e'

const SOLE = ['#fff6dc', '#e3cf98']
const WHITE_PANTS = ['#fff', '#d5d9dd']

// ---------- Hình dùng lại ----------
const Flower = ({ x, y, scale, fill, stroke, center }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    {[0, 72, 144, 216, 288].map((deg) => <circle key={deg} cx="0" cy="-6" r="5" fill={fill} stroke={stroke} strokeWidth={stroke ? 1 : undefined} transform={`rotate(${deg})`} />)}
    <circle r="3.2" fill={center} />
  </g>
)
const LuckyEnvelope = ({ transform }) => (
  <g transform={transform}>
    <rect x="-11" y="-32" width="22" height="34" rx="2.5" fill={RED} stroke={GOLD} strokeWidth="2" />
    <path d="M-10 -31 L0 -21 L10 -31" fill={RED_DARK} stroke={GOLD} strokeWidth="1.6" strokeLinejoin="round" />
    <circle cx="0" cy="-10" r="5" fill={GOLD} />
  </g>
)

// ---------- Áo + quần ----------
const SCALES = [...[66, 84, 102, 120, 138].map((x) => [x, 140]), ...[57, 75, 93, 111, 129, 147].map((x) => [x, 153]), ...[66, 84, 102, 120, 138].map((x) => [x, 166])]
const LionSuit = () => (
  <>
    <path d="M62 120 Q110 106 158 120 L164 178 Q110 192 56 178 Z" fill={RED} />
    <path d={SCALES.map(([x, y]) => `M${x} ${y} Q${x + 8} ${y + 11} ${x + 16} ${y}`).join(' ')} fill="none" stroke={GOLD} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M58 176 Q110 192 162 176 L166 198 Q138 206 112 200 Q84 206 54 198 Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M110 189 V200" stroke={GOLD_DARK} strokeWidth="2" />
    <path d="M57 175 Q110 191 163 175" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeDasharray=".1 8" />
  </>
)
// children: họa tiết trên thân áo, nằm dưới vạt và cổ áo
const AoDai = ({ color, stroke, trim, children }) => (
  <>
    <path d="M62 120 Q110 106 158 120 L166 204 Q138 211 110 211 Q82 211 54 204 Z" fill={color} stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M55 198 Q82 205 110 205 Q138 205 165 198" fill="none" stroke={trim} strokeWidth="3" />
    {children}
    <path d="M110 124 Q134 130 150 150" fill="none" stroke={trim} strokeWidth="2.5" strokeLinecap="round" />
    <path d="M92 113 Q110 134 128 113 L126 124 Q110 139 94 124 Z" fill={color} stroke={trim} strokeWidth="2.5" strokeLinejoin="round" />
    {[[122, 128], [136, 135], [147, 146]].map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="2.6" fill={trim} />)}
  </>
)
const Coin = ({ x, y, r }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="none" stroke={GOLD} strokeWidth="2" />
    <rect x={x - r * 0.32} y={y - r * 0.32} width={r * 0.64} height={r * 0.64} fill={GOLD} />
  </>
)
const FortuneRobe = () => (
  <>
    <path d="M62 120 Q110 106 158 120 L166 204 Q138 211 110 211 Q82 211 54 204 Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1.5" />
    <path d="M55 194 Q110 208 165 194 L166 204 Q138 211 110 211 Q82 211 54 204 Z" fill={RED} />
    <path d="M84 112 L110 146 L136 112" fill="none" stroke={RED} strokeWidth="8" strokeLinejoin="round" />
    <path d="M57 164 Q110 178 163 164 L164 175 Q110 190 56 175 Z" fill={RED} />
    <rect x="99" y="164" width="22" height="20" rx="4" fill="#1fa37a" stroke="#fff" strokeWidth="2" />
    <rect x="106" y="170" width="8" height="8" rx="1" fill="#fff" />
    <Flower x={74} y={146} scale={0.7} fill={RED} center={GOLD} />
    <Flower x={146} y={146} scale={0.7} fill={RED} center={GOLD} />
  </>
)
const STRINGS = 'M80 112 V202 M140 112 V202 M50 134 H170 M50 180 H170'
const BanhChung = () => (
  <>
    <rect x="50" y="112" width="120" height="90" rx="10" fill="#2e7d46" stroke={LEAF_DARK} strokeWidth="2.5" />
    <path d="M50 122 L90 113 M51 186 L130 113 M66 201 L168 126 M116 201 L169 166" stroke="#47995c" strokeWidth="3" strokeLinecap="round" opacity=".8" />
    <path d={STRINGS} stroke={LEAF_DARK} strokeWidth="7" opacity=".45" />
    <path d={STRINGS} stroke="#f3e3a1" strokeWidth="4.5" />
    <rect x="90" y="138" width="40" height="38" rx="4" fill={RED} stroke={GOLD} strokeWidth="2.5" />
    <text className="snx-m-number" x="110" y="163" textAnchor="middle" fontFamily="'Be Vietnam Pro', Arial, sans-serif" fontSize="17" fontWeight="800" fill={GOLD}>Tết</text>
  </>
)

// ---------- Đồ đội đầu: *Back nằm sau mắt, còn lại nằm trước mắt ----------
const LionBack = () => <path d="M50 44 Q110 20 170 44 L166 54 Q110 38 54 54 Z" fill={RED_DARK} />
const LionHead = () => (
  <>
    <circle cx="42" cy="38" r="11" fill={GOLD} />
    <circle cx="178" cy="38" r="11" fill={GOLD} />
    <circle cx="42" cy="38" r="5" fill={RED} />
    <circle cx="178" cy="38" r="5" fill={RED} />
    <path d="M46 42 Q48 2 110 2 Q172 2 174 42 Q142 30 110 44 Q78 30 46 42 Z" fill={RED} />
    <path d="M110 1 Q118 6 116 15 H104 Q102 6 110 1 Z" fill={GOLD} />
    {[84, 136].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="21" rx="12" ry="10" fill="#fff" stroke={GOLD} strokeWidth="3" />
        <circle cx={x} cy="22" r="5" fill="#222" />
        <circle cx={x - 1.5} cy="20" r="1.6" fill="#fff" />
      </g>
    ))}
    <circle cx="110" cy="24" r="6" fill="#bfe9f5" stroke={GOLD} strokeWidth="2.5" />
    <path d="M48 40 Q78 29 110 43 Q142 29 172 40" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeDasharray=".1 9.5" />
  </>
)
const TurbanBack = () => (
  <>
    <path d="M62 60 Q58 18 110 12 Q162 18 158 60 Q110 40 62 60 Z" fill={GOLD} />
    <path d="M64 46 Q110 24 156 46 M68 35 Q110 14 152 35" fill="none" stroke={GOLD_DARK} strokeWidth="2.5" strokeLinecap="round" />
  </>
)
const FortuneHatWings = () => (
  <>
    <path d="M84 34 Q50 16 22 28 Q16 38 26 42 Q54 46 84 40 Z" fill={BLACK} stroke={GOLD} strokeWidth="2.5" />
    <path d="M136 34 Q170 16 198 28 Q204 38 194 42 Q166 46 136 40 Z" fill={BLACK} stroke={GOLD} strokeWidth="2.5" />
  </>
)
// Ria mép (trên miệng) rồi tới mũ
const FortuneFace = () => (
  <>
    <path d="M108 90 Q92 84 80 94 Q74 100 66 96 Q76 108 90 101 Q102 97 108 93 Z M112 90 Q128 84 140 94 Q146 100 154 96 Q144 108 130 101 Q118 97 112 93 Z" fill="#2b2b2b" />
    <path d="M88 40 Q86 6 110 4 Q134 6 132 40 Z" fill={BLACK} />
    <path d="M82 46 Q110 54 138 46 L137 34 Q110 42 83 34 Z" fill={RED} stroke={GOLD} strokeWidth="2" />
    <circle cx="110" cy="24" r="8" fill={GOLD} />
    <circle cx="110" cy="24" r="3.5" fill={RED} />
  </>
)
const RedHeadband = () => (
  <>
    <path d="M52 72 Q110 84 168 72" fill="none" stroke={RED} strokeWidth="10" />
    <path d="M52 77 Q110 89 168 77" fill="none" stroke={GOLD} strokeWidth="2" />
  </>
)
const ApricotBlossom = () => (
  <>
    <path d="M108 40 Q92 34 84 20 Q102 20 110 36 Z M112 40 Q128 34 136 20 Q118 20 110 36 Z" fill="#43a047" stroke={LEAF_DARK} strokeWidth="1.5" />
    <Flower x={110} y={34} scale={1.7} fill="#ffd23f" stroke="#e3a50c" center="#e07a10" />
  </>
)
const ConicalHat = () => (
  <>
    <path d="M36 41 Q74 24 110 1 Q146 24 184 41 Q110 55 36 41 Z" fill="#f6e3b0" stroke="#c79a4b" strokeWidth="2" strokeLinejoin="round" />
    <path d="M58 32 Q110 43 162 32 M76 23 Q110 31 144 23 M93 12 Q110 17 127 12" fill="none" stroke="#d9b673" strokeWidth="1.6" />
    <Flower x={140} y={35} scale={0.8} fill={BLOSSOM} stroke="#fff" center={ROSE} />
  </>
)

// ---------- Vật cầm tay trái (bàn tay tại 40,166) ----------
const Firecrackers = () => (
  <>
    <path d="M40 168 V222" stroke={GOLD} strokeWidth="2.5" />
    {[178, 191, 204].flatMap((y) => [[28, -6], [-28, 6]].map(([deg, dx]) => (
      <rect key={`${y}${deg}`} x="-4.5" y="0" width="9" height="15" rx="2" fill={RED} stroke={GOLD} strokeWidth="1.6" transform={`translate(40 ${y}) rotate(${deg}) translate(${dx} 0)`} />
    )))}
  </>
)
const GoldIngot = () => (
  <g transform="translate(38 160)">
    <ellipse cx="0" cy="-9" rx="10" ry="8" fill="#ffe08a" stroke={GOLD_DARK} strokeWidth="2" />
    <path d="M-22 -12 Q-12 -4 0 -4 Q12 -4 22 -12 Q20 10 10 10 L-10 10 Q-20 10 -22 -12 Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M-13 0 Q-11 5 -7 6" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
  </g>
)
const PeachBranch = () => (
  <>
    <path d="M41 172 Q34 140 22 118 Q16 104 18 88 M29 132 Q38 118 36 104 M21 114 Q10 108 8 98" fill="none" stroke="#6d4428" strokeWidth="4" strokeLinecap="round" />
    <Flower x={18} y={86} scale={1} fill={BLOSSOM} stroke="#fff" center={ROSE} />
    <Flower x={36} y={102} scale={0.9} fill={BLOSSOM} stroke="#fff" center={ROSE} />
    <Flower x={9} y={102} scale={0.75} fill={BLOSSOM_LIGHT} stroke="#fff" center={ROSE} />
    <Flower x={24} y={122} scale={0.85} fill={BLOSSOM_LIGHT} stroke="#fff" center={ROSE} />
    <path d="M30 140 Q20 140 17 132 Q27 130 30 140 Z" fill="#66a83c" />
  </>
)

// ---------- Vật cầm tay phải (bàn tay tại 180,166) ----------
const Racket = ({ cy, rx, ry, frame, strings, net }) => (
  <g transform="translate(180 168) rotate(20)">
    <rect x="-3.5" y="-40" width="7" height="40" rx="3" fill={WOOD} />
    <path d="M-3 -36 L-12 -47 M3 -36 L12 -47" stroke={GOLD} strokeWidth="3" />
    <ellipse cx="0" cy={cy} rx={rx} ry={ry} fill="#fff" fillOpacity=".45" />
    <path d={net} stroke={strings} strokeWidth="1" />
    <ellipse cx="0" cy={cy} rx={rx} ry={ry} fill="none" stroke={frame} strokeWidth="5" />
    <rect x="-4" y="-30" width="8" height="23" rx="3" fill={frame} />
  </g>
)
const BADMINTON_NET = 'M-12 -81.7 V-46.3 M-8 -86.1 V-41.9 M-4 -88.3 V-39.7 M0 -89.0 V-39.0 M4 -88.3 V-39.7 M8 -86.1 V-41.9 M12 -81.7 V-46.3 M-10.2 -84 H10.2 M-14.1 -78 H14.1 M-16.1 -72 H16.1 M-16.9 -66 H16.9 M-16.8 -60 H16.8 M-15.6 -54 H15.6 M-13.1 -48 H13.1'
const TENNIS_NET = 'M-16 -83.5 V-48.5 M-12 -88.2 V-43.8 M-8 -91.0 V-41.0 M-4 -92.5 V-39.5 M0 -93.0 V-39.0 M4 -92.5 V-39.5 M8 -91.0 V-41.0 M12 -88.2 V-43.8 M16 -83.5 V-48.5 M-12.2 -88 H12.2 M-16.9 -82 H16.9 M-19.5 -76 H19.5 M-20.8 -70 H20.8 M-20.9 -64 H20.9 M-20.1 -58 H20.1 M-18.0 -52 H18.0 M-14.1 -46 H14.1'
// Vợt hình dê (năm Đinh Mùi)
const GoatPaddle = () => (
  <g transform="translate(180 168) rotate(18)">
    <rect x="-4" y="-40" width="8" height="40" rx="3" fill={WOOD} />
    <rect x="-23" y="-100" width="46" height="64" rx="18" fill={RED} stroke={GOLD} strokeWidth="4" />
    <g transform="rotate(-18 0 -68)">
      <path d="M-6 -78 Q-6 -92 -15 -90 Q-19 -86 -14 -82 M6 -78 Q6 -92 15 -90 Q19 -86 14 -82" fill="none" stroke={GOLD} strokeWidth="3.6" strokeLinecap="round" />
      <ellipse cx="-13" cy="-70" rx="6" ry="3.4" fill="#f0cfa6" transform="rotate(20 -13 -70)" />
      <ellipse cx="13" cy="-70" rx="6" ry="3.4" fill="#f0cfa6" transform="rotate(-20 13 -70)" />
      <path d="M-4 -56 L0 -45 L4 -56 Z" fill="#fff" />
      <ellipse cx="0" cy="-68" rx="10" ry="11" fill="#fff" />
      <ellipse cx="0" cy="-61" rx="7" ry="5.5" fill="#f7d9d9" />
      <circle cx="-4.5" cy="-70" r="2" fill="#222" />
      <circle cx="4.5" cy="-70" r="2" fill="#222" />
      <circle cx="-2" cy="-62" r="1" fill="#8d4a4a" />
      <circle cx="2" cy="-62" r="1" fill="#8d4a4a" />
      <circle cx="-4" cy="-79" r="3.5" fill="#fff" />
      <circle cx="1" cy="-80" r="4" fill="#fff" />
      <circle cx="5" cy="-78" r="3" fill="#fff" />
    </g>
  </g>
)

// ---------- Vật dưới chân ----------
const SoccerBall = () => (
  <>
    <circle cx="188" cy="214" r="15" fill="#fff" stroke={RED_DARK} strokeWidth="2" />
    <path d="M188 205 L195 210 L192 218 L184 218 L181 210 Z" fill={RED} />
    <path d="M188 199 V205 M195 210 L202 208 M192 218 L197 224 M184 218 L179 224 M181 210 L174 208" stroke={RED} strokeWidth="2.4" />
  </>
)
const Shuttle = () => (
  <g transform="translate(198 214) scale(.28) translate(-60 -110)">
    <path d="M44 84 L22 14 Q60 4 98 14 L76 84 Z" fill="#fff" stroke={GOLD_DARK} strokeWidth="5" strokeLinejoin="round" />
    <path d="M22 14 Q60 4 98 14 M30 40 Q60 48 90 40" fill="none" stroke={GOLD} strokeWidth="9" />
    <path d="M44 84 Q44 112 60 112 Q76 112 76 84 Z" fill={RED} stroke={RED_DARK} strokeWidth="5" />
  </g>
)
const Basketball = () => (
  <>
    <circle cx="198" cy="212" r="16" fill="#f28c28" stroke={RED_DARK} strokeWidth="2" />
    <path d="M198 196 V228 M182 212 H214 M187 201 Q196 212 187 223 M209 201 Q200 212 209 223" fill="none" stroke={RED_DARK} strokeWidth="1.8" />
  </>
)
const PickleBall = () => (
  <>
    <circle cx="198" cy="212" r="13" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2" />
    {[[198, 204], [190, 209], [206, 209], [193, 217], [203, 217], [198, 212]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2.4" fill={GOLD_DARK} />)}
  </>
)
const TennisBall = () => (
  <>
    <circle cx="205" cy="212" r="12" fill="#d7e84a" stroke="#9aa62a" strokeWidth="2" />
    <path d="M195 206 Q205 214 195 219 M215 206 Q205 214 215 219" fill="none" stroke="#fff" strokeWidth="2" />
  </>
)

// Ngoài các trường của KITS còn có (thiếu thì MascotToad dùng giá trị của đồ thường):
//  pants: [màu, viền] ống quần; shoe: { fill, sole: [màu, viền], button }; longSleeve: thân hẹp, tay chỉ vẽ từ dưới tay áo;
//  sleeve[2]: màu viền lông cổ tay; wristStroke; heldLeft: vật cầm tay trái; blush: độ đậm má hồng;
//  sulk: { browDy, mouthDy, anger: [dx, dy] } dời nét mặt dỗi cho khỏi đè lên mũ, ria.
export const TET_KITS = {
  football: {
    outfit: <LionSuit />, pants: [GOLD], shoe: { fill: RED, sole: SOLE, button: GOLD }, longSleeve: true, sleeve: [RED, GOLD, '#fff'],
    band: <LionBack />, top: <LionHead />, heldLeft: <Firecrackers />, blush: 0.7, sulk: { browDy: 14, anger: [22, -4] },
    ground: { el: <SoccerBall />, origin: '188px 214px', spin: true },
  },
  badminton: {
    outfit: (
      <AoDai color={RED} stroke={RED_DARK} trim={GOLD}>
        <Coin x={82} y={152} r={9} />
        <Coin x={134} y={172} r={9} />
        <Coin x={88} y={184} r={7} />
      </AoDai>
    ),
    pants: WHITE_PANTS, shoe: { fill: RED_DARK, sole: SOLE }, longSleeve: true, sleeve: [RED, GOLD],
    band: <TurbanBack />, heldLeft: <LuckyEnvelope transform="translate(40 190) rotate(-6)" />,
    held: <Racket cy={-64} rx={17} ry={25} frame={GOLD} strings="#e0b44a" net={BADMINTON_NET} />, blush: 0.7, sulk: { browDy: 12 },
    ground: { el: <Shuttle />, origin: '198px 214px', spin: false },
  },
  basketball: {
    outfit: <FortuneRobe />, pants: [RED], shoe: { fill: BLACK, sole: SOLE }, longSleeve: true, sleeve: [GOLD, RED],
    band: <FortuneHatWings />, top: <FortuneFace />, heldLeft: <GoldIngot />,
    held: (
      <>
        <LuckyEnvelope transform="translate(184 160) rotate(34) scale(1.05)" />
        <LuckyEnvelope transform="translate(181 158) rotate(12) scale(1.05)" />
      </>
    ),
    blush: 0.7, sulk: { browDy: 14, mouthDy: 9, anger: [34, -8] },
    ground: { el: <Basketball />, origin: '198px 212px', spin: true },
  },
  pickleball: {
    outfit: <BanhChung />, sock: GOLD, shoe: { fill: RED, sole: SOLE, button: GOLD }, wrist: RED, wristStroke: GOLD,
    band: <RedHeadband />, top: <ApricotBlossom />, held: <GoatPaddle />, blush: 0.7,
    ground: { el: <PickleBall />, origin: '198px 212px', spin: true },
  },
  tennis: {
    outfit: (
      <AoDai color={SILK} stroke="#e58aa6" trim={ROSE}>
        <Flower x={80} y={156} scale={1} fill={BLOSSOM} stroke="#fff" center={ROSE} />
        <Flower x={132} y={178} scale={1.1} fill={BLOSSOM} stroke="#fff" center={ROSE} />
        <Flower x={92} y={186} scale={0.7} fill="#fff" center={ROSE} />
      </AoDai>
    ),
    pants: WHITE_PANTS, shoe: { fill: ROSE, sole: SOLE }, longSleeve: true, sleeve: [SILK, ROSE],
    top: <ConicalHat />, heldLeft: <PeachBranch />,
    held: <Racket cy={-66} rx={21} ry={27} frame={ROSE} strings="#e79ab3" net={TENNIS_NET} />, blush: 0.7, sulk: { browDy: 16, anger: [20, -6] },
    ground: { el: <TennisBall />, origin: '205px 212px', spin: true },
  },
}
