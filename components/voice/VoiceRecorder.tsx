"use client";

import { useEffect } from "react";
import { useVoiceCapture } from "@/hooks/useVoiceCapture";
import { useStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function VoiceRecorder() {
  const {
    isRecording,
    transcript,
    isSupported,
    error,
    startRecording,
    stopRecording,
  } = useVoiceCapture();
  const { addNode, currentParentId, voiceRecordingActive, startVoiceRecording, stopVoiceRecording } = useStore();
  const router = useRouter();

  // Watch store state and sync with recording state
  useEffect(() => {
    if (voiceRecordingActive && !isRecording) {
      startRecording();
    } else if (!voiceRecordingActive && isRecording) {
      stopRecording();
    }
  }, [voiceRecordingActive, isRecording, startRecording, stopRecording]);

  // Auto-create note when recording stops and there's a transcript
  useEffect(() => {
    if (!isRecording && transcript.trim()) {
      createNoteFromTranscript();
    }
  }, [isRecording, transcript]);

  const createNoteFromTranscript = async () => {
    if (!transcript.trim()) return;

    try {
      const newNote = await addNode({
        type: "note",
        title: transcript.slice(0, 50) + (transcript.length > 50 ? "..." : ""),
        content: transcript,
        parentId: currentParentId,
      });
      router.push(`/node/${newNote.id}`);
    } catch (err) {
      console.error("Failed to create note from transcript:", err);
    }
  };

  const handleToggleRecording = () => {
    if (voiceRecordingActive) {
      stopVoiceRecording();
    } else {
      startVoiceRecording();
    }
  };

  // Don't render if not supported
  if (!isSupported) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Error message */}
      {error && (
        <div className="absolute bottom-full mb-2 right-0 bg-destructive text-destructive-foreground px-3 py-2 rounded-md text-sm flex items-center gap-2 whitespace-nowrap">
          <AlertCircle className="h-4 w-4" />
          {error}
        </div>
      )}

      {/* Transcript preview */}
      {isRecording && transcript && (
        <div className="absolute bottom-full mb-2 right-0 bg-background border rounded-md p-3 max-w-xs shadow-lg">
          <p className="text-sm text-muted-foreground mb-1">Recording...</p>
          <p className="text-sm line-clamp-3">{transcript}</p>
        </div>
      )}

      {/* Recording button */}
      <Button
        size="lg"
        className={cn(
          "h-14 w-14 rounded-full shadow-lg transition-all",
          isRecording
            ? "bg-destructive hover:bg-destructive/90 animate-pulse"
            : "bg-primary hover:bg-primary/90"
        )}
        onClick={handleToggleRecording}
        title={isRecording ? "Stop recording" : "Start voice recording"}
      >
        {isRecording ? (
          <MicOff className="h-6 w-6" />
        ) : (
          <Mic className="h-6 w-6" />
        )}
      </Button>

      {/* Recording indicator */}
      {isRecording && (
        <div className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full animate-pulse" />
      )}
    </div>
  );
}
