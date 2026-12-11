import { notFound } from "next/navigation";
import { StatusForm } from "../../../components/status-form";
import { getBug } from "../../../lib/bugs";
import { sql } from "../../../lib/db";
import { formatTime, formatWhen } from "../../../lib/format";
import { bugNumber, eventSummary, SEVERITY_LABEL, STATUS_LABEL } from "../../../lib/labels";
import { currentActor } from "../../../lib/viewer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function BugPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await currentActor();
  if (!session.actor) return null;
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const bug = await getBug(sql, session.actor.stage, id);
  if (!bug) notFound();

  return (
    <article className="panel narrow">
      <a className="text-link back" href="/">
        返回列表
      </a>
      <p className="kicker">{bugNumber(bug.id)}</p>
      <h1>{bug.title}</h1>
      <div className="meta">
        <span className={`tag severity-${bug.severity}`}>{SEVERITY_LABEL[bug.severity]}</span>
        <span className={`tag status-${bug.status}`}>{STATUS_LABEL[bug.status]}</span>
        <span>
          {bug.reporterName} 提交于{" "}
          <time dateTime={bug.createdAt} title={formatWhen(bug.createdAt)}>
            {formatTime(bug.createdAt)}
          </time>
        </span>
      </div>
      <section className="prose">
        <h2>描述</h2>
        <p>{bug.description}</p>
      </section>
      {bug.steps ? (
        <section className="prose">
          <h2>复现步骤</h2>
          <p>{bug.steps}</p>
        </section>
      ) : null}
      <section className="block">
        <h2>更新进展</h2>
        <StatusForm key={`${bug.status}-${bug.events.length}`} id={bug.id} status={bug.status} />
      </section>
      <section className="block">
        <h2>时间线</h2>
        <ol className="timeline">
          {bug.events.map((event) => (
            <li key={event.id}>
              <p>
                <strong>{event.actorName}</strong>
                <span className="event-action">{eventSummary(event)}</span>
                <time dateTime={event.createdAt} title={formatTime(event.createdAt)}>
                  {formatWhen(event.createdAt)}
                </time>
              </p>
              {event.body ? <blockquote>{event.body}</blockquote> : null}
            </li>
          ))}
        </ol>
      </section>
    </article>
  );
}
