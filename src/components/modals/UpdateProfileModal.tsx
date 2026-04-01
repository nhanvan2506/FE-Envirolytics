import { useState, useRef, useEffect } from "react";
import styles from "./UpdateProfileModal.module.css";
import X from "lucide-react/dist/esm/icons/x";
import Upload from "lucide-react/dist/esm/icons/upload";
import apiClient from "../../services/apiClient";
import { VIETNAM_PROVINCES } from "../../config/vietnam-province";
import { useUser } from "../../context/UserContext";

interface UpdateProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    region_id: number | null;
    avatar_url: string | null;
  };
  onUpdateSuccess: (updatedProfile: Record<string, unknown> | unknown) => void;
}

const UpdateProfileModal = ({
  isOpen,
  onClose,
  profile,
  onUpdateSuccess,
}: UpdateProfileModalProps) => {
  const { updateUser } = useUser();
  const [formData, setFormData] = useState({
    first_name: profile.first_name,
    last_name: profile.last_name,
    phone: profile.phone,
    region_id: profile.region_id,
  });

  const [avatar, setAvatar] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    profile.avatar_url,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync form data when profile changes
  useEffect(() => {
    setFormData({
      first_name: profile.first_name,
      last_name: profile.last_name,
      phone: profile.phone,
      region_id: profile.region_id,
    });
    setPreviewUrl(profile.avatar_url);
    setAvatar(null);
  }, [profile, isOpen]);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "region_id" ? (value ? parseInt(value, 10) : null) : value,
    }));
    setError(null);
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const validTypes = [
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp",
        "image/bmp",
        "image/tiff",
      ];
      if (!validTypes.includes(file.type)) {
        setError(
          "Invalid image format. Please upload JPEG, PNG, GIF, WebP, BMP, or TIFF.",
        );
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError("Image size must be less than 10MB.");
        return;
      }

      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
      setError(null);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatar(null);
    setPreviewUrl(profile.avatar_url);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validateForm = (): boolean => {
    if (!formData.first_name.trim()) {
      setError("First name is required.");
      return false;
    }

    if (!formData.last_name.trim()) {
      setError("Last name is required.");
      return false;
    }

    // Validate names contain only letters
    const nameRegex = /^[a-zA-Z\s'-]+$/;
    if (!nameRegex.test(formData.first_name)) {
      setError(
        "First name can only contain letters, spaces, hyphens, and apostrophes.",
      );
      return false;
    }

    if (!nameRegex.test(formData.last_name)) {
      setError(
        "Last name can only contain letters, spaces, hyphens, and apostrophes.",
      );
      return false;
    }

    if (formData.phone && !/^\+?[0-9\s\-()]+$/.test(formData.phone)) {
      setError("Invalid phone number format.");
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      // Step 1: Update profile information
      const profileResponse = await apiClient.patch("/auth/users/profile/", {
        first_name: formData.first_name,
        last_name: formData.last_name,
        phone: formData.phone,
        region_id: formData.region_id,
      });

      const profileData = profileResponse.data as Record<string, unknown>;
      let latestProfile = {
        ...profileData,
        avatar_url: (profileData.avatar_url as string) || profile.avatar_url,
      };

      // Update the global UserContext so Header and other components reflect changes

      // Step 2: Upload avatar if selected
      if (avatar) {
        const avatarFormData = new FormData();
        avatarFormData.append("avatar", avatar);

        const avatarResponse = await apiClient.patch(
          "/auth/users/me/avatar/",
          avatarFormData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
        );

        latestProfile = { ...latestProfile, ...(avatarResponse.data as Record<string, unknown>) };
      }
      updateUser(latestProfile);
      onUpdateSuccess(latestProfile);
      setSuccess(true);

      // Close modal after 1.5 seconds to show success message
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      let errorMessage = "Failed to update profile. Please try again.";

      if (err instanceof Error) {
        errorMessage = err.message;
      } else if (typeof err === "object" && err !== null) {
        const errorObj = err as Record<string, unknown>;
        if (errorObj.response && typeof errorObj.response === "object") {
          const responseObj = errorObj.response as Record<string, unknown>;
          if (responseObj.data && typeof responseObj.data === "object") {
            const dataObj = responseObj.data as Record<string, unknown>;
            errorMessage = String(
              dataObj.detail || dataObj.message || errorMessage,
            );
          }
        }
      }

      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Edit Profile</h2>
          <button
            className={styles.closeBtn}
            onClick={onClose}
            disabled={loading}
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Error Message */}
          {error && <div className={styles.errorMessage}>{error}</div>}

          {/* Success Message */}
          {success && (
            <div className={styles.successMessage}>
              Profile updated successfully!
            </div>
          )}

          {/* Avatar Section */}
          <div className={styles.avatarSection}>
            <label className={styles.avatarLabel}>Profile Picture</label>
            <div className={styles.avatarContainer}>
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Avatar preview"
                  className={styles.avatarPreview}
                />
              ) : (
                <div className={styles.avatarPlaceholder}>
                  <Upload size={32} />
                  <span>No image</span>
                </div>
              )}
            </div>

            <div className={styles.avatarButtonGroup}>
              <button
                type="button"
                className={styles.uploadBtn}
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                <Upload size={16} />
                <span>Change Picture</span>
              </button>
              {previewUrl && avatar && (
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={handleRemoveAvatar}
                  disabled={loading}
                >
                  Remove
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarSelect}
              className={styles.fileInput}
            />
          </div>

          {/* Form Fields */}
          <div className={styles.formGrid}>
            <div className={styles.formField}>
              <label htmlFor="first_name">First Name *</label>
              <input
                id="first_name"
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleInputChange}
                placeholder="Enter first name"
                disabled={loading}
                required
                maxLength={30}
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="last_name">Last Name *</label>
              <input
                id="last_name"
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleInputChange}
                placeholder="Enter last name"
                disabled={loading}
                required
                maxLength={50}
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="phone">Phone Number</label>
              <input
                id="phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="Enter phone number"
                disabled={loading}
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="region_id">Location</label>
              <select
                id="region_id"
                name="region_id"
                value={formData.region_id || ""}
                onChange={handleInputChange}
                disabled={loading}
              >
                <option value="">Select a location</option>
                {VIETNAM_PROVINCES.map((province) => (
                  <option key={province.code} value={province.code}>
                    {province.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className={styles.buttonGroup}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateProfileModal;
