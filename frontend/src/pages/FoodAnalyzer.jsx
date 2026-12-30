import React, { useState } from 'react';
import api from '../api';
import { motion } from 'framer-motion';
import { Camera, Upload, X, Apple, Heart, Info, CheckCircle2, Sparkles, RefreshCw } from 'lucide-react';
import { Button, Card, Badge, AnimatedCounter } from '../components/ui';
import { displayType, easeOut } from '../components/motion';
import MacroBar from '../components/MacroBar';
import PageHeader from '../components/PageHeader';
import { PageContainer } from '../components/PageContainer';

// A line passing over the photo for as long as the answer takes.
const Scanning = () => (
  <div className="absolute inset-0 bg-[#10241B]/35 grid place-items-center" role="status">
    <motion.div
      aria-hidden="true"
      className="absolute inset-x-3 h-1 rounded-full bg-turmeric"
      initial={{ top: '4%' }}
      animate={{ top: ['4%', '95%', '4%'] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
    />
    <span className="relative px-4 py-2 rounded-full bg-[#10241B] text-white text-base font-semibold">Looking at your plate</span>
  </div>
);

const FoodAnalyzer = () => {
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const processFile = (file) => {
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError('Image size should be less than 5MB');
        return;
      }
      setSelectedImage(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null);
      setError(null);
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files?.[0];
    processFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);

    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      processFile(file);
    }
  };

  const analyzeFood = async () => {
    if (!selectedImage) return;

    setAnalyzing(true);
    setError(null);

    const formData = new FormData();
    formData.append('image', selectedImage);

    try {
      const response = await api.post('/api/food/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to analyze image. Please try again with a clearer photo.');
      console.error('Analysis error:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const resetAnalyzer = () => {
    setSelectedImage(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  return (
    <PageContainer className="py-8 lg:py-10 space-y-8">
      <PageHeader title="Scan your plate">
        Take a photo of your food to get the dish and an estimate of its calories, protein, carbs and fat.
      </PageHeader>

      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* ─── UPLOAD / SCAN AREA (Left 5 cols) ────────────────────────── */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="p-6 sm:p-8">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2.5">
              <Camera className="w-5 h-5 text-cyan-500" />
              <span>Your photo</span>
            </h2>

            {!previewUrl ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => document.getElementById('foodFileInput')?.click()}
                className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 lg:p-14 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-3.5 ${
                  isDragOver
                    ? 'border-cyan-500 bg-cyan-500/10'
                    : 'border-slate-300 dark:border-white/15 hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shadow-inner">
                  <Upload className="w-8 h-8" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                    Drop a photo of your food here
                  </p>
                  <p className="text-xs text-slate-400 mt-1">or click to choose one</p>
                </div>
                <Badge variant="neutral" size="sm">
                  JPG, PNG or WebP, up to 5 MB
                </Badge>
                <input
                  id="foodFileInput"
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelect}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="space-y-4">
                {/* Image preview with scanning laser overlay */}
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900">
                  <img
                    src={previewUrl}
                    alt="Selected food preview"
                    className="w-full h-full object-cover"
                  />

                  {analyzing && <Scanning />}

                  {!analyzing && (
                    <button
                      type="button"
                      onClick={resetAnalyzer}
                      aria-label="Remove image"
                      className="absolute top-3 right-3 p-1.5 rounded-xl bg-slate-950/70 backdrop-blur-md text-white hover:bg-rose-600 transition-colors shadow-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Analyze Trigger */}
                <Button
                  variant="primary"
                  size="lg"
                  onClick={analyzeFood}
                  isLoading={analyzing}
                  disabled={analyzing}
                  leftIcon={Sparkles}
                  className="w-full justify-center text-sm font-bold"
                >
                  {analyzing ? 'Scanning' : 'Scan this photo'}
                </Button>
              </div>
            )}

            {error && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium">
                {error}
              </div>
            )}
          </Card>
        </div>

        {/* ─── ANALYSIS RESULTS (Right 7 cols) ─────────────────────────── */}
        <div className="lg:col-span-7">
          {!result ? (
            <Card className="p-8 sm:p-12 text-center min-h-[16rem] lg:min-h-[30rem] flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 flex items-center justify-center mb-4 shadow-inner">
                <Apple className="w-8 h-8" />
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2">
                Your result shows up here
              </h3>
              <p className="text-base text-slate-500 dark:text-slate-400 max-w-sm leading-relaxed">
                One dish in good light, seen from above, gives the best estimate.
              </p>
            </Card>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: easeOut }}
              className="space-y-4"
            >
              <h2 className="text-4xl font-extrabold leading-none text-ink capitalize" style={displayType}>
                {result.foodName}
              </h2>

              <Card className="p-5 sm:p-8">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                  <h3 className="text-xl font-bold text-ink">In 100 g</h3>
                  <p className="text-3xl font-extrabold text-ink" style={displayType}>
                    <AnimatedCounter value={result.nutrients?.calories || 0} suffix=" kcal" />
                  </p>
                </div>
                <MacroBar
                  protein={result.nutrients?.protein}
                  carbs={result.nutrients?.carbs}
                  fats={result.nutrients?.fats}
                  className="mt-5"
                />
              </Card>

              {/* Health Benefits */}
              {result.benefits && result.benefits.length > 0 && (
                <Card className="p-6 sm:p-8">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2.5 mb-4">
                    <Heart className="w-4 h-4 text-emerald-500" />
                    <span>Why it is good for you</span>
                  </h3>
                  <div className="space-y-2.5">
                    {result.benefits.map((b, i) => (
                      <div
                        key={i}
                        className="p-3.5 sm:p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-white/5 flex items-start gap-3 text-base text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* Additional Information */}
              {result.additionalInfo && (
                <Card className="p-6 sm:p-7 border-cyan-500/20 bg-cyan-500/5">
                  <h4 className="text-base font-bold text-ink mb-1.5 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" />
                    <span>Good to know</span>
                  </h4>
                  <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {result.additionalInfo}
                  </p>
                </Card>
              )}

              <Button
                variant="secondary"
                size="md"
                onClick={resetAnalyzer}
                leftIcon={RefreshCw}
                className="w-full justify-center"
              >
                Scan something else
              </Button>
            </motion.div>
          )}
        </div>
      </div>
    </PageContainer>
  );
};

export default FoodAnalyzer;
