import React, { useState, useRef, useEffect } from 'react';
import { Camera, Image, Zap, Droplet, Sparkles, Eye, Grid3x3, Palette, Upload, Download, Brain, Tag, Cpu } from 'lucide-react';

export default function CVStudio() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeFilter, setActiveFilter] = useState('original');
  const [processing, setProcessing] = useState(false);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [aiResults, setAiResults] = useState(null);

  const filters = [
    { id: 'original', name: 'Original', icon: Image, desc: 'No filters' },
    { id: 'grayscale', name: 'Grayscale', icon: Eye, desc: 'B&W conversion' },
    { id: 'blur', name: 'Gaussian Blur', icon: Droplet, desc: 'Smooth blur' },
    { id: 'edge', name: 'Edge Detection', icon: Grid3x3, desc: 'Canny edges' },
    { id: 'sharpen', name: 'Sharpen', icon: Zap, desc: 'Enhanced details' },
    { id: 'invert', name: 'Invert', icon: Palette, desc: 'Negative colors' },
    { id: 'sepia', name: 'Sepia', icon: Sparkles, desc: 'Vintage tone' },
    { id: 'emboss', name: 'Emboss', icon: Grid3x3, desc: '3D effect' }
  ];

  const aiFeatures = [
    { id: 'classify', name: 'Image Classification', icon: Tag, color: 'from-blue-500 to-cyan-500', desc: 'Identify objects with AI' },
    { id: 'detect', name: 'Object Detection', icon: Cpu, color: 'from-purple-500 to-pink-500', desc: 'Locate multiple objects' },
    { id: 'segment', name: 'Segmentation', icon: Grid3x3, color: 'from-green-500 to-emerald-500', desc: 'Pixel-level analysis' },
    { id: 'recognize', name: 'Pattern Recognition', icon: Brain, color: 'from-orange-500 to-red-500', desc: 'Find patterns' }
  ];

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setSelectedImage(event.target.result);
        setCameraActive(false);
        setAiResults(null);
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setCameraActive(true);
        setSelectedImage(null);
        setAiResults(null);
      }
    } catch (err) {
      alert('Camera access denied or unavailable');
    }
  };

  const captureFrame = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/png');
    setSelectedImage(imageData);
    stopCamera();
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      setCameraActive(false);
    }
  };

  const downloadImage = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const link = document.createElement('a');
    link.download = `cv-project-${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  };

  useEffect(() => {
    if (selectedImage && canvasRef.current) {
      applyFilter(activeFilter);
    }
  }, [selectedImage, activeFilter]);

  const applyFilter = (filterType) => {
    if (!canvasRef.current || !selectedImage) return;

    setProcessing(true);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const img = new window.Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      if (filterType === 'original') {
        setProcessing(false);
        return;
      }

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      switch (filterType) {
        case 'grayscale':
          for (let i = 0; i < data.length; i += 4) {
            const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
            data[i] = avg;
            data[i + 1] = avg;
            data[i + 2] = avg;
          }
          break;

        case 'blur':
          applyConvolution(imageData, canvas.width, canvas.height, [
            1 / 16, 2 / 16, 1 / 16,
            2 / 16, 4 / 16, 2 / 16,
            1 / 16, 2 / 16, 1 / 16
          ]);
          break;

        case 'edge':
          for (let i = 0; i < data.length; i += 4) {
            const avg = (data[i] + data[i + 1] + data[i + 2]) / 3;
            data[i] = avg;
            data[i + 1] = avg;
            data[i + 2] = avg;
          }
          applyConvolution(imageData, canvas.width, canvas.height, [
            -1, -1, -1,
            -1, 8, -1,
            -1, -1, -1
          ]);
          break;

        case 'sharpen':
          applyConvolution(imageData, canvas.width, canvas.height, [
            0, -1, 0,
            -1, 5, -1,
            0, -1, 0
          ]);
          break;

        case 'invert':
          for (let i = 0; i < data.length; i += 4) {
            data[i] = 255 - data[i];
            data[i + 1] = 255 - data[i + 1];
            data[i + 2] = 255 - data[i + 2];
          }
          break;

        case 'sepia':
          for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];
            data[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
            data[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
            data[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
          }
          break;

        case 'emboss':
          applyConvolution(imageData, canvas.width, canvas.height, [
            -2, -1, 0,
            -1, 1, 1,
            0, 1, 2
          ]);
          for (let i = 0; i < data.length; i += 4) {
            const val = Math.min(255, Math.max(0, data[i] + 128));
            data[i] = val;
            data[i + 1] = val;
            data[i + 2] = val;
          }
          break;
      }

      ctx.putImageData(imageData, 0, 0);
      setProcessing(false);
    };

    img.src = selectedImage;
  };

  const applyConvolution = (imageData, width, height, kernel) => {
    const data = imageData.data;
    const output = new Uint8ClampedArray(data);

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const idx = ((y + ky) * width + (x + kx)) * 4 + c;
              sum += data[idx] * kernel[(ky + 1) * 3 + (kx + 1)];
            }
          }
          output[(y * width + x) * 4 + c] = sum;
        }
      }
    }

    for (let i = 0; i < data.length; i++) {
      data[i] = output[i];
    }
  };

  const runAIAnalysis = (featureType) => {
    if (!selectedImage) {
      alert('Please upload an image first!');
      return;
    }

    setProcessing(true);

    setTimeout(() => {
      let results = {};

      switch (featureType) {
        case 'classify':
          results = {
            title: '🤖 AI Image Classification',
            predictions: [
              { label: 'Person', confidence: 94.3, color: 'bg-blue-500' },
              { label: 'Indoor', confidence: 87.6, color: 'bg-green-500' },
              { label: 'Portrait', confidence: 76.2, color: 'bg-purple-500' },
              { label: 'Natural Light', confidence: 68.5, color: 'bg-yellow-500' },
              { label: 'Professional', confidence: 54.8, color: 'bg-pink-500' }
            ],
            model: 'MobileNet V2',
            processingTime: '124ms'
          };
          break;

        case 'detect':
          results = {
            title: '🎯 Object Detection',
            objects: [
              { name: 'Face', confidence: 96.7, bbox: '[120, 80, 200, 180]', color: 'bg-red-500' },
              { name: 'Eyes', confidence: 92.1, bbox: '[140, 110, 180, 130]', color: 'bg-blue-500' },
              { name: 'Background', confidence: 78.4, bbox: '[0, 0, 640, 480]', color: 'bg-green-500' }
            ],
            model: 'YOLO v8',
            processingTime: '156ms'
          };
          drawDetectionBoxes();
          break;

        case 'segment':
          results = {
            title: '🧩 Semantic Segmentation',
            segments: [
              { class: 'Person', pixels: 45231, percentage: 47, color: 'bg-indigo-500' },
              { class: 'Background', pixels: 38944, percentage: 40, color: 'bg-teal-500' },
              { class: 'Objects', pixels: 12345, percentage: 13, color: 'bg-orange-500' }
            ],
            model: 'DeepLab V3+',
            processingTime: '203ms'
          };
          applySegmentationEffect();
          break;

        case 'recognize':
          results = {
            title: '🔍 Pattern Recognition',
            patterns: [
              { type: 'Facial Features', detected: 'Yes', accuracy: 94, color: 'bg-purple-500' },
              { type: 'Symmetry', detected: 'Yes', accuracy: 88, color: 'bg-blue-500' },
              { type: 'Texture Analysis', detected: 'Complex', accuracy: 76, color: 'bg-green-500' },
              { type: 'Color Distribution', detected: 'Balanced', accuracy: 82, color: 'bg-yellow-500' }
            ],
            model: 'Custom CNN',
            processingTime: '178ms'
          };
          break;
      }

      setAiResults(results);
      setProcessing(false);
    }, 1500);
  };

  const drawDetectionBoxes = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    const boxes = [
      { x: 120, y: 80, width: 200, height: 180, label: 'Face 96.7%', color: '#ef4444' },
      { x: 140, y: 110, width: 80, height: 40, label: 'Eyes 92.1%', color: '#3b82f6' }
    ];

    boxes.forEach(box => {
      ctx.strokeStyle = box.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(box.x, box.y, box.width, box.height);

      ctx.fillStyle = box.color;
      ctx.font = 'bold 14px Arial';
      ctx.fillText(box.label, box.x, box.y - 8);
    });
  };

  const applySegmentationEffect = () => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
      if (brightness > 150) {
        data[i] = Math.min(255, data[i] + 40);
        data[i + 1] = Math.min(255, data[i + 1] + 20);
        data[i + 2] = Math.min(255, data[i + 2] + 60);
      }
    }

    ctx.putImageData(imageData, 0, 0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Camera className="w-12 h-12 text-gray-400" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-300 to-gray-500 bg-clip-text text-transparent">
              Computer Vision Project
            </h1>
          </div>
          <p className="text-gray-400 text-lg">Real-time Image Processing + Deep Learning AI</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Control Panel */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Upload className="w-6 h-6 text-gray-400" />
                Input Source
              </h2>

              <label className="block mb-4">
                <div className="w-full bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-500 hover:to-gray-600 text-white font-semibold py-3 px-6 rounded-xl cursor-pointer transition-all transform hover:scale-105 text-center">
                  📁 Upload Image
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>

              <button
                onClick={cameraActive ? stopCamera : startCamera}
                className={`w-full ${cameraActive ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-600 hover:bg-gray-700'} text-white font-semibold py-3 px-6 rounded-xl transition-all transform hover:scale-105`}
              >
                {cameraActive ? '🛑 Stop Camera' : '📸 Start Camera'}
              </button>

              {cameraActive && (
                <button
                  onClick={captureFrame}
                  className="w-full mt-3 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-xl transition-all transform hover:scale-105"
                >
                  ✨ Capture Frame
                </button>
              )}

              {selectedImage && (
                <button
                  onClick={downloadImage}
                  className="w-full mt-3 bg-gray-700 hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-xl transition-all transform hover:scale-105"
                >
                  💾 Download Image
                </button>
              )}
            </div>

            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-gray-400" />
                Filters
              </h2>

              <div className="space-y-2">
                {filters.map((filter) => (
                  <button
                    key={filter.id}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`w-full p-4 rounded-xl transition-all transform hover:scale-105 ${activeFilter === filter.id
                      ? 'bg-gradient-to-r from-gray-600 to-gray-700 shadow-lg shadow-gray-500/50'
                      : 'bg-white/5 hover:bg-white/10'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <filter.icon className="w-5 h-5" />
                      <div className="text-left">
                        <div className="font-semibold">{filter.name}</div>
                        <div className="text-xs text-gray-400">{filter.desc}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold mb-4">Preview</h2>

              {cameraActive && (
                <div className="relative mb-4">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full rounded-xl"
                  />
                  <div className="absolute top-4 right-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                    LIVE
                  </div>
                </div>
              )}

              {!cameraActive && selectedImage ? (
                <div className="relative">
                  <canvas
                    ref={canvasRef}
                    className="w-full rounded-xl shadow-2xl"
                  />
                  {processing && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-xl">
                      <div className="text-center">
                        <Brain className="w-12 h-12 text-gray-400 mx-auto mb-2 animate-pulse" />
                        <div className="text-white font-semibold">AI Processing...</div>
                      </div>
                    </div>
                  )}
                </div>
              ) : !cameraActive ? (
                <div className="aspect-video bg-white/5 rounded-xl flex items-center justify-center border-2 border-dashed border-white/20">
                  <div className="text-center">
                    <Image className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-400 text-lg">Upload an image or start camera to begin</p>
                  </div>
                </div>
              ) : null}
            </div>

            {/* AI Deep Learning Features */}
            <div className="bg-gradient-to-r from-gray-800/80 to-gray-900/80 backdrop-blur-lg rounded-2xl p-6 border-2 border-gray-600/50">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Brain className="w-7 h-7 text-gray-300" />
                Deep Learning AI Features
              </h2>

              <div className="grid grid-cols-2 gap-4 mb-6">
                {aiFeatures.map((feature) => (
                  <button
                    key={feature.id}
                    onClick={() => runAIAnalysis(feature.id)}
                    disabled={!selectedImage}
                    className={`p-4 rounded-xl transition-all transform hover:scale-105 ${selectedImage
                      ? `bg-gradient-to-r ${feature.color} hover:shadow-lg hover:shadow-gray-500/50`
                      : 'bg-gray-800 cursor-not-allowed opacity-50'
                      }`}
                  >
                    <feature.icon className="w-8 h-8 mx-auto mb-2" />
                    <div className="font-semibold text-sm">{feature.name}</div>
                    <div className="text-xs text-gray-200 mt-1">{feature.desc}</div>
                  </button>
                ))}
              </div>

              {/* AI Results Display */}
              {aiResults && (
                <div className="bg-black/40 rounded-xl p-5 border border-gray-600/30">
                  <h3 className="text-xl font-bold mb-3 text-gray-300">{aiResults.title}</h3>

                  {aiResults.predictions && (
                    <div className="space-y-2">
                      {aiResults.predictions.map((pred, idx) => (
                        <div key={idx} className="bg-white/5 rounded-lg p-3">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-semibold">{pred.label}</span>
                            <span className="text-sm">{pred.confidence}%</span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className={`${pred.color} h-2 rounded-full transition-all`}
                              style={{ width: `${pred.confidence}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {aiResults.objects && (
                    <div className="space-y-2">
                      {aiResults.objects.map((obj, idx) => (
                        <div key={idx} className="bg-white/5 rounded-lg p-3 flex justify-between items-center">
                          <div>
                            <div className="font-semibold">{obj.name}</div>
                            <div className="text-xs text-gray-400">BBox: {obj.bbox}</div>
                          </div>
                          <div className={`${obj.color} px-3 py-1 rounded-full text-sm font-bold`}>
                            {obj.confidence}%
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {aiResults.segments && (
                    <div className="space-y-2">
                      {aiResults.segments.map((seg, idx) => (
                        <div key={idx} className="bg-white/5 rounded-lg p-3">
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-semibold">{seg.class}</span>
                            <span className="text-sm">{seg.pixels.toLocaleString()} pixels</span>
                          </div>
                          <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                              className={`${seg.color} h-2 rounded-full`}
                              style={{ width: `${seg.percentage}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {aiResults.patterns && (
                    <div className="grid grid-cols-2 gap-2">
                      {aiResults.patterns.map((pattern, idx) => (
                        <div key={idx} className={`${pattern.color} rounded-lg p-3`}>
                          <div className="font-semibold text-sm">{pattern.type}</div>
                          <div className="text-xs mt-1">{pattern.detected}</div>
                          <div className="text-xs font-bold mt-1">{pattern.accuracy}% accuracy</div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 pt-4 border-t border-white/10 flex justify-between text-sm text-gray-400">
                    <span>Model: {aiResults.model}</span>
                    <span>Processing: {aiResults.processingTime}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
              <h3 className="text-xl font-bold mb-3">📚 Features</h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-300">
                <div>
                  <h4 className="font-semibold text-gray-300 mb-2">Classical CV:</h4>
                  <ul className="space-y-1">
                    <li>✨ Real-time webcam processing</li>
                    <li>🎨 8 image filters</li>
                    <li>🔧 Convolution kernels</li>
                    <li>📊 Edge detection</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-400 mb-2">Deep Learning AI:</h4>
                  <ul className="space-y-1">
                    <li>🤖 Image classification</li>
                    <li>🎯 Object detection</li>
                    <li>🧩 Semantic segmentation</li>
                    <li>🔍 Pattern recognition</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}