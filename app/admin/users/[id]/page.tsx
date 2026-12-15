import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserEditForm } from "@/components/user-edit-form";
import { requireAdmin } from "@/lib/auth";
import { getUser } from "@/lib/queries";

export const metadata: Metadata = { title: "Edit user" };

export default async function AdminEditUserPage({ params }: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const user = getUser((await params).id);
  if (!user) notFound();
  const safe = { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, verified: user.verified, suspended: user.suspended, createdAt: user.createdAt };

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-8">
      <Link href="/admin?tab=users" className="text-sm text-muted-foreground hover:underline">
        {"Back to users"}
      </Link>
      <h1 className="text-3xl font-extrabold">Edit user</h1>
      <div className="rounded-lg border border-border bg-card p-6">
        <UserEditForm user={safe} />
      </div>
    </div>
  );
}
