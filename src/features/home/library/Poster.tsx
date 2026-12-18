import { useId } from 'react'
import { posterTitle } from '../demo'
import './library.css'

export default function Poster() {
  const id = useId()
  return (
    <div className="wl-poster">
      <strong>{posterTitle.replace('，', '\n')}</strong>
      <svg viewBox="0 0 320 282" aria-label="本地部署的 AI 工作台" role="img">
        <defs>
          <linearGradient id={id}>
            <stop stopColor="#79b955" />
            <stop offset=".21" stopColor="#d8f08b" />
            <stop offset=".4" stopColor="#f6fbb0" />
            <stop offset=".8" stopColor="#a1d250" />
            <stop offset="1" stopColor="#599838" />
          </linearGradient>
          <g id={id + 'fruit'}>
            <circle r="65" fill="#67a42d" />
            <circle r="59" fill="#fffec4" />
            {Array.from({ length: 10 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${i * 36})`}
                d="M0 -8 L-14 -49 Q0 -55 14 -49Z"
                fill={i % 2 ? '#e1f275' : '#c7e455'}
              />
            ))}
          </g>
        </defs>
        <ellipse cx="164" cy="245" rx="135" ry="16" fill="#1a7853" opacity=".16" />
        <use href={'#' + id + 'fruit'} transform="translate(222 111) rotate(12) scale(1.35)" />
        <path d="M96 150 Q-2 146 21 44 Q110 61 96 150Z" fill="#238c57" />
        <path d="M211 204 Q229 129 318 156 Q291 224 211 204Z" fill="#4baf44" />
        <g transform="rotate(-12 159 150)">
          <path
            fill={`url(#${id})`}
            d="M117 27 Q117 37 108 44 L108 217 Q117 229 117 234 Q160 245 203 234 Q203 229 212 217 L212 44 Q203 37 203 27Z"
          />
          <ellipse cx="160" cy="27" rx="45" ry="7" fill="#e5ece2" stroke="#879c8f" strokeWidth="2" />
          <path d="M117 233 Q160 245 203 233" stroke="#e4e9da" strokeWidth="5" fill="none" />
          <g fill="#12543a" textAnchor="middle" fontWeight="800">
            <text x="160" y="102" fontSize="34">
              AI超级
            </text>
            <text x="160" y="123" fontSize="13" letterSpacing="3">
              助理
            </text>
          </g>
          <use href={'#' + id + 'fruit'} transform="translate(160 172) scale(.49)" />
        </g>
        <use href={'#' + id + 'fruit'} transform="translate(78 215) rotate(-24) scale(.9 .78)" />
        {Array.from({ length: 34 }, (_, i) => (
          <circle
            key={i}
            cx={((i * 73) % 300) + 10}
            cy={((i * 41) % 248) + 5}
            r={1.2 + (i % 7) ** 2 * 0.16}
            stroke="white"
            fill="#ffffff42"
            strokeWidth="1.3"
          />
        ))}
      </svg>
      <span>AI超级助理　本地部署</span>
    </div>
  )
}
