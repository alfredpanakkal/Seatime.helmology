import React, { useState, useEffect } from "react";
import { Profile } from "../types";
import { User, Anchor, Shield, X, Save } from "lucide-react";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (id: number, data: Omit<Profile, "id">) => void;
  onDelete: (id: number) => void;
  editingProfile: Profile | null;
  profilesCount: number;
}

export default function ProfileModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  editingProfile,
  profilesCount,
}: ProfileModalProps) {
  const [name, setName] = useState("");
  const [rank, setRank] = useState("");
  const [vessel, setVessel] = useState("");

  useEffect(() => {
    if (editingProfile) {
      setName(editingProfile.name);
      setRank(editingProfile.rank || "");
      setVessel(editingProfile.vessel || "");
    }
  }, [editingProfile]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProfile) return;
    onSave(editingProfile.id, { name, rank, vessel });
  };

  return (
    <div className="modal-overlay fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-app bg-surface text-app"
      >
        <header className="flex items-center justify-between border-b border-app bg-recessed px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-app bg-surface text-[var(--app-primary)]">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 id="profile-modal-title" className="text-sm font-semibold text-app">
                Edit profile
              </h2>
              <p className="text-xs text-muted-app">Update personal details</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile editor"
            className="btn-secondary min-w-11 px-2"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5 overflow-y-auto p-5">
          <div>
            <label htmlFor="profile-name" className="form-label">
              Full name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-app" />
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="form-control form-control-icon font-medium"
                placeholder="Enter full name"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-rank" className="form-label">
                Current rank
              </label>
              <div className="relative">
                <Shield className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-app" />
                <input
                  id="profile-rank"
                  type="text"
                  value={rank}
                  onChange={(e) => setRank(e.target.value)}
                  className="form-control form-control-icon font-medium"
                  placeholder="Enter rank"
                />
              </div>
            </div>
            <div>
              <label htmlFor="profile-vessel" className="form-label">
                Current vessel
              </label>
              <div className="relative">
                <Anchor className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-app" />
                <input
                  id="profile-vessel"
                  type="text"
                  value={vessel}
                  onChange={(e) => setVessel(e.target.value)}
                  className="form-control form-control-icon font-medium"
                  placeholder="Enter vessel name"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 pt-1">
            <button type="submit" className="btn-primary-cta w-full">
              <Save className="h-4 w-4" />
              <span>Save profile</span>
            </button>
            {profilesCount > 1 && editingProfile && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      "Are you sure you want to delete this profile? This action cannot be undone.",
                    )
                  ) {
                    onDelete(editingProfile.id);
                  }
                }}
                className="min-h-11 w-full rounded-xl border border-rose-300 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-500/15"
              >
                Delete profile
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
