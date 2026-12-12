import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { CsvImportPreviewDTO } from '@powerpulse/shared';
import { api, ApiClientError } from '../lib/api';

const SAMPLE_CSV = [
  'date,kwh,note',
  '2026-10-01,10500.0,Initial meter check',
  '2026-10-08,10584.5,Week 1 reading',
  '2026-10-15,10672.0,Week 2 reading',
].join('\n');

export function ImportCsvPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fileName, setFileName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string>('');
  const [preview, setPreview] = useState<CsvImportPreviewDTO | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccess(null);
    setPreview(null);
    setFileName(file.name);

    if (file.size > 2 * 1024 * 1024) {
      setError('CSV file exceeds the 2 MB limit.');
      return;
    }

    try {
      const text = await file.text();
      setCsvText(text);
      setPreviewLoading(true);
      const res = await api.readings.previewCsv(text);
      setPreview(res);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to read or validate CSV file.'
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    void handleFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    void handleFileSelected(file);
  };

  const handleCancel = () => {
    setFileName(null);
    setCsvText('');
    setPreview(null);
    setError(null);
    setSuccess(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImport = async () => {
    if (!preview || !preview.fileValid || preview.invalidRowsCount > 0) return;
    setImporting(true);
    setError(null);
    try {
      const res = await api.readings.importCsv(csvText);
      setSuccess(
        `Successfully imported ${res.importedCount} meter reading(s) into your account.`
      );
      setPreview(null);
      setCsvText('');
      setFileName(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'CSV import failed. No rows were imported.'
      );
    } finally {
      setImporting(false);
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'powerpulse-sample.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeStep = success ? 3 : preview ? 2 : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-ivory-100 border border-white px-3 py-1 text-[11px] font-semibold text-sage-800 shadow-sm mb-2">
            <span className="tactile-pin" />
            Batch Import
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-950 tracking-tight">
            Import Meter Readings (CSV)
          </h1>
          <p className="text-sm text-sage-700 mt-0.5">
            Preview and validate every row before importing into your account. Invalid rows are never skipped silently.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadSample}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sage-300 bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-sage-900 shadow-pill hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
        >
          <Download className="h-4 w-4 text-terracotta-500" />
          <span>Download Sample CSV</span>
        </button>
      </div>

      {/* 3-Step Visual Stepper */}
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { num: 1, title: 'Select CSV file', desc: 'Upload date,kwh,note log' },
          { num: 2, title: 'Inspect validation', desc: 'Check every row & sequence' },
          { num: 3, title: 'Commit import', desc: 'Save valid batch to account' },
        ].map((step) => {
          const isCurrent = activeStep === step.num;
          const isDone = activeStep > step.num;
          return (
            <li
              key={step.num}
              className={`rounded-2xl border p-3.5 flex items-center gap-3 transition-colors ${
                isCurrent
                  ? 'sage-showcase-panel border-sage-700 text-ivory-50 shadow-bento'
                  : isDone
                  ? 'bento-card-sage text-sage-950'
                  : 'bento-card text-sage-700'
              }`}
            >
              <span
                className={`h-7 w-7 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? 'bg-terracotta-400 text-sage-950'
                    : isDone
                    ? 'bg-sage-600 text-ivory-50'
                    : 'bg-ivory-200 text-sage-700'
                }`}
              >
                {step.num}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{step.title}</p>
                <p
                  className={`text-[11px] truncate ${
                    isCurrent ? 'text-sage-300' : 'text-sage-600'
                  }`}
                >
                  {step.desc}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Format specification */}
      <section className="bento-card-sage rounded-3xl p-5 space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="tactile-pin" />
          <h2 className="text-sm font-bold text-sage-950">
            Required CSV Format
          </h2>
        </div>
        <p className="text-xs text-sage-800 leading-relaxed">
          The header row must be exactly{' '}
          <code className="rounded bg-ivory-50 px-1.5 py-0.5 font-mono text-sage-900">
            date,kwh,note
          </code>
          . Dates must use{' '}
          <code className="rounded bg-ivory-50 px-1.5 py-0.5 font-mono text-sage-900">
            YYYY-MM-DD
          </code>
          ,{' '}
          <code className="rounded bg-ivory-50 px-1.5 py-0.5 font-mono text-sage-900">
            kwh
          </code>{' '}
          must be non-negative and monotonically non-decreasing over time, and duplicate dates are rejected.
        </p>
        <pre className="rounded-2xl bg-sage-950 text-ivory-100 p-3.5 text-xs font-mono overflow-x-auto border border-sage-800">
          {SAMPLE_CSV}
        </pre>
      </section>

      {success && (
        <div
          role="status"
          className="rounded-2xl border border-sage-300 bg-ivory-50 p-4 text-sm text-sage-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-bento"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-sage-600 shrink-0" />
            <span>{success}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="rounded-xl bg-sage-950 px-3.5 py-1.5 text-xs font-semibold text-ivory-50 hover:bg-sage-900"
            >
              View Dashboard
            </button>
            <Link
              to="/readings"
              className="rounded-xl border border-sage-300 bg-white px-3.5 py-1.5 text-xs font-medium text-sage-900 hover:bg-ivory-50"
            >
              View Readings
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Drag & Drop Upload Box */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`bento-card border-2 border-dashed rounded-3xl p-6 transition-colors ${
          dragOver ? 'border-terracotta-400 bg-terracotta-100/40' : 'border-sage-300'
        }`}
      >
        <label
          htmlFor="csv-file-input"
          className="block text-sm font-semibold text-sage-900 mb-2"
        >
          Select or drop a CSV file
        </label>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            ref={fileInputRef}
            id="csv-file-input"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileInputChange}
            className="block w-full text-sm text-sage-700 file:mr-4 file:rounded-xl file:border file:border-sage-300 file:bg-ivory-50 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-sage-900 hover:file:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-600"
          />
          {fileName && (
            <button
              type="button"
              onClick={handleCancel}
              className="inline-flex items-center gap-1 rounded-xl border border-sage-300 bg-ivory-50 px-3.5 py-2 text-xs font-semibold text-sage-800 hover:bg-white shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear file</span>
            </button>
          )}
        </div>
        {fileName && (
          <p className="mt-2.5 text-xs text-sage-600 flex items-center gap-1.5 font-mono">
            <FileSpreadsheet className="h-3.5 w-3.5 text-terracotta-500" />
            <span>Selected: {fileName}</span>
          </p>
        )}
      </section>

      {previewLoading && (
        <div className="bento-card rounded-3xl p-6 text-sm text-sage-700">
          Validating CSV rows against your existing readings...
        </div>
      )}

      {preview && (
        <section className="bento-card rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-sage-200/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-sage-950">
                Validation Preview
              </h2>
              <p className="font-mono text-xs text-sage-600 mt-0.5 tabular-nums">
                Total rows: {preview.totalRows} &bull; Valid: {preview.validRowsCount} &bull; Errors: {preview.invalidRowsCount}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-xl border border-sage-300 bg-ivory-50 px-4 py-2 text-sm font-medium text-sage-800 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!preview.fileValid || preview.invalidRowsCount > 0 || importing}
                onClick={() => void handleImport()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-5 py-2 text-sm font-semibold text-ivory-50 hover:bg-sage-900 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
              >
                <Upload className="h-4 w-4 text-terracotta-300" />
                <span>
                  {importing
                    ? 'Importing...'
                    : `Import ${preview.validRowsCount} Reading${
                        preview.validRowsCount === 1 ? '' : 's'
                      }`}
                </span>
              </button>
            </div>
          </div>

          {preview.headerError && (
            <div className="m-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {preview.headerError}
            </div>
          )}

          {!preview.headerError && preview.invalidRowsCount > 0 && (
            <div className="mx-5 mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              Import is blocked because {preview.invalidRowsCount} row(s) have validation errors. Fix those rows in your CSV file and re-upload, or cancel.
            </div>
          )}

          {preview.rows.length > 0 && (
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-left text-sm">
                <thead className="bg-ivory-200/50 text-xs font-semibold uppercase tracking-wider text-sage-600 border-y border-sage-200/70">
                  <tr>
                    <th className="px-5 py-2.5">Line</th>
                    <th className="px-5 py-2.5">Status</th>
                    <th className="px-5 py-2.5">Date</th>
                    <th className="px-5 py-2.5">kWh</th>
                    <th className="px-5 py-2.5">Note</th>
                    <th className="px-5 py-2.5">Validation Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sage-200/60">
                  {preview.rows.map((row) => (
                    <tr
                      key={row.rowNumber}
                      className={
                        row.status === 'error' ? 'bg-rose-50/70' : 'bg-ivory-50/50'
                      }
                    >
                      <td className="px-5 py-2.5 font-mono text-sage-600 tabular-nums">
                        {row.rowNumber}
                      </td>
                      <td className="px-5 py-2.5 whitespace-nowrap">
                        {row.status === 'valid' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-semibold text-sage-800">
                            Valid
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800">
                            Error
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 font-mono font-medium text-sage-950 tabular-nums">
                        {row.date || '—'}
                      </td>
                      <td className="px-5 py-2.5 font-mono text-sage-950 tabular-nums">
                        {row.rawKwh || '—'}
                      </td>
                      <td className="px-5 py-2.5 text-sage-700 max-w-xs truncate">
                        {row.note || '—'}
                      </td>
                      <td className="px-5 py-2.5 text-xs">
                        {row.errors.length === 0 ? (
                          <span className="text-sage-600">Ready to import</span>
                        ) : (
                          <ul className="list-disc list-inside text-rose-700 space-y-0.5">
                            {row.errors.map((errText, idx) => (
                              <li key={idx}>{errText}</li>
                            ))}
                          </ul>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
