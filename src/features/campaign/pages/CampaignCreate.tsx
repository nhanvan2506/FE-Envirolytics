import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./CampaignCreate.module.css";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import type { Dayjs } from "dayjs";

dayjs.extend(customParseFormat);

interface CampaignFormData {
  title: string;
  description: string;
  location: string;
  category: string;
  startDate: Dayjs | null;
  endDate: Dayjs | null;
  objective: string;
  targetAudience: string;
  files: File[];
}

interface FilePreview {
  file: File;
  preview: string;
  size: string;
}

const CampaignCreate: React.FC = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<CampaignFormData>({
    title: "",
    description: "",
    location: "Ho Chi Minh City",
    category: "Community Support",
    startDate: null,
    endDate: null,
    objective: "",
    targetAudience: "",
    files: [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filePreviews, setFilePreviews] = useState<FilePreview[]>([]);

  const handleInputChange = (
    field: keyof CampaignFormData,
    value: string | number,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const handleDateChange = (
    field: "startDate" | "endDate",
    date: Dayjs | null,
  ) => {
    setFormData((prev) => ({
      ...prev,
      [field]: date,
    }));
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const maxFileSize = 50 * 1024 * 1024; // 50MB
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    const newPreviews: FilePreview[] = [];
    const validFiles: File[] = [];

    selectedFiles.forEach((file) => {
      if (file.size > maxFileSize) {
        setErrors((prev) => ({
          ...prev,
          files: `File "${file.name}" is too large. Maximum size is 50MB.`,
        }));
        return;
      }

      if (!allowedTypes.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          files: `File type "${file.type}" is not allowed. Please use images, PDF, or document files.`,
        }));
        return;
      }

      validFiles.push(file);

      if (file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (event) => {
          setFilePreviews((prev) => [
            ...prev,
            {
              file,
              preview: (event.target?.result as string) || "",
              size: formatFileSize(file.size),
            },
          ]);
        };
        reader.readAsDataURL(file);
      } else {
        newPreviews.push({
          file,
          preview: "",
          size: formatFileSize(file.size),
        });
      }
    });

    if (validFiles.length > 0) {
      setFormData((prev) => ({
        ...prev,
        files: [...prev.files, ...validFiles],
      }));
      if (newPreviews.length > 0) {
        setFilePreviews((prev) => [...prev, ...newPreviews]);
      }
      if (errors.files) {
        setErrors((prev) => {
          const newErrors = { ...prev };
          delete newErrors.files;
          return newErrors;
        });
      }
    }

    // Reset input
    e.target.value = "";
  };

  const handleRemoveFile = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
    }));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Campaign title is required";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (!formData.objective.trim()) {
      newErrors.objective = "Campaign objective is required";
    }

    if (!formData.targetAudience.trim()) {
      newErrors.targetAudience = "Target audience is required";
    }

    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
    }

    if (!formData.endDate) {
      newErrors.endDate = "End date is required";
    }

    if (formData.startDate && formData.endDate) {
      if (formData.endDate.isBefore(formData.startDate)) {
        newErrors.endDate = "End date must be after start date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // TODO: Submit form data to API
      console.log("Campaign Data:", {
        ...formData,
        startDate: formData.startDate?.format("DD/MM/YYYY"),
        endDate: formData.endDate?.format("DD/MM/YYYY"),
        files: formData.files.map((f) => ({
          name: f.name,
          size: f.size,
          type: f.type,
        })),
      });

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Navigate back to campaign list
      navigate("/campaign");
    } catch (error) {
      console.error("Error creating campaign:", error);
      setErrors((prev) => ({
        ...prev,
        submit: "Failed to create campaign. Please try again.",
      }));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    navigate("/campaign");
  };

  const handleBack = () => {
    navigate("/campaign");
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <div className={styles["campaignCreateContainer"]}>
        <div className={styles["createMain"]}>
          {/* Header */}
          <div className={styles["createHeader"]}>
            <button className={styles["backBtn"]} onClick={handleBack}>
              <ArrowBackIcon sx={{ fontSize: 20 }} />
              <span>Back</span>
            </button>
            <h1 className={styles["headerTitle"]}>Create New Campaign</h1>
          </div>

          {/* Form Card */}
          <div className={styles["formCard"]}>
            <form onSubmit={handleSubmit}>
              {/* Campaign Information Section */}
              <div className={styles["formSection"]}>
                <h2 className={styles["sectionTitle"]}>Campaign Information</h2>

                {/* Campaign Title */}
                <div className={styles["formGroup"]}>
                  <label htmlFor="title" className={styles["formLabel"]}>
                    Campaign Title *
                  </label>
                  <input
                    type="text"
                    id="title"
                    className={`${styles["formInput"]} ${
                      errors.title ? styles["inputError"] : ""
                    }`}
                    placeholder="Enter campaign title"
                    value={formData.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                  />
                  {errors.title && (
                    <span className={styles["errorMessage"]}>
                      {errors.title}
                    </span>
                  )}
                </div>

                {/* Description */}
                <div className={styles["formGroup"]}>
                  <label htmlFor="description" className={styles["formLabel"]}>
                    Description *
                  </label>
                  <textarea
                    id="description"
                    className={`${styles["formTextarea"]} ${
                      errors.description ? styles["inputError"] : ""
                    }`}
                    placeholder="Enter campaign description"
                    rows={5}
                    value={formData.description}
                    onChange={(e) =>
                      handleInputChange("description", e.target.value)
                    }
                  />
                  {errors.description && (
                    <span className={styles["errorMessage"]}>
                      {errors.description}
                    </span>
                  )}
                </div>

                {/* Location and Category Row */}
                <div className={styles["formRow"]}>
                  <div className={styles["formGroup"]}>
                    <label htmlFor="location" className={styles["formLabel"]}>
                      Location
                    </label>
                    <select
                      id="location"
                      className={styles["formSelect"]}
                      value={formData.location}
                      onChange={(e) =>
                        handleInputChange("location", e.target.value)
                      }
                    >
                      <option>Ho Chi Minh City</option>
                      <option>Da Nang</option>
                      <option>Ha Noi</option>
                      <option>Can Tho</option>
                      <option>Hai Phong</option>
                    </select>
                  </div>

                  <div className={styles["formGroup"]}>
                    <label htmlFor="category" className={styles["formLabel"]}>
                      Category
                    </label>
                    <select
                      id="category"
                      className={styles["formSelect"]}
                      value={formData.category}
                      onChange={(e) =>
                        handleInputChange("category", e.target.value)
                      }
                    >
                      <option>Community Support</option>
                      <option>Charity</option>
                      <option>Environment</option>
                      <option>Education</option>
                      <option>Healthcare</option>
                    </select>
                  </div>
                </div>

                {/* Start and End Dates */}
                <div className={styles["formRow"]}>
                  <div className={styles["formGroup"]}>
                    <label htmlFor="startDate" className={styles["formLabel"]}>
                      Start Date *
                    </label>
                    <DatePicker
                      value={formData.startDate}
                      onChange={(date) => handleDateChange("startDate", date)}
                      slotProps={{
                        textField: {
                          placeholder: "DD/MM/YYYY",
                          className: `${styles["formDateInput"]} ${
                            errors.startDate ? styles["inputError"] : ""
                          }`,
                        },
                      }}
                    />
                    {errors.startDate && (
                      <span className={styles["errorMessage"]}>
                        {errors.startDate}
                      </span>
                    )}
                  </div>

                  <div className={styles["formGroup"]}>
                    <label htmlFor="endDate" className={styles["formLabel"]}>
                      End Date *
                    </label>
                    <DatePicker
                      value={formData.endDate}
                      onChange={(date) => handleDateChange("endDate", date)}
                      slotProps={{
                        textField: {
                          placeholder: "DD/MM/YYYY",
                          className: `${styles["formDateInput"]} ${
                            errors.endDate ? styles["inputError"] : ""
                          }`,
                        },
                      }}
                    />
                    {errors.endDate && (
                      <span className={styles["errorMessage"]}>
                        {errors.endDate}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Campaign Goals Section */}
              <div className={styles["formSection"]}>
                <h2 className={styles["sectionTitle"]}>Campaign Goals</h2>

                {/* Objective */}
                <div className={styles["formGroup"]}>
                  <label htmlFor="objective" className={styles["formLabel"]}>
                    Campaign Objective *
                  </label>
                  <textarea
                    id="objective"
                    className={`${styles["formTextarea"]} ${
                      errors.objective ? styles["inputError"] : ""
                    }`}
                    placeholder="Describe the main objective of this campaign"
                    rows={4}
                    value={formData.objective}
                    onChange={(e) =>
                      handleInputChange("objective", e.target.value)
                    }
                  />
                  {errors.objective && (
                    <span className={styles["errorMessage"]}>
                      {errors.objective}
                    </span>
                  )}
                </div>

                {/* Target Audience */}
                <div className={styles["formGroup"]}>
                  <label
                    htmlFor="targetAudience"
                    className={styles["formLabel"]}
                  >
                    Target Audience *
                  </label>
                  <textarea
                    id="targetAudience"
                    className={`${styles["formTextarea"]} ${
                      errors.targetAudience ? styles["inputError"] : ""
                    }`}
                    placeholder="Describe the target audience for this campaign"
                    rows={4}
                    value={formData.targetAudience}
                    onChange={(e) =>
                      handleInputChange("targetAudience", e.target.value)
                    }
                  />
                  {errors.targetAudience && (
                    <span className={styles["errorMessage"]}>
                      {errors.targetAudience}
                    </span>
                  )}
                </div>
              </div>

              {/* Attachments Section */}
              <div className={styles["formSection"]}>
                <h2 className={styles["sectionTitle"]}>Attachments</h2>

                {/* File Upload Input */}
                <div className={styles["formGroup"]}>
                  <label htmlFor="fileInput" className={styles["formLabel"]}>
                    Upload Files
                  </label>
                  <div className={styles["fileUploadWrapper"]}>
                    <input
                      type="file"
                      id="fileInput"
                      multiple
                      className={styles["fileInput"]}
                      onChange={handleFileSelect}
                      accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xls,.xlsx"
                    />
                    <label
                      htmlFor="fileInput"
                      className={styles["fileUploadLabel"]}
                    >
                      <span className={styles["uploadIcon"]}>📎</span>
                      <span className={styles["uploadText"]}>
                        Click to select files or drag and drop
                      </span>
                      <span className={styles["uploadHint"]}>
                        Supported: JPG, PNG, GIF, PDF, DOC, XLS (max 50MB each)
                      </span>
                    </label>
                  </div>
                  {errors.files && (
                    <span className={styles["errorMessage"]}>
                      {errors.files}
                    </span>
                  )}
                </div>

                {/* File Previews */}
                {filePreviews.length > 0 && (
                  <div className={styles["filePreviewsContainer"]}>
                    <h3 className={styles["previewTitle"]}>
                      Files ({filePreviews.length})
                    </h3>
                    <div className={styles["filePreviewsGrid"]}>
                      {filePreviews.map((filePreview, index) => (
                        <div key={index} className={styles["filePreviewItem"]}>
                          {filePreview.preview ? (
                            <img
                              src={filePreview.preview}
                              alt={filePreview.file.name}
                              className={styles["filePreviewImage"]}
                            />
                          ) : (
                            <div className={styles["filePreviewPlaceholder"]}>
                              <span className={styles["fileIcon"]}>📄</span>
                            </div>
                          )}
                          <div className={styles["filePreviewInfo"]}>
                            <p className={styles["fileName"]}>
                              {filePreview.file.name}
                            </p>
                            <p className={styles["fileSize"]}>
                              {filePreview.size}
                            </p>
                          </div>
                          <button
                            type="button"
                            className={styles["removeFileBtn"]}
                            onClick={() => handleRemoveFile(index)}
                            title="Remove file"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className={styles["formActions"]}>
                <button
                  type="button"
                  className={styles["cancelBtn"]}
                  onClick={handleCancel}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={styles["submitBtn"]}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Creating..." : "Create Campaign"}
                </button>
              </div>

              {/* Submit Error */}
              {errors.submit && (
                <div className={styles["submitError"]}>
                  <span>{errors.submit}</span>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </LocalizationProvider>
  );
};

export default CampaignCreate;
