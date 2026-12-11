"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SEVERITIES, type Severity } from "../lib/constants";
import { errorText, SEVERITY_LABEL } from "../lib/labels";

export function NewBugForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState("");
  const [severity, setSeverity] = useState<Severity>("medium");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/bugs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, description, steps, severity }),
      });
      const data = (await response.json().catch(() => null)) as { id?: unknown; error?: unknown } | null;
      if (!response.ok || typeof data?.id !== "number") {
        setError(errorText(data?.error));
        setPending(false);
        return;
      }
      router.push(`/bugs/${data.id}`);
      router.refresh();
    } catch {
      setError(errorText("save_failed"));
      setPending(false);
    }
  }

  return (
    <form className="sheet" onSubmit={onSubmit}>
      <label className="field">
        <span>标题</span>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          required
          placeholder="一句话说明问题"
        />
      </label>
      <fieldset className="choices">
        <legend>严重程度</legend>
        {SEVERITIES.map((level) => (
          <label key={level} className={severity === level ? "choice is-on" : "choice"}>
            <input
              type="radio"
              name="severity"
              value={level}
              checked={severity === level}
              onChange={() => setSeverity(level)}
            />
            {SEVERITY_LABEL[level]}
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>描述</span>
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={5000}
          required
          rows={6}
          placeholder="实际发生了什么，你期望发生什么"
        />
      </label>
      <label className="field">
        <span>复现步骤</span>
        <textarea
          value={steps}
          onChange={(event) => setSteps(event.target.value)}
          maxLength={5000}
          rows={5}
          placeholder="怎样复现？没有的话可以留空"
        />
      </label>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="form-actions">
        <button className="button" type="submit" disabled={pending}>
          {pending ? "正在提交…" : "提交缺陷"}
        </button>
        <a className="text-link" href="/">
          返回列表
        </a>
      </div>
    </form>
  );
}
