"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="panel empty-panel">
      <h1>页面没有加载成功</h1>
      <p>再试一次。如果还是不行，稍后再打开。</p>
      <button className="button" type="button" onClick={reset}>
        重试
      </button>
    </section>
  );
}
