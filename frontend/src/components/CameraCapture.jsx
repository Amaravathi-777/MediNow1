
import "./CameraCapture.css";
import { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, X, CheckCircle } from "lucide-react";

function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera is not supported by this browser.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (active) {
          setError(
            err.name === "NotAllowedError"
              ? "Please allow camera permission in your browser."
              : err.message || "Unable to access camera."
          );
        }
      }
    }

    startCamera();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    };
  }, []);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  };

  const capturePhoto = () => {
    const video = videoRef.current;

    if (!video || !video.videoWidth) {
      setError("Camera is not ready. Please try again.");
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      setError("Unable to capture photo.");
      return;
    }

    context.drawImage(video, 0, 0);

    setPreview(canvas.toDataURL("image/jpeg", 0.95));
    stopCamera();
  };

  const retakePhoto = async () => {
    setPreview("");
    setError("");

    // Camera starts again when the component is reopened.
    // Close and reopen to restart the camera.
    setError("Close the camera and open it again to retake.");
  };

  const usePhoto = async () => {
    if (!preview || saving) return;

    try {
      setSaving(true);

      const response = await fetch(preview);
      const blob = await response.blob();

      const file = new File(
        [blob],
        `purchase-bill-${Date.now()}.jpg`,
        { type: "image/jpeg" }
      );

      onCapture(file);
    } catch (err) {
      setError("Unable to use this photo. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="camera-backdrop">
      <div className="camera-modal">

        <div className="camera-heading">
          <h2>Capture Purchase Bill</h2>
          <button onClick={onClose}>
            <X />
          </button>
        </div>

        {error ? (
          <p className="camera-error">{error}</p>
        ) : preview ? (
          <img
            src={preview}
            alt="Captured purchase bill"
            className="camera-preview"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="camera-video"
          />
        )}

        <div className="camera-actions">

          {!preview && !error && (
            <button onClick={capturePhoto}>
              <Camera size={18} />
              Capture Photo
            </button>
          )}

          {preview && (
            <>
              <button onClick={retakePhoto}>
                <RotateCcw size={18} />
                Retake
              </button>

              <button onClick={usePhoto} disabled={saving}>
                <CheckCircle size={18} />
                {saving ? "Processing..." : "Use This Photo"}
              </button>
            </>
          )}

        </div>
      </div>
    </div>
  );
}

export default CameraCapture;
