"use client";

import {
  useEffect,
  useState,
} from "react";

import type {
  ChangeEvent,
  ComponentProps,
} from "react";

import ProfileImage from "./ProfileImage";

import {
  PRONOUN_OPTIONS,
  getMyTitles,
  updateMyProfile,
  uploadProfilePicture,
  type PronounType,
  type PokerCardTheme,
  type UserTitleDto,
  // type UpdateUserProfileRequest,
  type UserProfileUpdateFields,
  type UserProfileResponse,
} from "../../../lib/profile-api";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

type AccountSettingsProps = {
  profile: UserProfileResponse;

  onSaved: (
    profile: UserProfileResponse,
  ) => void;
};

type ProfileDraft = {
  displayName: string;
  pronoun: PronounType | "";
  activeTitleId: string;
  cardTheme: PokerCardTheme;
  signature: string;
};

/*
 * Derive the submit event type directly from
 * React's <form> component.
 */
type FormSubmitHandler = NonNullable<
  ComponentProps<"form">["onSubmit"]
>;

function createDraft(
  profile: UserProfileResponse,
): ProfileDraft {
  return {
    displayName:
      profile.user_profile?.displayName ?? "",

    pronoun:
      profile.user_profile?.pronoun ?? "",

    activeTitleId:
      profile.user_profile?.activeTitleId ?? "",

    cardTheme:
      profile.user_profile?.cardTheme ?? "standard",

    signature:
      profile.user_profile?.signature ?? "",
  };
}

export default function AccountSettings({
  profile,
  onSaved,
}: AccountSettingsProps) {
  const router = useRouter();

  const t = useTranslations();

  const [draft, setDraft] = useState<ProfileDraft>(() =>
    createDraft(profile),
  );

  const [userTitles, setUserTitles] = useState<UserTitleDto[]>([]);
  const [message, setMessage] = useState("");
  const [isMessageError, setIsMessageError] = useState(false);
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
        cache: "no-store", // Prevent browser from caching a previous 401/403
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

    const displayName = draft.displayName.trim();
    const signature = draft.signature.trim();

    if (displayName.length > 100) {
      setMessage(t("profile.displayNameTooLong"));
      setIsMessageError(true);
      return;
    }

    if (signature.length > 100) {
      setMessage(t("profile.signatureTooLong"));
      setIsMessageError(true);
      return;
    }

    /*
     * Compare the draft with the original profile.
     * Only send properties that actually changed.
     */
    const originalDraft = createDraft(profile);
    const requestBody: UserProfileUpdateFields = {};

    if (displayName !== originalDraft.displayName.trim()) {
      requestBody.displayName = displayName || null;
    }

    if (draft.pronoun !== originalDraft.pronoun) {
      requestBody.pronoun = draft.pronoun || null;
    }

    if (draft.activeTitleId !== originalDraft.activeTitleId) {
      requestBody.activeTitleId = draft.activeTitleId || null;
    }

    if (draft.cardTheme !== originalDraft.cardTheme) {
      requestBody.cardTheme = draft.cardTheme;
    }

    if (signature !== originalDraft.signature.trim()) {
      requestBody.signature = signature || null;
    }

    if (Object.keys(requestBody).length === 0) {
      setMessage(t("profile.noChangesToSave"));
      setIsMessageError(false);
      return;
    }

    setIsSaving(true);
    setMessage("");
    setIsMessageError(false);

    try {
      if (process.env.NODE_ENV === "development") {
        console.log("Profile update request:", requestBody);
      }

      const updatedProfile = await updateMyProfile(requestBody);

      onSaved(updatedProfile);
      setMessage(t("profile.changesSaved"));
    } catch (error) {
      console.error("Profile update failed:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : t("profile.unableSaveChanges"),
      );
      setIsMessageError(true);
    } finally {
      setIsSaving(false);
    }
  };

  async function handleImageChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file || isBusy) {
      return;
    }

    const acceptedImageTypes = ["image/png", "image/jpeg"];

    if (!acceptedImageTypes.includes(file.type)) {
      setMessage(t("profile.selectValidProfilePicture"));
      setIsMessageError(true);
      input.value = "";
      return;
    }

    const maximumFileSize = 5 * 1024 * 1024;

    if (file.size > maximumFileSize) {
      setMessage(t("profile.profilePictureTooLarge"));
      setIsMessageError(true);
      input.value = "";
      return;
    }

    setIsUploading(true);
    setMessage("");
    setIsMessageError(false);

    try {
      const updatedProfile = await uploadProfilePicture(file);

      onSaved(updatedProfile);
      setMessage(t("profile.profilePictureUpdated"));
    } catch (error) {
      console.error("Profile picture upload failed:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : t("profile.unableUploadProfilePicture"),
      );
      setIsMessageError(true);
    } finally {
      setIsUploading(false);
      input.value = "";
    }
  }

  return (
    <section className="content active">
      <form
        className="blogbox profile-card"
        onSubmit={handleSubmit}
      >
        <div className="profile-image-editor">
          <ProfileImage
            className="large-profile-image"
            imageUrl={profile.user_profile?.avatarUrl}
          />

          <label
            htmlFor="profile-picture"
            className="profile-image-upload-button"
            title={t("profile.changeProfilePicture")}
            aria-disabled={isBusy}
          >
            <span aria-hidden="true">
              {isUploading ? "…" : "⚙"}
            </span>

            <span className="sr-only">
              {isUploading
                ? t("profile.uploadingProfilePicture")
                : t("profile.changeProfilePicture")}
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
              {t("profile.id")}: {profile.tagId}
            </div>

            <label>
              {t("profile.displayName")}:{" "}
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
                  setIsMessageError(false);
                }}
              />
            </label>

            <label>
              {t("profile.pronoun")}:{" "}
              <select
                value={draft.pronoun}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    pronoun: event.target.value as
                      | PronounType
                      | "",
                  }));
                  setMessage("");
                  setIsMessageError(false);
                }}
              >
                <option value="">{t("profile.selectPronoun")}</option>
                {PRONOUN_OPTIONS.map((pronoun) => (
                  <option key={pronoun} value={pronoun}>
                    {t(
                      pronoun === "he/him"
                        ? "profile.pronounHeHim"
                        : pronoun === "she/her"
                          ? "profile.pronounSheHer"
                          : pronoun === "they/them"
                            ? "profile.pronounTheyThem"
                            : "profile.pronounPreferNotToSay",
                    )}
                  </option>
                ))}
              </select>
            </label>

            <label>
              {t("profile.title")}:{" "}
              <select
                value={draft.activeTitleId}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    activeTitleId: event.target.value,
                  }));
                  setMessage("");
                  setIsMessageError(false);
                }}
              >
                <option value="">{t("profile.noActiveTitle")}</option>
                {userTitles.map((title) => (
                  <option key={title.titleId} value={title.titleId}>
                    {title.name}
                  </option>
                ))}
              </select>
            </label>

            <label>
              {t("profile.pokerCardTheme")}:{" "}
              <select
                value={draft.cardTheme}
                disabled={isBusy}
                onChange={(event) => {
                  setDraft((current) => ({
                    ...current,
                    cardTheme:
                      event.target.value as PokerCardTheme,
                  }));
                  setMessage("");
                  setIsMessageError(false);
                }}
              >
                <option value="standard">
                  {t("profile.standardCardTheme")}
                </option>
                <option value="Nasturzia">
                  {t("profile.nasturziaCardTheme")}
                </option>
              </select>
            </label>

            <div>
              {t("profile.email")}: {profile.email}
            </div>
          </div>

          <br />
          <hr />
          <br />

          <label className="signature-field">
            {t("profile.signature")}:{" "}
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
                setIsMessageError(false);
              }}
            />
          </label>

          <div className="save-row">
            <span
              aria-live="polite"
              role={
                isMessageError ? "alert" : "status"
              }
            >
              {message}
            </span>

            <button
              type="submit"
              className="red-button"
              disabled={isBusy}
            >
              {isSaving ? t("profile.saving") : t("common.save")}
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
              {t("profile.apiManagement")}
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
                {t("profile.systemAdmin")}
              </button>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
