import { useId, useState } from "react";
import { Avatar, Button } from "../common";

const MAX_LENGTH = 1000;

// Add-comment box: Ctrl/Cmd+Enter submits; disabled while sending. The text
// is cleared optimistically and restored if the server rejects it.
const CommentForm = ({ user, onSubmit, isSending, error }) => {
  const [text, setText] = useState("");
  const inputId = useId();
  const trimmed = text.trim();
  const canSend = Boolean(trimmed) && trimmed.length <= MAX_LENGTH && !isSending;

  const submit = async (event) => {
    event?.preventDefault();
    if (!canSend) return;
    const draft = text;
    setText("");
    const ok = await onSubmit(draft);
    if (!ok) setText((current) => current || draft);
  };

  const onKeyDown = (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) submit(event);
  };

  return (
    <form onSubmit={submit} className="flex gap-3">
      <Avatar src={user.avatar} name={user.name} size="sm" />
      <div className="flex-1 min-w-0">
        <label htmlFor={inputId} className="sr-only">
          Add a comment
        </label>
        <textarea
          id={inputId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={onKeyDown}
          maxLength={MAX_LENGTH}
          rows={3}
          disabled={isSending}
          placeholder="Write a comment…"
          className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 disabled:bg-slate-50"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            {error ? <span className="text-red-600">{error.message}</span> : `${text.length}/${MAX_LENGTH} · Ctrl/⌘ + Enter to send`}
          </span>
          <Button type="submit" disabled={!canSend} className="px-3 py-1.5">
            {isSending ? "Sending..." : "Comment"}
          </Button>
        </div>
      </div>
    </form>
  );
};

export default CommentForm;
