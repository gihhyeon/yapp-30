import Image from "next/image";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { ANSWER_PHOTO_ACCEPT, validateAnswerPhoto } from "@/lib/api/questions";
import styles from "./question-detail.module.css";

export function AnswerPhotoPicker({
  disabled,
  onSelect,
}: {
  disabled: boolean;
  onSelect: (file: File | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || disabled) return;

    const validationError = validateAnswerPhoto(file);
    setError(validationError);
    if (validationError) return;

    setPreview(URL.createObjectURL(file));
    onSelect(file);
  }

  function removePhoto() {
    setPreview(null);
    setError(null);
    onSelect(null);
  }

  return (
    <div className={styles.photoPicker}>
      <input
        ref={input}
        type="file"
        accept={ANSWER_PHOTO_ACCEPT}
        onChange={choosePhoto}
        disabled={disabled}
        hidden
      />
      {preview ? (
        <div className={styles.photoPreview}>
          <Image src={preview} alt="선택한 사진 미리보기" fill unoptimized className={styles.photoThumbnail} />
          <button
            type="button"
            className={styles.removePhoto}
            onClick={removePhoto}
            aria-label="첨부 사진 삭제"
            disabled={disabled}
          >
            <Image src="/images/question-close.svg" alt="" width={13} height={13} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={styles.addPhoto}
          aria-label="사진 추가 (0/1)"
          aria-describedby={error ? errorId : undefined}
          onClick={() => input.current?.click()}
          disabled={disabled}
        >
          <Image src="/images/question-image.svg" alt="" width={24} height={24} />
          <span>0/1</span>
        </button>
      )}
      {error && <p id={errorId} className={styles.photoError} role="alert">{error}</p>}
    </div>
  );
}
