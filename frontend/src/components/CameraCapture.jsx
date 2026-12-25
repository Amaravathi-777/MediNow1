import "./CameraCapture.css";
import { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, X, CheckCircle } from "lucide-react";

function CameraCapture({ onCapture, onClose }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      } catch (err) {
        setError(
          err.name === "NotAllowedError"
            ? "Please allow camera permission in your browser."
            : "Unable to access camera. Check your camera connection."
        );
      }
    }

    startCamera();

    return () => {
      active = false;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    };
  }, []);

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    canvas.getContext("2d").drawImage(video, 0, 0);

    setPreview(canvas.toDataURL("image/jpeg", 0.9));

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  };

  const usePhoto = async () => {
    const response = await fetch(preview);
    const blob = await response.blob();

    const file = new File(
      [blob],
      `purchase-bill-${Date.now()}.jpg`,
      { type: "image/jpeg" }
    );

    onCapture(file);
  };

  return (
    <div className="camera-backdrop">
      <div className="camera-modal">
        <div className="camera-heading">
          <h2>Capture Purchase Bill</h2>
          <button onClick={onClose}><X /></button>
        </div>

        {error ? (
          <p className="camera-error">{error}</p>
        ) : preview ? (
          <img src={preview} alt="Captured bill" className="camera-preview" />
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
              <Camera size={18} /> Capture Photo
            </button>
          )}

          {preview && (
            <>
              <button onClick={() => setPreview("")}>
                <RotateCcw size={18} /> Retake
              </button>

              <button onClick={usePhoto}>
                <CheckCircle size={18} /> Use This Photo
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CameraCapture;
