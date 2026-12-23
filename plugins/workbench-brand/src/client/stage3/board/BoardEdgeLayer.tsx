import type { BoardEdge } from '../boardLayout.ts'

export function EdgeLayer({ edges, width, height }: { edges: BoardEdge[]; width: number; height: number }) {
  return (
    <svg
      className="no996-s3-plane__edges"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <marker id="no996-s3-arrow-flow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0.8L7.4 4 0 7.2 1.7 4z" fill="context-stroke" />
        </marker>
      </defs>
      {edges.map((edge) => (
        <g
          key={edge.key}
          className={`no996-s3-edge no996-s3-edge--${edge.kind} no996-s3-edge--${edge.route}`}
          data-stage3-edge={`${edge.from}->${edge.to}:${edge.kind}`}
          data-stage3-edge-from={edge.from}
          data-stage3-edge-to={edge.to}
          data-stage3-edge-kind={edge.kind}
          data-stage3-edge-route={edge.route}
          data-stage3-edge-lane={edge.lane}
        >
          <title>{edge.label || `${edge.from} → ${edge.to}`}</title>
          <path
            className="no996-s3-edge__path"
            d={edge.path}
            markerEnd={edge.route === 'forward' ? 'url(#no996-s3-arrow-flow)' : undefined}
            data-stage3-edge-path=""
          />
          <circle
            className="no996-s3-edge__port no996-s3-edge__port--from"
            cx={edge.fromPoint.x}
            cy={edge.fromPoint.y}
            r={2.8}
            data-stage3-edge-port="from"
            data-x={edge.fromPoint.x}
            data-y={edge.fromPoint.y}
          />
          <circle
            className="no996-s3-edge__port no996-s3-edge__port--to"
            cx={edge.toPoint.x}
            cy={edge.toPoint.y}
            r={2.8}
            data-stage3-edge-port="to"
            data-x={edge.toPoint.x}
            data-y={edge.toPoint.y}
          />
        </g>
      ))}
    </svg>
  )
}
