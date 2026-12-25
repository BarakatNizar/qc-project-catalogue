"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { notify } from "@/components/notificationToaster";
import type { ProjectSupervisor } from "@/modules/project/types";
import { getProjectSupervisorsList } from "@/Interfaces/getters/project.getters";
import {
  createProjectSupervisorAction,
  deleteProjectSupervisorAction,
  updateProjectSupervisorAction,
} from "@/Interfaces/actions/projects.actions";
import { Language } from "@prisma/client";
import { t } from "@/shared/i18n/dictionary";
import { cn } from "@/lib/utils";

export interface ProjectSupervisorListSectionProps {
  lists?: ProjectSupervisor[];
  setter?: (supervisor: ProjectSupervisor | null) => void;
  viewOnly?: boolean;
  currentValue?: ProjectSupervisor | null;
  canCreate?: boolean;
  variant?: "card" | "inline";
  locale: Language;
}

export function ProjectSupervisorListSection({
  lists,
  setter,
  viewOnly = false,
  currentValue = null,
  canCreate = false,
  variant = "card",
  locale,
}: ProjectSupervisorListSectionProps) {
  const [supervisors, setSupervisors] = useState<ProjectSupervisor[]>(
    lists ?? [],
  );
  const [isLoading, setIsLoading] = useState<boolean>(
    !viewOnly && lists === undefined,
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  // Create dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Update dialog state
  const [editingSupervisor, setEditingSupervisor] =
    useState<ProjectSupervisor | null>(null);
  const [editName, setEditName] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete confirmation dialog state
  const [deletingSupervisor, setDeletingSupervisor] =
    useState<ProjectSupervisor | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (lists !== undefined) {
      setSupervisors(lists);
      setIsLoading(false);
      setLoadError(null);
    }
  }, [lists]);

  const fetchSupervisors = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      const result = await getProjectSupervisorsList();
      if ("error" in result) {
        setLoadError(result.error);
        notify.error(t(locale, "failedToLoadSupervisorsTitle"), result.error);
        return;
      }
      setSupervisors(result.data);
    } catch {
      const message = "Unexpected error while loading supervisors.";
      setLoadError(message);
      notify.error(t(locale, "failedToLoadSupervisorsTitle"), message);
    } finally {
      setIsLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    if (!viewOnly && lists === undefined) {
      void fetchSupervisors();
    }
  }, [viewOnly, lists, fetchSupervisors]);

  const handleSelectChange = (selectedId: string) => {
    if (viewOnly || !setter) return;
    if (!selectedId) {
      setter(null);
      return;
    }
    const found = supervisors.find((item) => item.id === selectedId) ?? null;
    setter(found);
  };

  // --- Create ---
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      notify.error(
        t(locale, "validationErrorTitle"),
        t(locale, "supervisorNameEmptyError"),
      );
      return;
    }

    setIsCreating(true);
    try {
      const result = await createProjectSupervisorAction({ name: trimmed });
      if ("error" in result) {
        notify.error(t(locale, "couldNotCreateSupervisorTitle"), result.error);
        return;
      }

      notify.success(
        t(locale, "supervisorCreatedTitle"),
        t(locale, "supervisorCreatedDesc").replace("{name}", trimmed),
      );
      setCreateOpen(false);
      setNewName("");

      if (lists === undefined) {
        await fetchSupervisors();
      } else {
        const created =
          "data" in result && result.data && typeof result.data === "object" && "id" in result.data
            ? (result.data as ProjectSupervisor)
            : { id: crypto.randomUUID(), name: trimmed };
        setSupervisors((prev) => [...prev, created]);
      }
    } catch {
      notify.error(
        t(locale, "couldNotCreateSupervisorTitle"),
        t(locale, "unexpectedSupervisorError"),
      );
    } finally {
      setIsCreating(false);
    }
  };

  // --- Update ---
  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupervisor) return;

    const trimmed = editName.trim();
    if (!trimmed) {
      notify.error(
        t(locale, "validationErrorTitle"),
        t(locale, "supervisorNameEmptyError"),
      );
      return;
    }

    setIsUpdating(true);
    try {
      const result = await updateProjectSupervisorAction({
        id: editingSupervisor.id,
        name: trimmed,
      });

      if ("error" in result) {
        notify.error(t(locale, "couldNotUpdateSupervisorTitle"), result.error);
        return;
      }

      setSupervisors((prev) =>
        prev.map((item) =>
          item.id === editingSupervisor.id ? { ...item, name: trimmed } : item,
        ),
      );

      if (currentValue?.id === editingSupervisor.id && setter) {
        setter({ ...editingSupervisor, name: trimmed });
      }

      notify.success(
        t(locale, "supervisorUpdatedTitle"),
        t(locale, "supervisorUpdatedDesc").replace("{name}", trimmed),
      );
      setEditingSupervisor(null);
    } catch {
      notify.error(
        t(locale, "couldNotUpdateSupervisorTitle"),
        t(locale, "unexpectedSupervisorError"),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  // --- Delete ---
  const handleConfirmDelete = async () => {
    if (!deletingSupervisor) return;

    setIsDeleting(true);
    try {
      const result = await deleteProjectSupervisorAction({
        id: deletingSupervisor.id,
      });

      if ("error" in result) {
        notify.error(t(locale, "couldNotDeleteSupervisorTitle"), result.error);
        return;
      }

      setSupervisors((prev) =>
        prev.filter((item) => item.id !== deletingSupervisor.id),
      );

      if (currentValue?.id === deletingSupervisor.id && setter) {
        setter(null);
      }

      notify.success(
        t(locale, "supervisorDeletedTitle"),
        t(locale, "supervisorDeletedDesc").replace(
          "{name}",
          deletingSupervisor.name,
        ),
      );
      setDeletingSupervisor(null);
    } catch {
      notify.error(
        t(locale, "couldNotDeleteSupervisorTitle"),
        t(locale, "unexpectedSupervisorError"),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (viewOnly) {
    if (currentValue) {
      return (
        <div className="inline-flex items-center gap-2 rounded-xl border border-border/70 bg-card px-3.5 py-2 text-sm font-medium">
          <UserRound className="size-4 text-primary" />
          <span>{currentValue.name}</span>
        </div>
      );
    }

    if (supervisors.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          {t(locale, "notSpecified")}
        </p>
      );
    }

    return (
      <div className="flex flex-wrap gap-2">
        {supervisors.map((supervisor) => (
          <span
            key={supervisor.id}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-card px-3 py-1.5 text-sm font-medium"
          >
            <UserRound className="size-3.5 text-primary" />
            {supervisor.name}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "w-full space-y-2.5",
        variant === "card" &&
          "max-w-xl rounded-2xl border border-border/70 bg-card p-4",
      )}
    >
      {variant === "card" && (
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserRound className="size-4 text-primary" />
            <label
              htmlFor="project-supervisor-select"
              className="text-sm font-bold"
            >
              {t(locale, "projectSupervisors")}
            </label>
          </div>

          {canCreate && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setNewName("");
                setCreateOpen(true);
              }}
              className="gap-1.5 rounded-xl"
            >
              <Plus className="size-4" />
              {t(locale, "addNewProjectSupervisor")}
            </Button>
          )}
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-11 items-center gap-2 rounded-xl border border-border/70 bg-background px-3.5 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>{t(locale, "loadingData")}</span>
        </div>
      ) : loadError ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
          <span className="truncate">{loadError}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void fetchSupervisors()}
          >
            {t(locale, "unexpectedErrorTryAgain")}
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <UserRound
              size={16}
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <select
              id="project-supervisor-select"
              value={currentValue?.id ?? ""}
              disabled={!setter || supervisors.length === 0}
              onChange={(e) => handleSelectChange(e.target.value)}
              className="min-h-11 w-full appearance-none rounded-xl border border-border bg-background pe-10 ps-10 text-base font-medium outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="">
                {supervisors.length === 0
                  ? t(locale, "noSupervisorsFound")
                  : t(locale, "allSupervisorsOption")}
              </option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.id} value={supervisor.id}>
                  {supervisor.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={16}
              className="pointer-events-none absolute end-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
          </div>

          {currentValue && setter && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t(locale, "remove")}
              onClick={() => setter(null)}
              className="size-11 shrink-0 rounded-xl"
            >
              <X className="size-4" />
            </Button>
          )}

          {canCreate && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t(locale, "addNewProjectSupervisor")}
              onClick={() => {
                setNewName("");
                setCreateOpen(true);
              }}
              className="size-11 shrink-0 rounded-xl"
            >
              <Plus className="size-4" />
            </Button>
          )}

          {canCreate && currentValue && (
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Edit ${currentValue.name}`}
                onClick={() => {
                  setEditingSupervisor(currentValue);
                  setEditName(currentValue.name);
                }}
                className="size-11 rounded-xl"
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={`Delete ${currentValue.name}`}
                onClick={() => setDeletingSupervisor(currentValue)}
                className="size-11 rounded-xl text-destructive hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit / Delete dialogs remain unchanged */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="p-5 pt-8 sm:max-w-xl">
          <form onSubmit={handleCreateSubmit}>
            <DialogHeader>
              <DialogTitle>{t(locale, "addNewProjectSupervisor")}</DialogTitle>
              <DialogDescription>
                {t(locale, "addNewProjectSupervisorLabel")}
              </DialogDescription>
            </DialogHeader>
            <div className="my-4 space-y-2">
              <label htmlFor="new-supervisor-name" className="text-sm font-medium">
                {t(locale, "supervisorName")}
              </label>
              <input
                id="new-supervisor-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t(locale, "supervisorNamePlaceholder")}
                autoFocus
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={isCreating} onClick={() => setCreateOpen(false)}>
                {t(locale, "cancel")}
              </Button>
              <Button type="submit" disabled={isCreating || !newName.trim()} className="gap-1.5">
                {isCreating && <Loader2 className="size-4 animate-spin" />}
                {t(locale, "create")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editingSupervisor)}
        onOpenChange={(open) => {
          if (!open) setEditingSupervisor(null);
        }}
      >
        <DialogContent className="p-5 pt-8 sm:max-w-xl">
          <form onSubmit={handleUpdateSubmit}>
            <DialogHeader>
              <DialogTitle>{t(locale, "editProjectSupervisor")}</DialogTitle>
              <DialogDescription>{t(locale, "editProjectSupervisorLabel")}</DialogDescription>
            </DialogHeader>
            <div className="my-4 space-y-2">
              <label htmlFor="edit-supervisor-name" className="text-sm font-medium">
                {t(locale, "supervisorName")}
              </label>
              <input
                id="edit-supervisor-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                autoFocus
                className="flex h-10 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={isUpdating} onClick={() => setEditingSupervisor(null)}>
                {t(locale, "cancel")}
              </Button>
              <Button type="submit" disabled={isUpdating || !editName.trim()} className="gap-1.5">
                {isUpdating && <Loader2 className="size-4 animate-spin" />}
                {t(locale, "saveChanges")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deletingSupervisor)}
        onOpenChange={(open) => {
          if (!open) setDeletingSupervisor(null);
        }}
      >
        <DialogContent className="p-5 pt-8 sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{t(locale, "deleteProjectSupervisor")}</DialogTitle>
            <DialogDescription>
              {t(locale, "deleteProjectSupervisorLabel")}{" "}
              <span className="font-semibold text-foreground">{deletingSupervisor?.name}</span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isDeleting} onClick={() => setDeletingSupervisor(null)}>
              {t(locale, "cancel")}
            </Button>
            <Button type="button" variant="destructive" disabled={isDeleting} onClick={() => void handleConfirmDelete()} className="gap-1.5">
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              {t(locale, "delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ProjectSupervisorListSection;