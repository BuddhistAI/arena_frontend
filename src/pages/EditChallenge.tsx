import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Save,
  Trash2,
  AlertTriangle,
  Upload,
  FileText,
} from "lucide-react";
import { useCurrentUser } from "../hooks/useUsers";
import {
  useCategories,
  useChallenge,
  useUpdateChallenge,
  useDeleteChallenge,
} from "../hooks/useChallenges";
import type { ChallengeUpdateRequest } from "../types/challenge";

const EditChallenge = () => {
  const { t } = useTranslation();
  const { challengeId } = useParams<{ challengeId: string }>();
  const navigate = useNavigate();
  const { data: currentUserData } = useCurrentUser();
  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategories();
  const { data: challengeData, isLoading: challengeLoading } = useChallenge(
    challengeId || ""
  );
  const updateChallengeMutation = useUpdateChallenge();
  const deleteChallengeMutation = useDeleteChallenge();

  const [formData, setFormData] = useState<ChallengeUpdateRequest>({
    title: "",
    category_id: "",
    image_uri: "",
    description: "",
    status: "upcoming",
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);

  const user = currentUserData?.data;
  const categories = categoriesData?.data || [];
  const challenge = challengeData?.data;

  // Check if user is admin
  const isAdmin = user?.role === "admin";

  // Populate form when challenge data loads
  useEffect(() => {
    if (challenge) {
      setFormData({
        title: challenge.title,
        category_id: challenge.category_id,
        image_uri: challenge.image_uri || "",
        description: challenge.description,
        status: challenge.status,
      });
    }
  }, [challenge]);

  // Track changes
  useEffect(() => {
    if (challenge) {
      const hasFormChanges =
        formData.title !== challenge.title ||
        formData.category_id !== challenge.category_id ||
        formData.image_uri !== (challenge.image_uri || "") ||
        formData.description !== challenge.description ||
        formData.status !== challenge.status ||
        selectedFile !== null;
      setHasChanges(hasFormChanges);
    }
  }, [formData, challenge, selectedFile]);

  const handleFileSelect = (file: File) => {
    if (file.type === "application/json") {
      setSelectedFile(file);
    } else {
      alert(t("pages.editChallenge.invalidFile"));
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  if (!challengeId) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("pages.editChallenge.invalidTitle")}
          </h1>
          <p className="text-red-700 dark:text-red-300">
            {t("pages.editChallenge.noId")}
          </p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("arena.accessDenied")}
          </h1>
          <p className="text-red-700 dark:text-red-300">
            {t("pages.editChallenge.accessDeniedDesc")}
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            {t("pages.createChallenge.goHome")}
          </button>
        </div>
      </div>
    );
  }

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.category_id || !formData.description) {
      alert(t("pages.editChallenge.requiredFields"));
      return;
    }

    try {
      const updateData = { ...formData };
      if (selectedFile) {
        updateData.ground_truth_file = selectedFile;
      }

      await updateChallengeMutation.mutateAsync({
        challengeId,
        updateData,
      });
      navigate(`/leaderboard/${challengeId}`); // Redirect to challenge leaderboard
    } catch (error) {
      console.error("Failed to update challenge:", error);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteChallengeMutation.mutateAsync(challengeId);
      navigate("/"); // Redirect to home after deletion
    } catch (error) {
      console.error("Failed to delete challenge:", error);
    }
  };

  if (challengeLoading || categoriesLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="animate-pulse">
          <div className="bg-neutral-200 dark:bg-neutral-700 h-8 w-48 mb-6"></div>
          <div className="space-y-4">
            <div className="bg-neutral-200 dark:bg-neutral-700 h-12 w-full"></div>
            <div className="bg-neutral-200 dark:bg-neutral-700 h-12 w-full"></div>
            <div className="bg-neutral-200 dark:bg-neutral-700 h-32 w-full"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("pages.editChallenge.notFoundTitle")}
          </h1>
          <p className="text-red-700 dark:text-red-300">
            {t("pages.editChallenge.notFound")}
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            {t("pages.createChallenge.goHome")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-6">
        <Link
          to={`/leaderboard/${challengeId}`}
          className="inline-flex items-center text-primary-600 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 transition-colors duration-200"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          {t("pages.editChallenge.back")}
        </Link>
      </div>

      <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-md p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-700 dark:text-neutral-100 mb-2">
            {t("pages.editChallenge.title")}
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400">
            {t("pages.editChallenge.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label
              htmlFor="title"
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
            >
              {t("pages.createChallenge.titleLabel")} *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t("pages.createChallenge.titlePlaceholder")}
              required
            />
          </div>

          {/* Category */}
          <div>
            <label
              htmlFor="category_id"
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
            >
              {t("pages.createChallenge.fields.category")} *
            </label>
            <select
              id="category_id"
              name="category_id"
              value={formData.category_id}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="">{t("pages.createChallenge.selectCategory")}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Image URI */}
          <div>
            <label
              htmlFor="image_uri"
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
            >
              {t("pages.createChallenge.imageUrl")}
            </label>
            <input
              type="url"
              id="image_uri"
              name="image_uri"
              value={formData.image_uri}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://example.com/image.jpg"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
            >
              {t("challenges.description")} *
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              rows={4}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={t("pages.editChallenge.descriptionPlaceholder")}
              required
            />
          </div>

          {/* Status */}
          <div>
            <label
              htmlFor="status"
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
            >
              {t("challenges.status")} *
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              <option value="upcoming">{t("pages.challengeStatus.upcoming")}</option>
              <option value="active">{t("pages.challengeStatus.active")}</option>
              <option value="completed">{t("pages.challengeStatus.completed")}</option>
            </select>
          </div>

          {/* Ground Truth File Upload */}
          <div>
            <label
              htmlFor="groundTruthFile"
              className="block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2"
            >
              {t("pages.editChallenge.groundTruthLabel")}
            </label>

            <div
              className={`relative border-2 border-dashed rounded-lg p-6 transition-colors duration-200 ${
                dragActive
                  ? "border-blue-400 dark:border-blue-600 bg-primary-50 dark:bg-primary-900/20"
                  : selectedFile
                  ? "border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20"
                  : "border-neutral-300 dark:border-neutral-600 hover:border-neutral-400 dark:hover:border-neutral-500"
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <input
                id="groundTruthFile"
                type="file"
                accept=".json"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />

              <div className="text-center">
                {selectedFile ? (
                  <div className="flex flex-col items-center">
                    <FileText className="w-12 h-12 text-green-500 mb-2" />
                    <p className="text-sm font-medium text-neutral-700 dark:text-neutral-100">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {t("pages.submission.fileSizeKb", { size: (selectedFile.size / 1024).toFixed(1) })}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="mt-2 text-xs text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
                    >
                      {t("forms.removeFile")}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <Upload className="w-12 h-12 text-neutral-400 mb-2" />
                    <p className="text-sm font-medium text-neutral-700 dark:text-neutral-100">
                      {t("pages.editChallenge.dropFile")}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                      {t("pages.editChallenge.dropFileHint")}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              <p>
                <Trans
                  i18nKey="pages.editChallenge.replaceNote"
                  components={{ strong: <strong /> }}
                />
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-6 border-t border-neutral-200 dark:border-neutral-700">
            {/* Delete Button */}
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center px-4 py-2 border border-red-600 text-red-600 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors duration-200"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {t("pages.editChallenge.delete")}
            </button>

            {/* Save Buttons */}
            <div className="flex space-x-4">
              <Link
                to={`/leaderboard/${challengeId}`}
                className="px-6 py-2 border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-300 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
              >
                {t("common.cancel")}
              </Link>
              <button
                type="submit"
                disabled={updateChallengeMutation.isPending || !hasChanges}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-neutral-400 disabled:cursor-not-allowed transition-colors duration-200 flex items-center space-x-2"
              >
                {updateChallengeMutation.isPending && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                <Save className="w-4 h-4" />
                <span>
                  {updateChallengeMutation.isPending
                    ? t("pages.editChallenge.saving")
                    : t("pages.editChallenge.saveChanges")}
                </span>
              </button>
            </div>
          </div>
        </form>

        {/* Success/Error Messages */}
        {updateChallengeMutation.isSuccess && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-green-800 dark:text-green-400">
              {t("pages.editChallenge.updated")}
            </p>
          </div>
        )}

        {updateChallengeMutation.isError && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-800 dark:text-red-400">
              {updateChallengeMutation.error instanceof Error
                ? updateChallengeMutation.error.message
                : t("pages.editChallenge.updateFailed")}
            </p>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <AlertTriangle className="w-6 h-6 text-red-600 mr-3" />
              <h3 className="text-lg font-semibold text-neutral-700 dark:text-neutral-100">
                {t("pages.editChallenge.delete")}
              </h3>
            </div>
            <p className="text-neutral-600 dark:text-neutral-400 mb-6">
              {t("pages.editChallenge.deleteConfirm")}
            </p>
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-300 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteChallengeMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-neutral-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {deleteChallengeMutation.isPending && (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                <span>
                  {deleteChallengeMutation.isPending ? t("submission.deleting") : t("common.delete")}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditChallenge;
