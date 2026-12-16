"use client";

import { useActionState } from "react";
import { replyToMessage } from "@/app/actions/messages";
import { FormAlert, SubmitButton } from "./submit-button";

export function MessageReplyForm({ messageId }: { messageId: string }) {
  const [state, action] = useActionState(replyToMessage, {});
  const bodyId = `reply-${messageId}`;

  return (
    <form action={action} className="flex flex-col gap-3 border-t border-border pt-3">
      <input type="hidden" name="messageId" value={messageId} />
      <label htmlFor={bodyId} className="label">
        Reply in Lodgira
      </label>
      <textarea
        id={bodyId}
        name="body"
        rows={3}
        required
        maxLength={2000}
        placeholder="Write your reply..."
        className="field leading-relaxed"
      />
      <FormAlert error={state.error} message={state.message} />
      <SubmitButton className="btn-outline" pendingText="Sending...">
        Send reply
      </SubmitButton>
    </form>
  );
}
