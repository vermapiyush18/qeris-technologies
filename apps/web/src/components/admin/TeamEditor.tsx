"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { SocialLink, TeamMember } from "@company/shared";
import { ChipEditor, SocialsEditor } from "./editors";
import { MediaField } from "./MediaPicker";
import {
  ConfirmDialog,
  ErrorNotice,
  LoadingState,
  PageHead,
  StatusBadge,
  useAdminQuery,
} from "./ui";
import { FieldError, blankToNull, useAdminSave } from "./forms";
import { formatDateTime } from "@/lib/format";

interface TeamForm {
  name: string;
  role: string;
  bio: string;
  skills: string[];
  imageMediaId: string;
  imagePreviewUrl: string;
  socials: SocialLink[];
  status: string;
  sortOrder: string;
}

function initialForm(member: TeamMember | null): TeamForm {
  if (!member) {
    return {
      name: "",
      role: "",
      bio: "",
      skills: [],
      imageMediaId: "",
      imagePreviewUrl: "",
      socials: [],
      status: "draft",
      sortOrder: "0",
    };
  }
  return {
    name: member.name,
    role: member.role,
    bio: member.bio,
    skills: member.skills,
    imageMediaId: member.imageMediaId ?? "",
    imagePreviewUrl: member.imageUrl ?? "",
    socials: member.socials,
    status: member.status,
    sortOrder: String(member.sortOrder),
  };
}

function TeamFormFields({
  teamId,
  initial,
}: {
  teamId: string | null;
  initial: TeamMember | null;
}) {
  const router = useRouter();
  const { saving, error, fieldErrors, clear, save } = useAdminSave();
  const [form, setForm] = useState<TeamForm>(() => initialForm(initial));
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const set = <K extends keyof TeamForm>(key: K, value: TeamForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    clear();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(null);
    const payload = {
      name: form.name.trim(),
      role: form.role.trim(),
      bio: form.bio.trim(),
      skills: form.skills,
      imageMediaId: blankToNull(form.imageMediaId),
      socials: form.socials.filter((link) => link.label.trim() || link.url.trim()),
      status: form.status,
      sortOrder: Number.isFinite(Number(form.sortOrder)) ? Number(form.sortOrder) : 0,
    };
    const saved = teamId
      ? await save<TeamMember>(`/admin/team/${encodeURIComponent(teamId)}`, "PATCH", payload)
      : await save<TeamMember>("/admin/team", "POST", payload);
    if (!saved) return;
    if (!teamId) {
      router.replace(`/admin/team/${saved.id}`);
      return;
    }
    setForm(initialForm(saved));
    setNotice("Team member saved.");
  };

  return (
    <form className="admin-form" onSubmit={submit} noValidate>
      {error ? <ErrorNotice message={error} /> : null}
      {notice ? (
        <div className="notice notice-success" role="status">
          {notice}
        </div>
      ) : null}

      <section className="form-section" aria-labelledby="team-basics-title">
        <div className="form-section-head">
          <h2 id="team-basics-title">Profile</h2>
          <p>Only add real team members with their knowledge and consent.</p>
        </div>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="team-name">
              Name <span className="required-mark">*</span>
            </label>
            <input
              id="team-name"
              className="input"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              maxLength={120}
              required
            />
            <FieldError message={fieldErrors.name} />
          </div>
          <div className="form-field">
            <label htmlFor="team-role">
              Role <span className="required-mark">*</span>
            </label>
            <input
              id="team-role"
              className="input"
              value={form.role}
              onChange={(event) => set("role", event.target.value)}
              maxLength={120}
              required
            />
            <FieldError message={fieldErrors.role} />
          </div>
          <div className="form-field form-field-full">
            <label htmlFor="team-bio">
              Bio <span className="optional-mark">optional</span>
            </label>
            <textarea
              id="team-bio"
              className="textarea"
              value={form.bio}
              onChange={(event) => set("bio", event.target.value)}
              maxLength={3000}
            />
            <FieldError message={fieldErrors.bio} />
          </div>
          <div className="form-field form-field-full">
            <ChipEditor
              idPrefix="team-skills"
              label="Skills"
              values={form.skills}
              onChange={(values) => set("skills", values)}
            />
            <FieldError message={fieldErrors.skills} />
          </div>
          <div className="form-field">
            <MediaField
              idPrefix="team-image"
              label="Portrait (optional)"
              mediaId={form.imageMediaId}
              previewUrl={form.imagePreviewUrl || null}
              onChange={(id, url) => {
                setForm((current) => ({
                  ...current,
                  imageMediaId: id,
                  imagePreviewUrl: url ?? "",
                }));
                clear();
              }}
            />
            <FieldError message={fieldErrors.imageMediaId} />
          </div>
          <div className="form-field">
            <label htmlFor="team-sort-order">Sort order</label>
            <input
              id="team-sort-order"
              className="input"
              type="number"
              min={0}
              max={100000}
              value={form.sortOrder}
              onChange={(event) => set("sortOrder", event.target.value)}
            />
            <FieldError message={fieldErrors.sortOrder} />
          </div>
          <div className="form-field">
            <label htmlFor="team-status">Status</label>
            <select
              id="team-status"
              className="select"
              value={form.status}
              onChange={(event) => set("status", event.target.value)}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
            <FieldError message={fieldErrors.status} />
          </div>
          <div className="form-field form-field-full">
            <SocialsEditor values={form.socials} onChange={(values) => set("socials", values)} />
            <FieldError message={fieldErrors.socials} />
          </div>
        </div>
      </section>

      <div className="editor-actions">
        <div className="admin-inline-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : teamId ? "Save changes" : "Create team member"}
          </button>
          <Link href="/admin/team" className="btn btn-secondary">
            Cancel
          </Link>
          {teamId && initial?.status === "published" ? (
            <Link href="/team" className="btn btn-ghost" target="_blank">
              View team page
            </Link>
          ) : null}
          {teamId && initial && initial.status !== "published" ? (
            <button type="button" className="btn btn-danger" onClick={() => setDeleteOpen(true)}>
              Delete member
            </button>
          ) : null}
        </div>
        <span className="small muted">
          {initial ? (
            <>
              <StatusBadge status={initial.status} /> Updated {formatDateTime(initial.updatedAt)}
            </>
          ) : (
            "New team member · saved as draft unless you choose otherwise"
          )}
        </span>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this team member?"
        confirmLabel="Delete member"
        danger
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          if (!teamId) return;
          await save<{ deleted: boolean }>(
            `/admin/team/${encodeURIComponent(teamId)}`,
            "DELETE",
            undefined,
            true,
          );
          router.push("/admin/team");
        }}
      >
        The profile is removed permanently. Published members must be unpublished or archived first.
      </ConfirmDialog>
    </form>
  );
}

export function TeamEditor({ teamId }: { teamId?: string }) {
  const query = useAdminQuery<TeamMember>(
    teamId ? `/admin/team/${encodeURIComponent(teamId)}` : null,
  );
  if (teamId && query.loading && !query.data) {
    return (
      <>
        <PageHead title="Edit team member" />
        <LoadingState label="Loading team member…" />
      </>
    );
  }
  if (teamId && query.error && !query.data) {
    return (
      <>
        <PageHead title="Edit team member" />
        <ErrorNotice message={query.error} onRetry={query.reload} />
        <Link href="/admin/team" className="text-link">
          Back to team
        </Link>
      </>
    );
  }
  const member = query.data ?? null;
  return (
    <>
      <PageHead
        title={member ? `Edit team member: ${member.name}` : "New team member"}
        description={
          member
            ? "Update the profile, skills, links and publication state."
            : "Add a team profile. It stays private until published."
        }
        actions={
          <Link href="/admin/team" className="btn btn-secondary btn-sm">
            Back to team
          </Link>
        }
      />
      <TeamFormFields key={member?.id ?? "new"} teamId={teamId ?? null} initial={member} />
    </>
  );
}
