import { useCallback, useEffect, useRef, useState } from 'react';
import { getPresetById, PRESETS, toProcessingOptions } from '../config/presets';
import { loadImage, processImage } from '../lib/imageProcessor';
import type { DocumentPreset, ProcessingOptions, ProcessResult } from '../types/spec';

export function useDocumentProcessor() {
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);
  const [options, setOptions] = useState<ProcessingOptions>(() => toProcessingOptions(PRESETS[0]));
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessResult | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const seqRef = useRef(0);
  const sourceUrlRef = useRef<string | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const activePreset: DocumentPreset = getPresetById(activePresetId);

  // Revoke object URLs on unmount
  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    };
  }, []);

  // Reprocess whenever sourceImage or options change (debounced)
  useEffect(() => {
    if (!sourceImage) return;
    const seq = ++seqRef.current;

    const timer = window.setTimeout(async () => {
      setIsProcessing(true);
      setError(null);
      try {
        const res = await processImage(sourceImage, options);
        if (seq !== seqRef.current) return;

        if (outputUrlRef.current) {
          URL.revokeObjectURL(outputUrlRef.current);
        }
        const nextUrl = URL.createObjectURL(res.blob);
        outputUrlRef.current = nextUrl;
        setResult(res);
        setOutputUrl(nextUrl);
      } catch (err) {
        if (seq !== seqRef.current) return;
        setError(err instanceof Error ? err.message : 'Something went wrong while processing.');
      } finally {
        if (seq === seqRef.current) {
          setIsProcessing(false);
        }
      }
    }, 100);

    return () => window.clearTimeout(timer);
  }, [sourceImage, options]);

  const selectPreset = useCallback((id: string) => {
    const preset = getPresetById(id);
    setActivePresetId(preset.id);
    setOptions(toProcessingOptions(preset));
  }, []);

  const updateOption = useCallback(
    <K extends keyof ProcessingOptions>(key: K, value: ProcessingOptions[K]) => {
      setOptions((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetToPreset = useCallback(() => {
    setOptions(toProcessingOptions(getPresetById(activePresetId)));
  }, [activePresetId]);

  const handleFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, or WebP).');
      return;
    }
    setError(null);
    try {
      const img = await loadImage(file);
      if (sourceUrlRef.current) {
        URL.revokeObjectURL(sourceUrlRef.current);
      }
      const nextUrl = URL.createObjectURL(file);
      sourceUrlRef.current = nextUrl;
      setSourceFile(file);
      setSourceImage(img);
      setSourceUrl(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read image.');
    }
  }, []);

  // Global clipboard paste support (Ctrl+V / Cmd+V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void handleFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFile]);

  return {
    activePreset,
    activePresetId,
    options,
    sourceFile,
    sourceUrl,
    result,
    outputUrl,
    isProcessing,
    error,
    selectPreset,
    updateOption,
    resetToPreset,
    handleFile,
  };
}
