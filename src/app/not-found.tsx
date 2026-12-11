export default function NotFound() {
  return (
    <section className="panel empty-panel">
      <h1>没有找到</h1>
      <p>这条缺陷不存在，或者不在当前环境里。</p>
      <a className="button" href="/">
        返回列表
      </a>
    </section>
  );
}
