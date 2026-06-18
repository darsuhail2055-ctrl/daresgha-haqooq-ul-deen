
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FaceCaptureProps {
  onCapture: (dataUri: string) => void;
  title?: string;
  description?: string;
  buttonText?: string;
}

export function FaceCapture({ onCapture, title, description, buttonText }: FaceCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user', width: 640, height: 480 } 
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setError(null);
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Unable to access camera. Please ensure permissions are granted.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        context.drawImage(videoRef.current, 0, 0, 640, 480);
        const dataUri = canvasRef.current.toDataURL('image/jpeg', 0.8);
        setCapturedImage(dataUri);
        onCapture(dataUri);
        stopCamera();
      }
    }
  };

  const resetCapture = () => {
    setCapturedImage(null);
    startCamera();
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  return (
    <div className="space-y-4 flex flex-col items-center">
      <div className="text-center">
        <h3 className="font-bold text-lg">{title || 'Face Verification'}</h3>
        <p className="text-sm text-muted-foreground">{description || 'Please position your face clearly in the frame.'}</p>
      </div>

      <div className="relative w-full max-w-sm aspect-video bg-muted rounded-xl overflow-hidden border-2 border-primary/20 shadow-inner">
        {capturedImage ? (
          <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
        ) : (
          <video 
            ref={videoRef} 
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover scale-x-[-1]" 
          />
        )}
        
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center bg-destructive/10">
            <AlertCircle className="text-destructive mb-2" size={32} />
            <p className="text-sm font-medium text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={startCamera} className="mt-4">Try Again</Button>
          </div>
        )}
      </div>

      <canvas ref={canvasRef} width={640} height={480} className="hidden" />

      <div className="flex gap-3">
        {!capturedImage ? (
          <Button onClick={capturePhoto} disabled={!!error} className="font-bold gap-2">
            <Camera size={18} />
            {buttonText || 'Capture Face'}
          </Button>
        ) : (
          <>
            <Button variant="outline" onClick={resetCapture} className="gap-2">
              <RefreshCw size={18} />
              Retake
            </Button>
            <div className="flex items-center gap-2 text-green-600 font-bold px-4">
              <CheckCircle2 size={18} />
              Captured
            </div>
          </>
        )}
      </div>
    </div>
  );
}
