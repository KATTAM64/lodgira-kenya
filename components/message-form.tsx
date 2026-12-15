"use client";

import { useActionState } from "react";
import { sendMessage } from "@/app/actions/messages";
import { FormAlert, SubmitButton } from "./submit-button";

export function MessageForm({ listingId }: { listingId: string }) {
  const [state, action] = useActionState(sendMessage, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="listingId" value={listingId} />
      <label htmlFor="body" className="label">
        Message the owner
      </label>
      <textarea
        id="body"
        name="body"
        rows={4}
        required
        maxLength={2000}
        placeholder="Hi, is this still available? I'd like to arrange a viewing."
        className="field leading-relaxed"
      />
      <FormAlert error={state.error} message={state.message} />
      <SubmitButton className="btn-outline" pendingText="Sending...">
        Send message
      </SubmitButton>
    </form>
  );
}
