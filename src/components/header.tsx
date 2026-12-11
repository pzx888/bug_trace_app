import type { Actor, StatusCounts } from "../lib/bugs";
import { STATUS_LABEL } from "../lib/labels";

export function Header({ actor, counts }: { actor: Actor | null; counts: StatusCounts | null }) {
  return (
    <header className="top">
      <a className="brand" href="/">
        <span className="brand-mark" aria-hidden="true">
          痕
        </span>
        <span className="brand-text">
          <span className="brand-name">痕迹</span>
          <span className="brand-sub">团队缺陷追踪</span>
        </span>
      </a>
      {counts ? (
        <p className="stats">
          <span>{counts.open} {STATUS_LABEL.open}</span>
          <span>{counts.in_progress} {STATUS_LABEL.in_progress}</span>
          <span>{counts.resolved} {STATUS_LABEL.resolved}</span>
        </p>
      ) : (
        <span className="stats-spacer" />
      )}
      <div className="top-actions">
        {actor ? <span className="who">{actor.name}</span> : null}
        {actor ? (
          <a className="button" href="/bugs/new">
            提交缺陷
          </a>
        ) : null}
      </div>
    </header>
  );
}
