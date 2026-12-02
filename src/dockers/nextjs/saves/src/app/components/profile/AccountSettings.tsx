"use client";

import { useEffect, useState } from "react";
import type { ChangeEvent, ComponentProps } from "react";
import ProfileImage from "./ProfileImage";
import {
  PRONOUN_OPTIONS,
  getMyTitles,
  updateMyProfile,
  uploadProfilePicture,
  updateUserSchema,
  type PronounType,
  type PokerCardTheme,
  type UserTitleDto,
  type UpdateUserRequest,
  type UserProfileUpdateFields,
  type UserProfileResponse,
} from "../../../lib/profile-api";
import { useLanguage } from "../language/LanguageProvider";
import { useRouter } from "next/navigation";

type AccountSettingsProps = {
  profile: UserProfileResponse;
  onSaved: (profile: UserProfileResponse) => void;
};

type ProfileDraft = {
  displayName: string;
  pronoun: PronounType | "";
  activeTitleId: string;
  cardTheme: PokerCardTheme;
  signature: string;
  newPassword: string;
  confirmPassword: string;
};

/*
 * Derive the submit event type directly from
 * React's <form> component.
 */
type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>;

function createDraft(profile: UserProfileResponse): ProfileDraft {
  return {
    displayName: profile.user_profile?.displayName ?? "",
    pronoun: profile.user_profile?.pronoun ?? "",
    activeTitleId: profile.user_profile?.activeTitleId ?? "",
    cardTheme: profile.user_profile?.cardTheme ?? "standard",
    signature: profile.user_profile?.signature ?? "",
    newPassword: "",
    confirmPassword: "",
  };
}

export default function AccountSettings({
  profile,
  onSaved,
}: AccountSettingsProps) {
  const router = useRouter();
  const { dictionary } = useLanguage();

  const [draft, setDraft] = useState<ProfileDraft>(() =>
    createDraft(profile),
  );
  const [userTitles, setUserTitles] = useState<UserTitleDto[]>([]);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const isBusy = isSaving || isUploading;

  const hasAdminRole = ["admin", "sysadmin", "system_admin"].includes(
    profile.role?.toLowerCase() ?? "",
  );
  const [isAdmin, setIsAdmin] = useState<boolean>(hasAdminRole);

  /*
   * When ProfilePage receives new information from
   * the API, copy those values into the editable draft.
   */
  useEffect(() => {
    setDraft(createDraft(profile));
  }, [profile]);

  /*
   * Fetch all unlocked titles for the current user.
   */
  useEffect(() => {
    const controller = new AbortController();

    async function loadTitles() {
      try {
        const titles = await getMyTitles(controller.signal);
        setUserTitles(Array.isArray(titles) ? titles : []);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          console.error("Failed to fetch user titles:", error);
        }
      }
    }

    loadTitles();

    return () => {
      controller.abort();
    };
  }, []);

  /*
   * Check whether the current user has admin privileges.
   * /api/auth/admin/check returns an empty body with a 2xx status on success,
   * or a failed status (e.g., 401/403) if validation fails.
   */
  useEffect(() => {
    if (hasAdminRole) {
      setIsAdmin(true);
      return;
    }

    const controller = new AbortController();

    async function checkAdminStatus() {
      try {
        const response = await fetch("/api/auth/admin/check", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        setIsAdmin(response.ok);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setIsAdmin(false);
        }
      }
    }

    checkAdminStatus();

    return () => {
      controller.abort();
    };
  }, [hasAdminRole]);

  const handleSubmit: FormSubmitHandler = async (event) => {
    event.preventDefault();

    if (isBusy) {
      return;
    }

    // 1. Check password confirmation if user typed in either password field
    const isUpdatingPassword =
      draft.newPassword.length > 0 || draft.confirmPassword.length > 0;

    if (isUpdatingPassword && draft.newPassword !== draft.confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      return;
    }

    const displayName = draft.displayName.trim();
    const signature = draft.signature.trim();

    /*
     * 2. Compare the draft with the original profile.
     * Only include properties that actually changed.
     */
    const originalDraft = createDraft(profile);
    const profileChanges: UserProfileUpdateFields = {};

    if (displayName !== originalDraft.displayName.trim()) {
      profileChanges.displayName = displayName || null;
    }

    if (draft.pronoun !== originalDraft.pronoun) {
      profileChanges.pronoun = draft.pronoun || null;
    }

    if (draft.activeTitleId !== originalDraft.activeTitleId) {
      profileChanges.activeTitleId = draft.activeTitleId || null;
    }

    if (draft.cardTheme !== originalDraft.cardTheme) {
      profileChanges.cardTheme = draft.cardTheme;
    }

    if (signature !== originalDraft.signature.trim()) {
      profileChanges.signature = signature || null;
    }

    const requestBody: UpdateUserRequest = {};

    if (Object.keys(profileChanges).length > 0) {
      requestBody.user_profile = profileChanges;
    }

    if (isUpdatingPassword) {
      requestBody.password = draft.newPassword;
    }

    if (!requestBody.password && !requestBody.user_profile) {
      setIsError(false);
      setMessage("No changes to save.");
      return;
    }

    // 3. Perform Frontend Zod Validation before calling the backend
    const validationResult = updateUserSchema.safeParse(requestBody);
    if (!validationResult.success) {
      const errorMessages = validationResult.error.issues
        .map((issue) => issue.message)
        .join(" ");
      setIsError(true);
      setMessage(errorMessages || "Invalid input.");
      return;
    }

    setIsSaving(true);
    setIsError(false);
    setMessage("");

    try {
      if (process.env.NODE_ENV === "development") {
        console.log("Profile update request:", validationResult.data);
      }

      const updatedProfile = await updateMyProfile(validationResult.data);
      onSaved(updatedProfile);

      setDraft((current) => ({
        ...current,
        newPassword: "",
        confirmPassword: "",
      }));

      setIsError(false);
      setMessage("Changes saved successfully.");
    } catch (error) {
      console.error("Profile update failed:", error);
      setIsError(true);
      setMessage(
        error instanceof Error ? error.message : "Unable to save changes.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  async function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file || isBusy) {
      return;
    }

    const acceptedImageTypes = ["image/png", "image/jpeg"];
    if (!acceptedImageTypes.includes(file.type)) {
      setIsError(true);
      setMessage("Please select a PNG, JPEG or JPG image.");
      input.value = "";
      return;
    }

    const maximumFileSize = 5 * 1024 * 1024;
    if (file.size > maximumFileSize) {
      setIsError(true);
      setMessage("Profile picture must be smaller than 5 MB.");
      input.value = "";
      return;
    }

    setIsUploading(true);
    setIsError(false);
    setMessage("");

    try {
      const updatedProfile = await uploadProfilePicture(file);
      onSaved(updatedProfile);
      setIsError(false);
      setMessage("Profile picture updated successfully.");
    } catch (error) {
      console.error("Profile picture upload failed:", error);
      setIsError(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to upload profile picture.",
      );
    } finally {
      setIsUploading(false);
      input.value = "";
    }
  }

  return (
    <section className="content active">
      <form className="blogbox profile-card" onSubmit={handleSubmit}>
        <div className="profile-image-editor">
          <ProfileImage
            className="large-profile-image"
            imageUrl={profile.user_profile?.avatarUrl}
          />

          <label
            htmlFor="profile-picture"
            className="profile-image-upload-button"
            title="Change profile picture"
            aria-disabled={isBusy}
          >
            <span aria-hidden="true">{isUploading ? "…" : "⚙"}</span>

            <span className="sr-only">
              {isUploading
                ? "Uploading profile picture"
                : "Change profile picture"}
            </span>

            <input
              id="profile-picture"
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              className="sr-only"
              disabled={isBusy}
              onChange={handleImageChange}
            />
          </label>
        </div>

        <div className="profile-details settings-details">
          <div className="settings-grid">
            <div>
              {dictionary.profile.id}: {profile.tagId}
            </div>

            <label>
              {dictionary.profile.displayName}:{" "}
              <input
                type="text"
                value={draft.displayName}
                maxLength={100}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    displayName: event.target.value,
                  }));
                  setMessage("");
                }}
              />
            </label>

            <label>
              {dictionary.profile.pronoun}:{" "}
              <select
                value={draft.pronoun}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    pronoun: event.target.value as PronounType | "",
                  }));
                  setMessage("");
                }}
              >
                <option value="">Select pronoun</option>
                {PRONOUN_OPTIONS.map((pronoun) => (
                  <option key={pronoun} value={pronoun}>
                    {pronoun}
                  </option>
                ))}
              </select>
            </label>

            <label>
              {dictionary.profile.title}:{" "}
              <select
                value={draft.activeTitleId}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    activeTitleId: event.target.value,
                  }));
                  setMessage("");
                }}
              >
                <option value="">No active title</option>
                {userTitles.map((title) => (
                  <option key={title.titleId} value={title.titleId}>
                    {title.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Poker Card Theme:{" "}
              <select
                value={draft.cardTheme}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    cardTheme: event.target.value as PokerCardTheme,
                  }));
                  setMessage("");
                }}
              >
                <option value="standard">Standard</option>
                <option value="Nasturzia">Nasturzia</option>
              </select>
            </label>

            <div>
              {dictionary.profile.email}: {profile.email}
            </div>

            <label>
              New Password:{" "}
              <input
                type="password"
                value={draft.newPassword}
                maxLength={200}
                autoComplete="new-password"
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    newPassword: event.target.value,
                  }));
                  setMessage("");
                }}
              />
            </label>

            <label>
              Confirm New Password:{" "}
              <input
                type="password"
                value={draft.confirmPassword}
                maxLength={200}
                autoComplete="new-password"
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    confirmPassword: event.target.value,
                  }));
                  setMessage("");
                }}
              />
            </label>
          </div>

          <br />
          <hr />
          <br />

          <label className="signature-field">
            {dictionary.profile.signature}:{" "}
            <input
              type="text"
              value={draft.signature}
              maxLength={100}
              disabled={isBusy}
              onChange={(event) => {
                setDraft((current) => ({
                  ...current,
                  signature: event.target.value,
                }));
                setMessage("");
              }}
            />
          </label>

          <div className="save-row">
            <span aria-live="polite" role={isError ? "alert" : "status"}>
              {message}
            </span>

            <button type="submit" className="red-button" disabled={isBusy}>
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>

          {/* API Management navigation button below everything */}
          <div className="save-row">
            <span />
            <button
              type="button"
              className="red-button"
              disabled={isBusy}
              onClick={() => router.push("/api_management")}
            >
              API Management
            </button>
          </div>

          {/* System Admin navigation button (visible only to admins) */}
          {isAdmin && (
            <div className="save-row">
              <span />
              <button
                type="button"
                className="red-button"
                disabled={isBusy}
                onClick={() => router.push("/admin")}
              >
                System Admin
              </button>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
