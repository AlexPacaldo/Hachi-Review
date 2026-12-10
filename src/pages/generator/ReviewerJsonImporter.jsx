import { useState } from "react";
import { FileJson, Loader2, Upload } from "lucide-react";
import { getSaveMessage, persistReviewer } from "./generatorApi.js";
import { parseReviewerJsonImport } from "./reviewerJsonImport.js";

const MAX_JSON_FILE_BYTES = 10 * 1024 * 1024;

export default function ReviewerJsonImporter({ configured, user, saveOfflineCopy, isOnline }) {
  const [fileName, setFileName] = useState("");
  const [reviewers, setReviewers] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isImporting, setIsImporting] = useState(false);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setReviewers([]);
    setError("");
    setMessage("");
    setFileName(file?.name || "");

    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json") && file.type !== "application/json") {
      setError("Choose a .json reviewer file.");
      return;
    }
    if (file.size > MAX_JSON_FILE_BYTES) {
      setError("JSON files must be 10 MB or smaller.");
      return;
    }

    try {
      const parsedReviewers = parseReviewerJsonImport(await file.text());
      setReviewers(parsedReviewers);
    } catch (readError) {
      setError(readError?.message || "Could not read that reviewer file.");
    }
  }

  async function importReviewers() {
    if (!reviewers.length) return;

    setIsImporting(true);
    setError("");
    setMessage("");
    let importedCount = 0;

    try {
      for (const reviewer of reviewers) {
        await persistReviewer({
          configured: configured && isOnline,
          user: isOnline ? user : null,
          reviewer,
          saveOffline: saveOfflineCopy
        });
        importedCount += 1;
      }

      setReviewers([]);
      setMessage(`Imported ${importedCount} reviewer${importedCount === 1 ? "" : "s"}. ${getSaveMessage(configured && user && isOnline ? (saveOfflineCopy ? "cloud-and-offline" : "cloud") : "offline")}`);
    } catch (saveError) {
      const remainingReviewers = reviewers.slice(importedCount);
      setReviewers(remainingReviewers);
      setError(importedCount
        ? `Imported ${importedCount} of ${importedCount + remainingReviewers.length}. The rest were not saved: ${saveError?.message || "Unknown save error."}`
        : saveError?.message || "Could not save these reviewers.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <details className="advanced-panel reviewer-json-import">
      <summary>Import reviewer JSON</summary>
      <div className="generator-panel-head compact">
        <FileJson size={20} aria-hidden="true" />
        <div>
          <h2>Import existing reviewers</h2>
          <p className="muted">Choose a Hachi-format JSON file. It is checked and saved locally or to your account; it is never sent for AI processing.</p>
        </div>
      </div>

      <label className="reviewer-json-file-field">
        <span>Reviewer JSON file</span>
        <input type="file" accept=".json,application/json" onChange={handleFileChange} disabled={isImporting} />
      </label>

      {fileName ? <p className="generation-hint">Selected: {fileName}</p> : null}
      {reviewers.length ? (
        <div className="reviewer-json-preview" aria-live="polite">
          <strong>{reviewers.length} reviewer{reviewers.length === 1 ? "" : "s"} ready to import</strong>
          <ul>
            {reviewers.map((reviewer) => (
              <li key={reviewer.reviewerId}>{reviewer.title} · {reviewer.questions.length} questions</li>
            ))}
          </ul>
          <button className="button primary" type="button" onClick={importReviewers} disabled={isImporting || !isOnline && configured && Boolean(user)}>
            {isImporting ? <Loader2 className="spinner" size={17} aria-hidden="true" /> : <Upload size={17} aria-hidden="true" />}
            {isImporting ? "Importing..." : `Import ${reviewers.length} reviewer${reviewers.length === 1 ? "" : "s"}`}
          </button>
          {!isOnline && configured && user ? <p className="generation-hint">Connect to the internet to import reviewers to your account.</p> : null}
        </div>
      ) : null}

      {error ? <p className="reviewer-json-error" role="alert">{error}</p> : null}
      {message ? <p className="reviewer-json-success" role="status">{message}</p> : null}
      <p className="generation-hint">Supports one reviewer, a JSON array, or an object with a <code>reviewers</code> array. Each reviewer can contain up to 150 questions.</p>
    </details>
  );
}
