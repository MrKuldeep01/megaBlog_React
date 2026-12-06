import { useEffect, useRef, useState } from "react";
import { Avatar, Button } from "../common";
import { usersService } from "../../api/backend";
import { useUpdateAccount } from "../../hooks/useUpdateAccount";
import { PROFILE_LIMITS } from "./limits";

// Returns an error message, or null when the file can be uploaded.
function validateImage(file) {
  if (!file.type.startsWith("image/")) return "Please choose an image file (JPG, PNG, WebP...).";
  if (file.size > PROFILE_LIMITS.AVATAR_MAX_BYTES) return "Image must be 4 MB or smaller.";
  return null;
}

// Pick -> local preview -> Save uploads it (server replaces + deletes the old one).
const AvatarUploader = ({ user }) => {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [localError, setLocalError] = useState(null);
  const upload = useUpdateAccount((image) => usersService.uploadAvatar(image));
  const remove = useUpdateAccount(() => usersService.removeAvatar());

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const reset = () => {
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const onPick = (event) => {
    const picked = event.target.files?.[0];
    upload.reset();
    remove.reset();
    if (!picked) return;
    const error = validateImage(picked);
    setLocalError(error);
    if (error) return reset();
    setFile(picked);
  };

  const onSave = async () => {
    const saved = await upload.mutate(file);
    if (saved) reset();
  };

  const onRemove = () => {
    setLocalError(null);
    remove.mutate();
  };

  const busy = upload.isPending || remove.isPending;
  const error = localError || upload.error?.message || remove.error?.message;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <Avatar src={preview || user.avatar} name={user.name} size="lg" className={busy ? "opacity-60" : ""} />
        {preview && (
          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-medium text-white">
            Preview
          </span>
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onPick} />

      <div className="flex flex-wrap items-center justify-center gap-2">
        {file ? (
          <>
            <Button key="save" onClick={onSave} disabled={busy}>
              <i className="ri-upload-2-line"></i>
              {upload.isPending ? "Uploading..." : "Save photo"}
            </Button>
            <Button variant="ghost" onClick={reset} disabled={busy}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={busy}>
              <i className="ri-camera-line"></i>
              {user.avatar ? "Change photo" : "Upload photo"}
            </Button>
            {user.avatar && (
              <Button variant="ghost" onClick={onRemove} disabled={busy} className="text-red-600 hover:bg-red-50">
                <i className="ri-delete-bin-line"></i>
                {remove.isPending ? "Removing..." : "Remove"}
              </Button>
            )}
          </>
        )}
      </div>

      {error ? (
        <p className="text-xs text-red-600" role="alert">{error}</p>
      ) : (
        <p className="text-xs text-slate-400">JPG, PNG or WebP, up to 4 MB.</p>
      )}
    </div>
  );
};

export default AvatarUploader;
