"use client";

import { useActionState } from "react";
import { updateUser } from "@/app/actions/admin";
import { FormAlert, SubmitButton } from "./submit-button";

export function UserEditForm({
  user,
}: {
  user: { id: string; name: string; email: string; phone: string; role: string; verified: boolean; suspended: boolean };
}) {
  const [state, action] = useActionState(updateUser, {});
  const isAdmin = user.role === "admin";
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={user.id} />
      <FormAlert error={state.error} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="label">
          Name
        </label>
        <input id="name" name="name" defaultValue={user.name} required className="field" />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="label">Email</span>
        <p className="text-sm text-muted-foreground">{user.email}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="phone" className="label">
          Phone
        </label>
        <input id="phone" name="phone" type="tel" defaultValue={user.phone} required className="field" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="verified" defaultChecked={user.verified} className="size-4 accent-primary" />
        Verified
      </label>
      <label className={`flex items-center gap-2 text-sm ${isAdmin ? "text-muted-foreground" : ""}`}>
        <input
          type="checkbox"
          name="suspended"
          defaultChecked={user.suspended}
          disabled={isAdmin}
          className="size-4 accent-destructive"
        />
        {isAdmin ? "Suspended (admins can't be suspended)" : "Suspended"}
      </label>
      <SubmitButton pendingText="Saving...">Save user</SubmitButton>
    </form>
  );
}
