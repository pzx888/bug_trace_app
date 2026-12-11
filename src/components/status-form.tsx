"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { STATUSES, type Status } from "../lib/constants";
import { errorText, STATUS_LABEL } from "../lib/labels";

export function StatusForm({ id, status }: { id: number; status: Status }) {
  const router = useRouter();
  const [next, setNext] = useState(status);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/bugs/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next, note }),
      });
      const data = (await response.json().catch(() => null)) as { ok?: unknown; error?: unknown } | null;
      if (!response.ok || data?.ok !== true) {
        setError(errorText(data?.error));
        setPending(false);
        return;
      }
      setNote("");
      setPending(false);
      router.refresh();
    } catch {
      setError(errorText("save_failed"));
      setPending(false);
    }
  }

  return (
    <form className="sheet" onSubmit={onSubmit}>
      <fieldset className="choices">
        <legend>状态</legend>
        {STATUSES.map((value) => (
          <label key={value} className={next === value ? `choice is-on status-${value}` : "choice"}>
            <input type="radio" name="status" value={value} checked={next === value} onChange={() => setNext(value)} />
            {STATUS_LABEL[value]}
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span>备注</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="这次进展、原因，或还需要谁看一下"
        />
      </label>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="button" type="submit" disabled={pending}>
        {pending ? "正在保存…" : "保存进展"}
      </button>
    </form>
  );
}
