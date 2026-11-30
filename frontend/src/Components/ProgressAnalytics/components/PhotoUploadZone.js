import React, { useRef, useState } from 'react';
import { UploadCloud, X, AlertCircle, Image as ImageIcon } from 'lucide-react';

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp)$/i;
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFiles(fileList) {
  const valid = [];
  const errors = [];

  Array.from(fileList || []).forEach((file) => {
    const validType =
      ALLOWED_TYPES.has(file.type) || ALLOWED_EXT_REGEX.test(file.name);
    if (!validType) {
      errors.push(
        `"${file.name}" rejected: only JPG, JPEG, PNG, and WEBP images are supported.`
      );
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      errors.push(
        `"${file.name}" rejected: exceeds 5 MB size limit (${(
          file.size /
          (1024 * 1024)
        ).toFixed(1)} MB).`
      );
      return;
    }
    valid.push({
      file,
      previewUrl: URL.createObjectURL(file),
      caption: '',
    });
  });

  return { valid, errors };
}

export default function PhotoUploadZone({
  items = [],
  onChange,
  uploadProgress = null,
  disabled = false,
  compact = false,
}) {
  const inputRef = useRef(null);
  const [validationErrors, setValidationErrors] = useState([]);

  const handleFilesSelected = (fileList) => {
    const { valid, errors } = validateImageFiles(fileList);
    setValidationErrors(errors);
    if (valid.length > 0) {
      onChange([...items, ...valid].slice(0, 10));
    }
  };

  const handleRemove = (index) => {
    const target = items[index];
    if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
    onChange(items.filter((_, idx) => idx !== index));
  };

  const handleCaptionChange = (index, caption) => {
    onChange(
      items.map((item, idx) => (idx === index ? { ...item, caption } : item))
    );
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!disabled) handleFilesSelected(e.dataTransfer.files);
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 text-center transition hover:border-orange-400 hover:bg-orange-50/30 ${
          compact ? 'p-4' : 'p-6'
        } ${disabled ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="mt-2 text-sm font-semibold text-slate-700">
          Click or drag site photos here
        </p>
        <p className="mt-0.5 text-xs text-slate-500">
          Supports JPG, JPEG, PNG, WEBP • Up to 10 images (max 5 MB each)
        </p>
      </div>

      {validationErrors.length > 0 && (
        <div className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {validationErrors.map((err, i) => (
            <div key={i} className="flex items-center gap-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {uploadProgress !== null && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
          <div className="mb-1 flex justify-between text-xs font-semibold text-orange-800">
            <span>Uploading site photos...</span>
            <span>{uploadProgress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-orange-200">
            <div
              className="h-full rounded-full bg-orange-500 transition-all duration-200"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, index) => (
            <div
              key={`${item.file.name}-${index}`}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="relative h-32 bg-slate-100">
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1 text-white hover:bg-red-600"
                  title="Remove preview"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 p-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{item.file.name}</span>
                </div>
                <input
                  type="text"
                  value={item.caption}
                  onChange={(e) => handleCaptionChange(index, e.target.value)}
                  placeholder="Optional caption..."
                  className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
