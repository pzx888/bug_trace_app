import { isStatus } from "../lib/constants";
import { listBugs } from "../lib/bugs";
import { sql } from "../lib/db";
import { formatTime, formatWhen } from "../lib/format";
import { bugNumber, SEVERITY_LABEL, STATUS_LABEL } from "../lib/labels";
import { currentActor } from "../lib/viewer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function listHref(status: string | null, query: string): string {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string }>;
}) {
  const session = await currentActor();
  if (!session.actor) return null;
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 100);
  const status = params.status && isStatus(params.status) ? params.status : null;
  const bugs = await listBugs(sql, session.actor.stage, { status, query });
  const filtered = status !== null || query !== "";

  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h1>缺陷</h1>
          <p>记下问题，再跟着状态看它有没有被处理。</p>
        </div>
      </div>
      <form className="filters" action="/" method="get">
        <label className="search">
          <span className="visually-hidden">搜索</span>
          <input name="q" defaultValue={query} maxLength={100} placeholder="搜索标题、描述或复现步骤" />
        </label>
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <button className="button button-quiet" type="submit">
          搜索
        </button>
      </form>
      <nav className="chips" aria-label="按状态筛选">
        <a className={status === null ? "chip is-on" : "chip"} href={listHref(null, query)}>
          全部
        </a>
        {(["open", "in_progress", "resolved", "closed"] as const).map((value) => (
          <a key={value} className={status === value ? "chip is-on" : "chip"} href={listHref(value, query)}>
            {STATUS_LABEL[value]}
          </a>
        ))}
      </nav>
      {bugs.length === 0 ? (
        <div className="empty">
          <h2>{filtered ? "没有符合条件的缺陷" : "还没有缺陷"}</h2>
          <p>
            {filtered
              ? "换个状态或关键词再看一次。"
              : "提交第一条，团队就能在这里跟进。"}
          </p>
          {filtered ? null : (
            <a className="button" href="/bugs/new">
              提交缺陷
            </a>
          )}
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>编号</th>
                <th>标题</th>
                <th>严重程度</th>
                <th>状态</th>
                <th>提交人</th>
                <th>更新</th>
              </tr>
            </thead>
            <tbody>
              {bugs.map((bug) => (
                <tr key={bug.id} className={`severity-${bug.severity}`}>
                  <td className="number" data-label="编号">
                    {bugNumber(bug.id)}
                  </td>
                  <td className="title-cell" data-label="标题">
                    <a href={`/bugs/${bug.id}`}>{bug.title}</a>
                  </td>
                  <td data-label="严重程度">
                    <span className={`tag severity-${bug.severity}`}>{SEVERITY_LABEL[bug.severity]}</span>
                  </td>
                  <td data-label="状态">
                    <span className={`tag status-${bug.status}`}>{STATUS_LABEL[bug.status]}</span>
                  </td>
                  <td data-label="提交人">{bug.reporterName}</td>
                  <td data-label="更新">
                    <time dateTime={bug.updatedAt} title={formatTime(bug.updatedAt)}>
                      {formatWhen(bug.updatedAt)}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {bugs.length === 200 ? <p className="limit-note">只显示最近更新的 200 条。</p> : null}
        </div>
      )}
    </section>
  );
}
