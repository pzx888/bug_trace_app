import { NewBugForm } from "../../../components/new-bug-form";
import { currentActor } from "../../../lib/viewer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function NewBugPage() {
  const session = await currentActor();
  if (!session.actor) return null;
  return (
    <section className="panel narrow">
      <div className="panel-head">
        <div>
          <h1>提交缺陷</h1>
          <p>写清楚现象和复现方式，团队就能接着处理。</p>
        </div>
      </div>
      <NewBugForm />
    </section>
  );
}
