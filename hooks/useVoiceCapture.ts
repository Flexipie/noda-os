"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface UseVoiceCaptureReturn {
  isRecording: boolean;
  transcript: string;
  isSupported: boolean;
  error: string | null;
  startRecording: () => void;
  stopRecording: () => void;
}

/**
 * Hook to capture voice input using Web Speech API
 * Note: This works in Chrome, Edge, and Safari (not Firefox)
 */
export function useVoiceCapture(): UseVoiceCaptureReturn {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Check browser support
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;
      setIsSupported(!!SpeechRecognition);

      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = "en-US";

        // Handle results
        recognitionRef.current.onresult = (event: any) => {
          let finalTranscript = "";
          let interimTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcriptPiece = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += transcriptPiece + " ";
            } else {
              interimTranscript += transcriptPiece;
            }
          }

          setTranscript((prev) => prev + finalTranscript + interimTranscript);
        };

        // Handle errors
        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          setError(`Speech recognition error: ${event.error}`);
          setIsRecording(false);
        };

        // Handle end
        recognitionRef.current.onend = () => {
          setIsRecording(false);
        };
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const startRecording = useCallback(() => {
    if (!isSupported) {
      setError("Speech recognition is not supported in this browser");
      return;
    }

    try {
      setTranscript("");
      setError(null);
      setIsRecording(true);
      recognitionRef.current?.start();
    } catch (err) {
      console.error("Error starting speech recognition:", err);
      setError("Failed to start recording");
      setIsRecording(false);
    }
  }, [isSupported]);

  const stopRecording = useCallback(() => {
    try {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } catch (err) {
      console.error("Error stopping speech recognition:", err);
    }
  }, []);

  return {
    isRecording,
    transcript,
    isSupported,
    error,
    startRecording,
    stopRecording,
  };
}
