import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { Plus, Upload, X, Check, AlertCircle } from "lucide-react";
import { useCurrentUser } from "../hooks/useUsers";
import {
  useCategories,
  useCreateChallenge,
  useCreateCategory,
  useScorers,
} from "../hooks/useChallenges";
import { ChallengeCreateError } from "../api/challenge";
import type {
  ChallengeCreateRequest,
  ChallengeDataError,
  Scorer,
  ScorerParameter,
} from "../types/challenge";

type Details = Pick<
  ChallengeCreateRequest,
  "title" | "category_id" | "image_uri" | "description" | "status"
>;

// What the admin has typed for each Scorer parameter, before conversion.
type ParamValues = Record<string, string | boolean>;

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const hintClass = "text-xs text-neutral-500 dark:text-neutral-400 mt-1";

// i18n keys of the fields the backend names in its errors.
const FIELD_LABEL_KEYS: Record<string, string> = {
  title: "pages.createChallenge.fields.title",
  category_id: "pages.createChallenge.fields.category",
  scorer_name: "pages.createChallenge.fields.scorer",
  scorer_params: "pages.createChallenge.fields.scorerParams",
  inputs_file: "pages.createChallenge.fields.inputs",
  ground_truth_file: "pages.createChallenge.fields.groundTruth",
  media_archive_file: "pages.createChallenge.fields.mediaArchive",
};

const directionLabel = (scorer: Scorer, t: TFunction) =>
  scorer.direction === "lower_is_better"
    ? t("submission.lowerIsBetter")
    : t("submission.higherIsBetter");

// One problem in the uploaded data: its field, line and id, then the message.
const dataErrorText = (err: ChallengeDataError, t: TFunction) => {
  const location = [
    FIELD_LABEL_KEYS[err.field] ? t(FIELD_LABEL_KEYS[err.field]) : err.field,
    err.line != null ? t("submission.line", { line: err.line }) : null,
    err.id != null ? t("submission.inputId", { id: err.id }) : null,
  ]
    .filter(Boolean)
    .join(t("pages.createChallenge.listSeparator"));
  return t("pages.createChallenge.dataError", { location, message: err.message });
};

const parameterEntries = (scorer?: Scorer) =>
  Object.entries(scorer?.parameter_schema.properties ?? {});

const defaultParamValues = (scorer?: Scorer): ParamValues =>
  Object.fromEntries(
    parameterEntries(scorer).map(([name, param]) => [
      name,
      param.type === "boolean"
        ? Boolean(param.default)
        : param.default === undefined || param.default === null
          ? ""
          : String(param.default),
    ])
  );

// Turn the typed values into the JSON the backend validates. Blank fields are
// left out so the Scorer's own default applies.
const toScorerParams = (
  scorer: Scorer | undefined,
  values: ParamValues
): Record<string, unknown> => {
  const params: Record<string, unknown> = {};
  for (const [name, param] of parameterEntries(scorer)) {
    const value = values[name];
    if (param.type === "boolean") {
      params[name] = Boolean(value);
    } else if (typeof value === "string" && value.trim() !== "") {
      params[name] =
        param.type === "number" || param.type === "integer"
          ? Number(value)
          : value.trim();
    }
  }
  return params;
};

const numberBounds = (param: ScorerParameter) => ({
  min: param.minimum ?? param.exclusiveMinimum,
  max: param.maximum ?? param.exclusiveMaximum,
  step: param.type === "integer" ? 1 : "any",
});

interface FileFieldProps {
  id: string;
  label: string;
  hint: string;
  accept: string;
  file: File | undefined;
  onChange: (file: File | undefined) => void;
}

const FileField = ({ id, label, hint, accept, file, onChange }: FileFieldProps) => {
  const { t } = useTranslation();
  return (
  <div>
    <label htmlFor={id} className={labelClass}>
      {label}
    </label>
    {file ? (
      <div className="flex items-center justify-between p-3 bg-neutral-50 dark:bg-neutral-700 rounded-lg border border-neutral-300 dark:border-neutral-600">
        <div className="flex items-center space-x-3">
          <Upload className="w-5 h-5 text-neutral-500" />
          <div>
            <p className="text-sm font-medium text-neutral-700 dark:text-neutral-100">
              {file.name}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {t("pages.createChallenge.fileSizeMb", { size: (file.size / 1024 / 1024).toFixed(2) })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(undefined)}
          aria-label={t("pages.createChallenge.removeFile", { label })}
          className="p-1 text-red-600 hover:text-red-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    ) : (
      <div className="border-2 border-dashed border-neutral-300 dark:border-neutral-600 rounded-lg p-5 text-center">
        <input
          type="file"
          id={id}
          onChange={(e) => onChange(e.target.files?.[0])}
          className="hidden"
          accept={accept}
        />
        <label htmlFor={id} className="cursor-pointer flex flex-col items-center">
          <Upload className="w-7 h-7 text-neutral-400 mb-2" />
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            {t("pages.createChallenge.clickToUpload")}
          </p>
        </label>
      </div>
    )}
    <p className={hintClass}>{hint}</p>
  </div>
  );
};

const CreateChallenge = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: currentUserData } = useCurrentUser();
  const { data: categoriesData, isLoading: categoriesLoading } =
    useCategories();
  const {
    data: scorers = [],
    isLoading: scorersLoading,
    error: scorersError,
  } = useScorers();
  const createChallengeMutation = useCreateChallenge();
  const createCategoryMutation = useCreateCategory();

  const [details, setDetails] = useState<Details>({
    title: "",
    category_id: "",
    image_uri: "",
    description: "",
    status: "active",
  });
  const [scorerName, setScorerName] = useState("");
  const [paramValues, setParamValues] = useState<ParamValues>({});
  const [inputsFile, setInputsFile] = useState<File>();
  const [groundTruthFile, setGroundTruthFile] = useState<File>();
  const [mediaArchiveFile, setMediaArchiveFile] = useState<File>();

  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [challengeError, setChallengeError] = useState("");
  const [dataErrors, setDataErrors] = useState<ChallengeDataError[]>([]);
  const [categoryError, setCategoryError] = useState("");

  const user = currentUserData?.data;
  const categories = categoriesData?.data || [];
  const scorer = scorers.find((s) => s.name === scorerName);

  // Check if user is admin
  const isAdmin = user?.role === "admin";

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("arena.accessDenied")}
          </h1>
          <p className="text-red-700 dark:text-red-300">
            {t("pages.createChallenge.accessDeniedDesc")}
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

  const clearErrors = () => {
    if (challengeError) setChallengeError("");
    if (dataErrors.length) setDataErrors([]);
  };

  const handleDetailChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setDetails((prev) => ({ ...prev, [name]: value }));
    clearErrors();
  };

  const handleScorerChange = (name: string) => {
    setScorerName(name);
    setParamValues(defaultParamValues(scorers.find((s) => s.name === name)));
    clearErrors();
  };

  const handleParamChange = (name: string, value: string | boolean) => {
    setParamValues((prev) => ({ ...prev, [name]: value }));
    clearErrors();
  };

  const withClear =
    (setter: (file: File | undefined) => void) => (file: File | undefined) => {
      setter(file);
      clearErrors();
    };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;

    setCategoryError("");

    try {
      const result = await createCategoryMutation.mutateAsync({
        name: newCategoryName.trim(),
      });
      setDetails((prev) => ({ ...prev, category_id: result.data.id }));
      setNewCategoryName("");
      setShowNewCategoryForm(false);
    } catch (error) {
      setCategoryError(
        error instanceof Error
          ? error.message
          : t("pages.createChallenge.categoryFailed")
      );
      console.error("Failed to create category:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !details.title ||
      !details.category_id ||
      !details.description ||
      !scorer ||
      !inputsFile ||
      !groundTruthFile
    ) {
      setChallengeError(t("pages.createChallenge.requiredFields"));
      return;
    }

    clearErrors();

    try {
      await createChallengeMutation.mutateAsync({
        ...details,
        scorer_name: scorer.name,
        scorer_params: toScorerParams(scorer, paramValues),
        inputs_file: inputsFile,
        ground_truth_file: groundTruthFile,
        media_archive_file: mediaArchiveFile,
      });
      navigate("/");
    } catch (error) {
      if (error instanceof ChallengeCreateError) {
        setChallengeError(error.message);
        setDataErrors(error.errors);
      } else {
        setChallengeError(
          error instanceof Error
            ? error.message
            : t("pages.createChallenge.createFailed")
        );
      }
      console.error("Failed to create challenge:", error);
    }
  };

  if (categoriesLoading || scorersLoading) {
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

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white dark:bg-neutral-800 rounded-lg shadow-md p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-neutral-700 dark:text-neutral-100 mb-2">
            {t("challenges.createNew")}
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400">
            {t("pages.createChallenge.subtitle")}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div>
            <label htmlFor="title" className={labelClass}>
              {t("pages.createChallenge.titleLabel")} *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={details.title}
              onChange={handleDetailChange}
              className={inputClass}
              placeholder={t("pages.createChallenge.titlePlaceholder")}
              required
            />
            <p className={hintClass}>
              {t("pages.createChallenge.titleHint")}
            </p>
          </div>

          {/* Category */}
          <div>
            <label htmlFor="category_id" className={labelClass}>
              {t("pages.createChallenge.fields.category")} *
            </label>
            <div className="flex space-x-2">
              <select
                id="category_id"
                name="category_id"
                value={details.category_id}
                onChange={handleDetailChange}
                className={`flex-1 ${inputClass}`}
                required
              >
                <option value="">{t("pages.createChallenge.selectCategory")}</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowNewCategoryForm(!showNewCategoryForm)}
                aria-label={t("pages.createChallenge.addCategory")}
                className="px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-500 transition-colors flex items-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {showNewCategoryForm && (
              <div className="mt-3 p-4 bg-neutral-50 dark:bg-neutral-700 rounded-lg">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => {
                      setNewCategoryName(e.target.value);
                      if (categoryError) setCategoryError("");
                    }}
                    placeholder={t("pages.createChallenge.newCategoryPlaceholder")}
                    className="flex-1 px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={handleCreateCategory}
                    disabled={
                      createCategoryMutation.isPending ||
                      !newCategoryName.trim()
                    }
                    aria-label={t("pages.createChallenge.saveCategory")}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-neutral-400 transition-colors flex items-center"
                  >
                    {createCategoryMutation.isPending ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Check className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewCategoryForm(false);
                      setNewCategoryName("");
                    }}
                    aria-label={t("common.cancel")}
                    className="px-3 py-2 bg-neutral-600 text-white rounded-lg hover:bg-neutral-700 transition-colors flex items-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {categoryError && (
                  <div className="mt-2 flex items-center p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 mr-2" />
                    <p className="text-sm text-red-800 dark:text-red-400">
                      {categoryError}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Image URI */}
          <div>
            <label htmlFor="image_uri" className={labelClass}>
              {t("pages.createChallenge.imageUrl")}
            </label>
            <input
              type="url"
              id="image_uri"
              name="image_uri"
              value={details.image_uri}
              onChange={handleDetailChange}
              className={inputClass}
              placeholder="https://example.com/image.jpg"
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className={labelClass}>
              {t("challenges.description")} *
            </label>
            <textarea
              id="description"
              name="description"
              value={details.description}
              onChange={handleDetailChange}
              rows={4}
              className={inputClass}
              placeholder={t("pages.createChallenge.descriptionPlaceholder")}
              required
            />
          </div>

          {/* Status */}
          <div>
            <label htmlFor="status" className={labelClass}>
              {t("challenges.status")} *
            </label>
            <select
              id="status"
              name="status"
              value={details.status}
              onChange={handleDetailChange}
              className={inputClass}
              required
            >
              <option value="active">{t("pages.challengeStatus.active")}</option>
              <option value="upcoming">{t("pages.challengeStatus.upcoming")}</option>
              <option value="completed">{t("pages.challengeStatus.completed")}</option>
            </select>
          </div>

          {/* Scorer */}
          <fieldset className="space-y-4 pt-6 border-t border-neutral-200 dark:border-neutral-700">
            <legend className="text-lg font-semibold text-neutral-700 dark:text-neutral-100">
              {t("pages.createChallenge.scoring")}
            </legend>
            <div>
              <label htmlFor="scorer_name" className={labelClass}>
                {t("pages.createChallenge.fields.scorer")} *
              </label>
              {scorersError ? (
                <p className="text-sm text-red-700 dark:text-red-400">
                  {t("pages.createChallenge.scorersFailed", {
                    error:
                      scorersError instanceof Error
                        ? scorersError.message
                        : t("pages.createChallenge.unknownError"),
                  })}
                </p>
              ) : (
                <select
                  id="scorer_name"
                  value={scorerName}
                  onChange={(e) => handleScorerChange(e.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">{t("pages.createChallenge.selectScorer")}</option>
                  {scorers.map((s) => (
                    <option key={s.name} value={s.name}>
                      {t("pages.createChallenge.scorerOption", { label: s.label, direction: directionLabel(s, t) })}
                    </option>
                  ))}
                </select>
              )}
              <p className={hintClass}>
                {t("pages.createChallenge.scorerHint")}
              </p>
            </div>

            {parameterEntries(scorer).map(([name, param]) => (
              <div key={name}>
                {param.type === "boolean" ? (
                  <label className="flex items-center gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                    <input
                      type="checkbox"
                      checked={Boolean(paramValues[name])}
                      onChange={(e) => handleParamChange(name, e.target.checked)}
                    />
                    <code>{name}</code>
                  </label>
                ) : (
                  <>
                    <label htmlFor={`param-${name}`} className={labelClass}>
                      <code>{name}</code>
                    </label>
                    {param.enum ? (
                      <select
                        id={`param-${name}`}
                        value={String(paramValues[name] ?? "")}
                        onChange={(e) => handleParamChange(name, e.target.value)}
                        className={inputClass}
                      >
                        {param.enum.map((option) => (
                          <option key={String(option)} value={String(option)}>
                            {String(option)}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={`param-${name}`}
                        type={
                          param.type === "number" || param.type === "integer"
                            ? "number"
                            : "text"
                        }
                        {...(param.type === "number" ||
                        param.type === "integer"
                          ? numberBounds(param)
                          : {})}
                        value={String(paramValues[name] ?? "")}
                        onChange={(e) => handleParamChange(name, e.target.value)}
                        className={inputClass}
                      />
                    )}
                  </>
                )}
                {param.description && (
                  <p className={hintClass}>
                    {param.description}
                    {param.default !== undefined &&
                      ` ${t("pages.createChallenge.paramDefault", { value: String(param.default) })}`}
                  </p>
                )}
              </div>
            ))}
          </fieldset>

          {/* Data */}
          <fieldset className="space-y-4 pt-6 border-t border-neutral-200 dark:border-neutral-700">
            <legend className="text-lg font-semibold text-neutral-700 dark:text-neutral-100">
              {t("pages.createChallenge.data")}
            </legend>
            <FileField
              id="inputs_file"
              label={`${t("pages.createChallenge.inputsLabel")} *`}
              hint={t("pages.createChallenge.inputsHint")}
              accept=".jsonl,application/jsonl,application/x-ndjson"
              file={inputsFile}
              onChange={withClear(setInputsFile)}
            />
            <FileField
              id="ground_truth_file"
              label={`${t("pages.createChallenge.groundTruthLabel")} *`}
              hint={t("pages.createChallenge.groundTruthHint")}
              accept=".jsonl,application/jsonl,application/x-ndjson"
              file={groundTruthFile}
              onChange={withClear(setGroundTruthFile)}
            />
            <FileField
              id="media_archive_file"
              label={t("pages.createChallenge.mediaArchiveLabel")}
              hint={t("pages.createChallenge.mediaArchiveHint")}
              accept=".zip,application/zip"
              file={mediaArchiveFile}
              onChange={withClear(setMediaArchiveFile)}
            />
          </fieldset>

          {/* Challenge Creation Error */}
          {challengeError && (
            <div
              role="alert"
              className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"
            >
              <div className="flex items-center">
                <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mr-2 shrink-0" />
                <p className="text-red-800 dark:text-red-400">
                  {challengeError}
                </p>
              </div>
              {dataErrors.length > 0 && (
                <ul className="mt-3 ml-7 space-y-1 list-disc text-sm text-red-800 dark:text-red-400">
                  {dataErrors.map((err, index) => (
                    <li key={index}>{dataErrorText(err, t)}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-neutral-200 dark:border-neutral-700">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="px-6 py-2 border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-300 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
            >
              {t("common.cancel")}
            </button>
            <button
              type="submit"
              disabled={createChallengeMutation.isPending}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-neutral-400 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              {createChallengeMutation.isPending && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              <span>
                {createChallengeMutation.isPending
                  ? t("pages.createChallenge.creating")
                  : t("navigation.createChallenge")}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateChallenge;
