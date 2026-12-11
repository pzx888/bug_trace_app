import type { Metadata } from "next";
import { Header } from "../components/header";
import { statusCounts } from "../lib/bugs";
import { sql } from "../lib/db";
import { currentActor } from "../lib/viewer";
import "./globals.css";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export const metadata: Metadata = {
  title: "痕迹 · 缺陷追踪",
  description: "团队内部提交缺陷并追踪处理状态。",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await currentActor();
  const counts = session.actor ? await statusCounts(sql, session.actor.stage) : null;

  return (
    <html lang="zh-CN">
      <body>
        <div className="app">
          <Header actor={session.actor} counts={counts} />
          {session.actor?.stage === "preview" ? (
            <p className="preview-banner" role="status">
              预览环境。这里提交的缺陷只在预览里可见，不会进入正式数据。
            </p>
          ) : null}
          <main>
            {session.actor ? (
              children
            ) : (
              <section className="panel empty-panel">
                <h1>需要登录</h1>
                <p>痕迹只对已登录的团队成员开放。登录后再提交和查看缺陷。</p>
              </section>
            )}
          </main>
        </div>
      </body>
    </html>
  );
}
