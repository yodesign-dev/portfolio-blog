// Cảnh pixel của 1 theme + Mướp ngồi giữa. Cảnh 83 × 105 ô, neo đáy (cắt bớt trời khi khung thấp),
// Mướp là sprite 57 × 89 ô (phương án A, ô mịn gấp đôi ô cảnh) đứng trên mép sàn của cảnh; khung thấp
// (thiệp vừa một màn hình) thì Mướp thu nhỏ theo chiều cao để không bị cắt đầu.
// Mọi kích thước tính theo khung (container query) nên cùng một cảnh dùng được ở thẻ nhỏ khi soạn
// và thẻ to khi mở thiệp.
import {useMemo, type ReactNode} from 'react'
import {useTr} from './lang'
import {isGroup, type Node, type Particle, type TetTheme} from './themes'

// Sàn của mọi cảnh bắt đầu ở hàng 90 → Mướp đứng cách đáy 15 ô
const FLOOR_ROWS = 15
// Tỉ lệ ô của cảnh theo khung khi preserveAspectRatio="xMidYMax slice"
const CELL = 'max(100cqw / 83, 100cqh / 105)'

const CSS = `
.tet-tw{animation:tet-tw 1.6s steps(2) infinite}
.tet-fl{animation:tet-tw .5s steps(2) infinite}
@keyframes tet-tw{50%{opacity:.25}}
.tet-burst{animation:tet-pop 2.4s steps(6) infinite;transform-origin:center;transform-box:fill-box}
@keyframes tet-pop{0%{opacity:0;transform:scale(.2)}20%{opacity:1}70%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.15)}}
.tet-sway{animation:tet-sway 3s steps(4) infinite alternate;transform-box:fill-box;transform-origin:top}
@keyframes tet-sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
.tet-fall{animation-name:tet-fall;animation-iteration-count:infinite;animation-timing-function:steps(40)}
@keyframes tet-fall{from{transform:translate(0,-5px)}to{transform:translate(-15px,110px)}}
.tet-rise{animation-name:tet-rise;animation-iteration-count:infinite;animation-timing-function:steps(12)}
@keyframes tet-rise{from{transform:translate(0,0);opacity:.9}to{transform:translate(2.5px,-30px);opacity:0}}
@media (prefers-reduced-motion:reduce){.tet-tw,.tet-fl,.tet-burst,.tet-sway,.tet-fall,.tet-rise{animation:none}.tet-fall,.tet-rise{display:none}}
`

function Nodes({nodes}: {nodes: Node[]}) {
  return nodes.map((n, i) =>
    isGroup(n) ? (
      <g key={i} className={n.cls ? `tet-${n.cls}` : undefined} style={n.delay ? {animationDelay: `${n.delay}s`} : undefined}>
        <Nodes nodes={n.children} />
      </g>
    ) : (
      <rect key={i} x={n.x} y={n.y} width={n.w} height={n.h} fill={n.fill} className={n.cls ? `tet-${n.cls}` : undefined} />
    ),
  )
}

function Particles({list}: {list: Particle[]}) {
  return list.map((p, i) => (
    <rect
      key={`p${i}`}
      x={p.x}
      y={p.y}
      width={p.size}
      height={p.size}
      fill={p.color}
      className={`tet-${p.kind}`}
      style={{animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`}}
    />
  ))
}

const svgClass = 'absolute inset-0 h-full w-full overflow-hidden [shape-rendering:crispEdges]'

// children: thứ đặt nổi trên cảnh (nút loa ở trang mở thiệp), tự định vị bằng absolute
export function TetScene({theme, still = false, className = '', children}: {theme: TetTheme; still?: boolean; className?: string; children?: ReactNode}) {
  const tr = useTr()
  const scene = useMemo(() => theme.scene(), [theme])
  return (
    <div
      className={`relative overflow-hidden [container-type:size] ${className}`}
      // Góc cắt bậc thang 2 ô cho khung tranh trông như pixel
      style={{clipPath: 'polygon(0 8px,8px 8px,8px 0,calc(100% - 8px) 0,calc(100% - 8px) 8px,100% 8px,100% calc(100% - 8px),calc(100% - 8px) calc(100% - 8px),calc(100% - 8px) 100%,8px 100%,8px calc(100% - 8px),0 calc(100% - 8px))'}}
    >
      <style href="tet-scene" precedence="default">
        {CSS}
      </style>
      <svg viewBox="0 0 83 105" preserveAspectRatio="xMidYMax slice" aria-hidden className={svgClass}>
        <Nodes nodes={scene.back} />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element -- sprite pixel nhỏ, cần image-rendering: pixelated */}
      <img
        src="/chill/tet/muop.png"
        alt={tr('Mèo Mướp đội sừng dê, ôm phong bao đỏ', 'Mướp the cat in goat horns, holding a red envelope')}
        width={57}
        height={89}
        draggable={false}
        className="absolute h-auto -translate-x-1/2 select-none [image-rendering:pixelated]"
        style={{left: `${theme.cat}%`, width: `min(100cqw * 114 / 332, (100cqh - ${CELL} * ${FLOOR_ROWS} + 1.5cqw - 6px) * 57 / 89)`, bottom: `calc(${CELL} * ${FLOOR_ROWS} - 1.5cqw)`}}
      />
      <svg viewBox="0 0 83 105" preserveAspectRatio="xMidYMax slice" aria-hidden className={svgClass}>
        <Nodes nodes={scene.front} />
        {!still && <Particles list={scene.particles} />}
      </svg>
      {children}
    </div>
  )
}
