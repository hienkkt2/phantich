/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from "react";
import { GoogleGenAI, Type } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Upload, 
  Sparkles, 
  Target, 
  Copy, 
  Check, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  Loader2,
  Facebook,
  ArrowRight,
  RefreshCw,
  Zap,
  Trash2,
  Settings,
  Phone,
  Key,
  Info,
  HelpCircle,
  ShieldCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

// Default AI instance using environment variable
const defaultAi = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface AdCopy {
  hook: string;
  body: string;
  cta: string;
}

interface Targeting {
  demographics: {
    age: string;
    gender: string;
    location: string;
  };
  interests: string[];
  behaviors: string[];
  lookalikeSuggestions: string;
}

interface AnalysisResult {
  type: 'product' | 'competitor' | 'report';
  productName: string;
  keyFeatures: string[];
  targetAudience: string;
  adCopies?: {
    emotional: AdCopy;
    benefitDriven: AdCopy;
    direct: AdCopy;
  };
  targeting?: Targeting;
  competitorInsights?: {
    strengths: string[];
    weaknesses: string[];
    improvementSuggestions: string[];
  };
  reportInsights?: {
    metrics: { name: string; value: string; status: 'good' | 'bad' | 'neutral' }[];
    summary: string;
    recommendations: string[];
  };
}

interface HistoryItem {
  id: string;
  timestamp: number;
  result: AnalysisResult;
  previewUrl: string | null;
  mediaType?: string;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'product' | 'competitor' | 'report'>('product');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Settings state
  const [phoneNumber, setPhoneNumber] = useState("");
  const [customApiKey, setCustomApiKey] = useState("");
  const [targetRegion, setTargetRegion] = useState("");
  const [referenceFormat, setReferenceFormat] = useState("");

  // Handle paste from clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf("image") !== -1) {
            const blob = items[i].getAsFile();
            if (blob) {
              if (blob.size > 20 * 1024 * 1024) {
                toast.error("File quá lớn. Vui lòng chọn file dưới 20MB.");
                return;
              }
              setFile(blob);
              setPreviewUrl(URL.createObjectURL(blob));
              setResult(null);
              toast.success("Đã dán ảnh từ bộ nhớ tạm!");
            }
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Load settings and history from localStorage
  useEffect(() => {
    const savedPhone = localStorage.getItem("fb_ads_phone");
    const savedKey = localStorage.getItem("fb_ads_api_key");
    const savedRegion = localStorage.getItem("fb_ads_region");
    const savedFormat = localStorage.getItem("fb_ads_format");
    const savedHistory = localStorage.getItem("fb_ads_history");
    
    if (savedPhone) setPhoneNumber(savedPhone);
    if (savedKey) setCustomApiKey(savedKey);
    if (savedRegion) setTargetRegion(savedRegion);
    if (savedFormat) setReferenceFormat(savedFormat);
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save settings to localStorage
  const handleSaveSettings = () => {
    localStorage.setItem("fb_ads_phone", phoneNumber);
    localStorage.setItem("fb_ads_api_key", customApiKey);
    localStorage.setItem("fb_ads_region", targetRegion);
    localStorage.setItem("fb_ads_format", referenceFormat);
    toast.success("Đã lưu cấu hình!");
  };

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem("fb_ads_history", JSON.stringify(history));
  }, [history]);

  const addToHistory = (newResult: AnalysisResult, url: string | null, type?: string) => {
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      result: newResult,
      previewUrl: url,
      mediaType: type
    };
    setHistory(prev => [newItem, ...prev].slice(0, 10)); // Keep last 10
  };

  const loadFromHistory = (item: HistoryItem) => {
    setResult(item.result);
    setPreviewUrl(item.previewUrl);
    setAnalysisMode(item.result.type);
    // We don't have the File object anymore, but we have the mediaType
    toast.info("Đã tải lại chiến dịch từ lịch sử");
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
    toast.info("Đã xóa lịch sử");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 20 * 1024 * 1024) {
        toast.error("File quá lớn. Vui lòng chọn file dưới 20MB.");
        return;
      }
      setFile(selectedFile);
      setPreviewUrl(URL.createObjectURL(selectedFile));
      setResult(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(",")[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const analyzeProduct = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    try {
      const base64Data = await fileToBase64(file);
      const mimeType = file.type;

      // Use custom API key if provided, otherwise fallback to default
      const aiInstance = customApiKey ? new GoogleGenAI({ apiKey: customApiKey }) : defaultAi;

      const prompt = analysisMode === 'product' 
      ? `Analyze this product ${file.type.startsWith('image/') ? 'image' : 'video'}. 
      1. Identify the product, its key features, and target audience.
      2. Generate 3 variations of Facebook Ad copy in Vietnamese:
         - emotional: Emotional/Storytelling.
         - benefitDriven: Benefit-driven/Problem-solving.
         - direct: Short/Punchy/Direct.
         Each copy should include a Hook, Body, and Call to Action (CTA).
         ${phoneNumber ? `IMPORTANT: Include the contact phone number "${phoneNumber}" naturally in the Body or CTA of each copy.` : ""}
         ${referenceFormat ? `SAMPLE REFERENCE CONTENT: Follow the style, structure, and tone of this sample: "${referenceFormat}".` : ""}
         CRITICAL FORMATTING: Use REAL newline characters for line breaks. DO NOT output the literal characters "\\n". Use emojis to make it engaging. Ensure the content is ready to copy and paste directly to Facebook.
      3. Suggest effective Facebook targeting in Vietnamese:
         - Demographics (Age, Gender, Location). ${targetRegion ? `IMPORTANT: The user wants to target the region: "${targetRegion}". Please list specific provinces, cities, or areas within this region that are most suitable for this product.` : "Suggest suitable locations in Vietnam."}
         - Interests (Specific interests to target).
         - Behaviors.
         - Lookalike audience suggestions.
      Return the response in a structured JSON format.`
      : analysisMode === 'competitor'
      ? `Analyze this COMPETITOR'S Facebook Ad ${file.type.startsWith('image/') ? 'image' : 'video'}.
      1. Identify the product being advertised, its key selling points, and target audience.
      2. Analyze the ad's effectiveness:
         - strengths: What makes this ad good?
         - weaknesses: What could be better?
         - improvementSuggestions: How would you improve this ad to beat the competitor?
      3. Generate 3 BETTER variations of Facebook Ad copy in Vietnamese based on this analysis:
         - emotional, benefitDriven, direct.
         ${phoneNumber ? `IMPORTANT: Include the contact phone number "${phoneNumber}" naturally in the Body or CTA of each copy.` : ""}
         ${referenceFormat ? `SAMPLE REFERENCE CONTENT: Follow the style, structure, and tone of this sample: "${referenceFormat}".` : ""}
         CRITICAL FORMATTING: Use REAL newline characters for line breaks. DO NOT output the literal characters "\\n". Use emojis to make it engaging. Ensure the content is ready to copy and paste directly to Facebook.
      4. Suggest the competitor's likely targeting strategy in Vietnamese.
      Return the response in a structured JSON format.`
      : `Analyze this Facebook Ad Performance Report image.
      1. Extract key metrics (CTR, CPC, CPM, ROAS, Conversions, etc.) if visible.
      2. Provide a detailed analysis in Vietnamese:
         - metrics: A list of extracted metrics with their values and a status ('good', 'bad', or 'neutral') based on industry standards.
         - summary: A concise summary of the overall performance.
         - recommendations: Specific, actionable strategies to improve these metrics (e.g., "Increase budget for Ad Set A", "Change creative for Ad Set B due to low CTR").
      Return the response in a structured JSON format.`;

      const response = await aiInstance.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { data: base64Data, mimeType } }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              productName: { type: Type.STRING },
              keyFeatures: { type: Type.ARRAY, items: { type: Type.STRING } },
              targetAudience: { type: Type.STRING },
              adCopies: {
                type: Type.OBJECT,
                properties: {
                  emotional: {
                    type: Type.OBJECT,
                    properties: {
                      hook: { type: Type.STRING },
                      body: { type: Type.STRING },
                      cta: { type: Type.STRING }
                    },
                    required: ["hook", "body", "cta"]
                  },
                  benefitDriven: {
                    type: Type.OBJECT,
                    properties: {
                      hook: { type: Type.STRING },
                      body: { type: Type.STRING },
                      cta: { type: Type.STRING }
                    },
                    required: ["hook", "body", "cta"]
                  },
                  direct: {
                    type: Type.OBJECT,
                    properties: {
                      hook: { type: Type.STRING },
                      body: { type: Type.STRING },
                      cta: { type: Type.STRING }
                    },
                    required: ["hook", "body", "cta"]
                  }
                },
                required: ["emotional", "benefitDriven", "direct"]
              },
              targeting: {
                type: Type.OBJECT,
                properties: {
                  demographics: {
                    type: Type.OBJECT,
                    properties: {
                      age: { type: Type.STRING },
                      gender: { type: Type.STRING },
                      location: { type: Type.STRING }
                    },
                    required: ["age", "gender", "location"]
                  },
                  interests: { type: Type.ARRAY, items: { type: Type.STRING } },
                  behaviors: { type: Type.ARRAY, items: { type: Type.STRING } },
                  lookalikeSuggestions: { type: Type.STRING }
                },
                required: ["demographics", "interests", "behaviors", "lookalikeSuggestions"]
              },
              competitorInsights: {
                type: Type.OBJECT,
                properties: {
                  strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                  improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } }
                }
              },
              reportInsights: {
                type: Type.OBJECT,
                properties: {
                  metrics: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        value: { type: Type.STRING },
                        status: { type: Type.STRING, enum: ["good", "bad", "neutral"] }
                      },
                      required: ["name", "value", "status"]
                    }
                  },
                  summary: { type: Type.STRING },
                  recommendations: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ["metrics", "summary", "recommendations"]
              }
            },
            required: ["productName", "keyFeatures", "targetAudience"]
          }
        }
      });

      const parsedResult = JSON.parse(response.text || "{}") as AnalysisResult;
      parsedResult.type = analysisMode;
      setResult(parsedResult);
      addToHistory(parsedResult, previewUrl, file.type);
      toast.success("Phân tích hoàn tất!");
    } catch (error: any) {
      console.error("Analysis failed:", error);
      const errorMessage = error?.message || "";
      if (errorMessage.includes("API_KEY_INVALID")) {
        toast.error("API Key không hợp lệ. Vui lòng kiểm tra lại trong phần Cấu hình.");
      } else {
        toast.error("Có lỗi xảy ra trong quá trình phân tích. Vui lòng thử lại.");
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const AdPreview = ({ copy, mediaUrl, mediaType }: { copy: AdCopy, mediaUrl: string | null, mediaType: string | undefined }) => {
    return (
      <Card className="max-w-[500px] mx-auto border border-slate-200 shadow-sm bg-white rounded-lg overflow-hidden font-sans">
        <div className="p-3 flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
            ĐH
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Đình Hiển - FB Ads Pro</p>
            <p className="text-[10px] text-slate-500 flex items-center gap-1">
              Được tài trợ · <span className="w-1 h-1 bg-slate-500 rounded-full" /> <Facebook className="w-2.5 h-2.5" />
            </p>
          </div>
        </div>
        
        <div className="px-3 pb-3">
          <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
            {copy.hook}{"\n\n"}{copy.body}
          </p>
        </div>

        <div className="aspect-video bg-slate-100 relative overflow-hidden">
          {mediaUrl ? (
            mediaType?.startsWith('image/') ? (
              <img src={mediaUrl} alt="Ad Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <video src={mediaUrl} className="w-full h-full object-cover" />
            )
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-400">
              <ImageIcon className="w-8 h-8" />
            </div>
          )}
        </div>

        <div className="bg-slate-50 p-3 border-t flex items-center justify-between">
          <div className="flex-1 min-w-0 pr-4">
            <p className="text-[10px] text-slate-500 uppercase font-medium truncate">FBADSPRO.AI</p>
            <p className="text-sm font-bold text-slate-900 truncate">{copy.hook}</p>
          </div>
          <Button size="sm" className="bg-slate-200 hover:bg-slate-300 text-slate-900 font-bold text-xs px-4 h-8 rounded">
            {copy.cta.split(' ').slice(0, 2).join(' ') || 'Gửi tin nhắn'}
          </Button>
        </div>

        <div className="px-3 py-2 border-t flex items-center justify-around text-slate-500">
          <div className="flex items-center gap-1.5 text-xs font-semibold py-1 px-2 hover:bg-slate-100 rounded cursor-pointer">
            <Facebook className="w-4 h-4" /> Thích
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold py-1 px-2 hover:bg-slate-100 rounded cursor-pointer">
            <Copy className="w-4 h-4" /> Bình luận
          </div>
          <div className="flex items-center gap-1.5 text-xs font-semibold py-1 px-2 hover:bg-slate-100 rounded cursor-pointer">
            <RefreshCw className="w-4 h-4" /> Chia sẻ
          </div>
        </div>
      </Card>
    );
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success(`Đã sao chép ${label}`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-100">
      <Toaster position="top-center" />
      
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-200">
              <Facebook className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Đình Hiển - FB Ads Pro</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold">Tối ưu hóa quảng cáo AI</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-none px-3 py-1 hidden sm:flex">
              <Zap className="w-3 h-3 mr-1 fill-blue-700" /> AI Powered
            </Badge>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Config & Upload */}
          <div className="lg:col-span-4 space-y-6">
            {/* User Guide Card */}
            <Card className="border-none shadow-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white overflow-hidden relative">
              <div className="absolute -right-4 -bottom-4 opacity-10">
                <HelpCircle className="w-32 h-32" />
              </div>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Info className="w-5 h-5" />
                  Hướng dẫn sử dụng
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-blue-50 relative z-10">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold">1</div>
                  <p>Nhập <b>Số điện thoại</b> và <b>Khu vực</b> mục tiêu vào bảng cấu hình bên dưới.</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold">2</div>
                  <p>Tải lên <b>Hình ảnh</b> hoặc <b>Video</b> sản phẩm bạn muốn quảng bá.</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold">3</div>
                  <p>Nhấn <b>Tạo nội dung</b> và chờ AI phân tích (khoảng 5-10 giây).</p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 font-bold">4</div>
                  <p>Copy bài viết và áp dụng chiến lược target được AI gợi ý.</p>
                </div>
              </CardContent>
            </Card>

            {/* Config Card */}
            <Card className="border-none shadow-xl shadow-slate-200/50">
              <CardHeader className="pb-4 border-b">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="w-5 h-5 text-blue-600" />
                  Cấu hình chiến dịch
                </CardTitle>
                <CardDescription>Thiết lập thông tin cơ bản cho bài viết.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Phone className="w-3 h-3" /> Số điện thoại liên hệ
                  </Label>
                  <Input 
                    id="phone"
                    placeholder="Ví dụ: 0987.xxx.xxx"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    onBlur={handleSaveSettings}
                    className="border-slate-200 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region" className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Target className="w-3 h-3" /> Khu vực mục tiêu
                  </Label>
                  <Input 
                    id="region"
                    placeholder="Ví dụ: Miền Bắc, TP.HCM..."
                    value={targetRegion}
                    onChange={(e) => setTargetRegion(e.target.value)}
                    onBlur={handleSaveSettings}
                    className="border-slate-200 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="format" className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Info className="w-3 h-3" /> Nội dung mẫu tham khảo
                  </Label>
                  <Textarea 
                    id="format"
                    placeholder="Dán bài viết mẫu bạn muốn AI học theo vào đây..."
                    value={referenceFormat}
                    onChange={(e) => setReferenceFormat(e.target.value)}
                    onBlur={handleSaveSettings}
                    className="border-slate-200 focus:ring-blue-500 min-h-[100px] text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="apiKey" className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Key className="w-3 h-3" /> Gemini API Key (Tùy chọn)
                  </Label>
                  <Input 
                    id="apiKey"
                    type="password"
                    placeholder="Nhập API Key riêng của bạn"
                    value={customApiKey}
                    onChange={(e) => setCustomApiKey(e.target.value)}
                    onBlur={handleSaveSettings}
                    className="border-slate-200 focus:ring-blue-500"
                  />
                </div>
                <div className="p-3 bg-slate-50 rounded-xl flex items-start gap-3">
                  <ShieldCheck className="w-4 h-4 text-green-600 mt-0.5" />
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Thông tin cấu hình được lưu an toàn trên trình duyệt của bạn. Đình Hiển cam kết không lưu trữ dữ liệu cá nhân.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Analysis Mode Toggle */}
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-2xl">
              <Button 
                variant={analysisMode === 'product' ? 'default' : 'ghost'}
                onClick={() => setAnalysisMode('product')}
                className={`rounded-xl h-10 text-[10px] font-bold uppercase tracking-wider ${analysisMode === 'product' ? 'bg-blue-600 shadow-md' : 'text-slate-500'}`}
              >
                <Sparkles className="w-3 h-3 mr-1" /> Sản phẩm
              </Button>
              <Button 
                variant={analysisMode === 'competitor' ? 'default' : 'ghost'}
                onClick={() => setAnalysisMode('competitor')}
                className={`rounded-xl h-10 text-[10px] font-bold uppercase tracking-wider ${analysisMode === 'competitor' ? 'bg-purple-600 shadow-md' : 'text-slate-500'}`}
              >
                <Target className="w-3 h-3 mr-1" /> Đối thủ
              </Button>
              <Button 
                variant={analysisMode === 'report' ? 'default' : 'ghost'}
                onClick={() => setAnalysisMode('report')}
                className={`rounded-xl h-10 text-[10px] font-bold uppercase tracking-wider ${analysisMode === 'report' ? 'bg-green-600 shadow-md' : 'text-slate-500'}`}
              >
                <ImageIcon className="w-3 h-3 mr-1" /> Báo cáo
              </Button>
            </div>

            {/* Upload Card */}
            <Card className="border-none shadow-xl shadow-slate-200/50 overflow-hidden">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Upload className="w-5 h-5 text-blue-600" />
                  {analysisMode === 'product' ? 'Tải lên sản phẩm' : analysisMode === 'competitor' ? 'Tải lên ảnh đối thủ' : 'Tải lên ảnh báo cáo'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    relative group cursor-pointer border-2 border-dashed rounded-2xl transition-all duration-300
                    ${previewUrl ? (analysisMode === 'product' ? 'border-blue-200 bg-blue-50/30' : analysisMode === 'competitor' ? 'border-purple-200 bg-purple-50/30' : 'border-green-200 bg-green-50/30') : 'border-slate-200 hover:border-blue-400 hover:bg-slate-50'}
                    aspect-video flex flex-center items-center justify-center overflow-hidden
                  `}
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept="image/*,video/*"
                    className="hidden"
                  />
                  
                  {previewUrl ? (
                    <div className="w-full h-full relative">
                      {file?.type.startsWith('image/') ? (
                        <img 
                          src={previewUrl} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <video 
                          src={previewUrl} 
                          className="w-full h-full object-cover"
                          controls
                        />
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white font-medium flex items-center gap-2">
                          <RefreshCw className="w-5 h-5" /> Thay đổi file
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-6">
                      <Upload className={`w-8 h-8 mx-auto mb-2 transition-colors ${analysisMode === 'product' ? 'text-slate-400 group-hover:text-blue-600' : analysisMode === 'competitor' ? 'text-slate-400 group-hover:text-purple-600' : 'text-slate-400 group-hover:text-green-600'}`} />
                      <p className="text-sm font-medium text-slate-600">
                        {analysisMode === 'product' ? 'Chọn ảnh/video sản phẩm' : analysisMode === 'competitor' ? 'Chọn ảnh quảng cáo đối thủ' : 'Chọn ảnh báo cáo chỉ số'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">Hoặc dán ảnh (Ctrl+V) · Tối đa 20MB</p>
                    </div>
                  )}
                </div>

                <Button 
                  onClick={analyzeProduct} 
                  disabled={!file || isAnalyzing}
                  className={`w-full h-12 text-base font-semibold shadow-lg transition-all active:scale-[0.98] ${analysisMode === 'product' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : analysisMode === 'competitor' ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-200' : 'bg-green-600 hover:bg-green-700 shadow-green-200'}`}
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Đang phân tích...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      {analysisMode === 'product' ? 'Tạo nội dung quảng cáo' : analysisMode === 'competitor' ? 'Phân tích & Vượt mặt đối thủ' : 'Phân tích báo cáo & Cải thiện'}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* History List */}
            {history.length > 0 && (
              <Card className="border-none shadow-lg shadow-slate-200/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between">
                    Lịch sử chiến dịch
                    <Badge variant="outline" className="text-[10px]">{history.length}/10</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <ScrollArea className="h-[300px]">
                    <div className="divide-y divide-slate-100">
                      {history.map((item) => (
                        <div 
                          key={item.id}
                          onClick={() => loadFromHistory(item)}
                          className="p-4 hover:bg-slate-50 cursor-pointer transition-colors group relative"
                        >
                          <div className="flex gap-3">
                            <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden flex-shrink-0">
                              {item.previewUrl ? (
                                <img src={item.previewUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-300">
                                  <ImageIcon className="w-5 h-5" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-slate-800 truncate">{item.result.productName}</p>
                                <Badge className={`text-[8px] h-4 px-1 ${item.result.type === 'product' ? 'bg-blue-50 text-blue-600' : item.result.type === 'competitor' ? 'bg-purple-50 text-purple-600' : 'bg-green-50 text-green-600'}`}>
                                  {item.result.type === 'product' ? 'SP' : item.result.type === 'competitor' ? 'ĐT' : 'BC'}
                                </Badge>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1">
                                {new Date(item.timestamp).toLocaleString('vi-VN')}
                              </p>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={(e) => deleteHistoryItem(item.id, e)}
                              className="opacity-0 group-hover:opacity-100 h-8 w-8 text-slate-400 hover:text-red-500 transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {!result && !isAnalyzing ? (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-3xl border border-dashed border-slate-200"
                >
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mb-6">
                    <Sparkles className="w-10 h-10 text-blue-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800">Sẵn sàng bùng nổ doanh số?</h2>
                  <p className="text-slate-500 max-w-md mt-2">
                    {analysisMode === 'product' 
                      ? 'Điền cấu hình bên trái và tải lên sản phẩm. Đình Hiển AI sẽ giúp bạn tạo ra những chiến dịch quảng cáo triệu view.'
                      : analysisMode === 'competitor'
                      ? 'Tải lên ảnh quảng cáo của đối thủ. AI sẽ phân tích điểm yếu và giúp bạn tạo ra bài viết vượt trội hơn.'
                      : 'Tải lên hoặc dán ảnh báo cáo chỉ số quảng cáo. AI sẽ phân tích và đưa ra chiến lược cải thiện hiệu quả ngay lập tức.'}
                  </p>
                </motion.div>
              ) : isAnalyzing ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-3xl border border-slate-100"
                >
                  <div className="relative">
                    <div className={`w-24 h-24 border-4 border-slate-100 rounded-full animate-spin ${analysisMode === 'product' ? 'border-t-blue-600' : analysisMode === 'competitor' ? 'border-t-purple-600' : 'border-t-green-600'}`} />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Sparkles className={`w-8 h-8 animate-pulse ${analysisMode === 'product' ? 'text-blue-600' : analysisMode === 'competitor' ? 'text-purple-600' : 'text-green-600'}`} />
                    </div>
                  </div>
                  <h2 className="text-2xl font-bold text-slate-800 mt-8">Đình Hiển AI đang phân tích...</h2>
                  <p className="text-slate-500 max-w-md mt-2">
                    {analysisMode === 'product' 
                      ? 'Đang quét dữ liệu hình ảnh, tối ưu hóa từ khóa và xây dựng chiến lược target phù hợp nhất.'
                      : analysisMode === 'competitor'
                      ? 'Đang mổ xẻ chiến thuật của đối thủ và tìm kiếm cơ hội bứt phá cho bạn.'
                      : 'Đang đọc các chỉ số báo cáo và xây dựng lộ trình tối ưu hóa hiệu quả.'}
                  </p>
                  <div className="mt-8 space-y-3 w-full max-w-xs">
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <motion.div 
                        className={`h-full ${analysisMode === 'product' ? 'bg-blue-600' : analysisMode === 'competitor' ? 'bg-purple-600' : 'bg-green-600'}`}
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 10, ease: "linear" }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">Đang tạo nội dung & target...</p>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="result"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <Tabs defaultValue={result.type === 'report' ? 'report' : 'copy'} className="w-full">
                    <TabsList className={`grid w-full h-14 p-1 bg-slate-100 rounded-2xl ${result.type === 'report' ? 'grid-cols-1' : 'grid-cols-3'}`}>
                      {result.type !== 'report' ? (
                        <>
                          <TabsTrigger value="copy" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm text-base font-semibold">
                            <Copy className="w-4 h-4 mr-2" /> Nội dung
                          </TabsTrigger>
                          <TabsTrigger value="preview" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm text-base font-semibold">
                            <Facebook className="w-4 h-4 mr-2" /> Xem trước
                          </TabsTrigger>
                          <TabsTrigger value="targeting" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm text-base font-semibold">
                            <Target className="w-4 h-4 mr-2" /> Target
                          </TabsTrigger>
                        </>
                      ) : (
                        <TabsTrigger value="report" className="rounded-xl data-[state=active]:bg-white data-[state=active]:shadow-sm text-base font-semibold">
                          <ImageIcon className="w-4 h-4 mr-2" /> Phân tích báo cáo
                        </TabsTrigger>
                      )}
                    </TabsList>

                    <TabsContent value="report" className="mt-6">
                      {result.type === 'report' && result.reportInsights && (
                        <Card className="border-none shadow-md bg-green-50 overflow-hidden">
                          <div className="bg-green-600 px-4 py-2 text-white text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                            <ImageIcon className="w-3 h-3" /> Phân tích báo cáo chỉ số
                          </div>
                          <CardContent className="p-6 space-y-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              {result.reportInsights.metrics.map((m, i) => (
                                <div key={i} className="p-3 bg-white rounded-xl shadow-sm border border-green-100">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase truncate">{m.name}</p>
                                  <div className="flex items-center justify-between mt-1">
                                    <span className="text-sm font-bold text-slate-800">{m.value}</span>
                                    <div className={`w-2 h-2 rounded-full ${m.status === 'good' ? 'bg-green-500' : m.status === 'bad' ? 'bg-red-500' : 'bg-yellow-500'}`} />
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="space-y-4">
                              <div>
                                <p className="text-xs font-bold text-green-700 uppercase mb-1">Tổng quan hiệu quả</p>
                                <p className="text-sm text-slate-700 leading-relaxed">{result.reportInsights.summary}</p>
                              </div>
                              <div>
                                <p className="text-xs font-bold text-green-700 uppercase mb-2">Chiến lược cải thiện</p>
                                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {result.reportInsights.recommendations.map((r, i) => (
                                    <li key={i} className="text-xs text-slate-700 flex gap-2 p-2 bg-white rounded-lg border border-green-100">
                                      <Zap className="w-3 h-3 text-green-600 flex-shrink-0 mt-0.5" /> {r}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}
                    </TabsContent>

                    <TabsContent value="copy" className="mt-6 space-y-6">
                      {result.type === 'competitor' && result.competitorInsights && (
                        <Card className="border-none shadow-md bg-purple-50 overflow-hidden">
                          <div className="bg-purple-600 px-4 py-2 text-white text-xs font-bold uppercase tracking-widest flex items-center gap-2">
                            <Zap className="w-3 h-3 fill-white" /> Phân tích đối thủ
                          </div>
                          <CardContent className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-purple-600 uppercase">Điểm mạnh</p>
                              <ul className="text-xs space-y-1 text-slate-700">
                                {result.competitorInsights.strengths.map((s, i) => <li key={i} className="flex gap-2">• {s}</li>)}
                              </ul>
                            </div>
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-purple-600 uppercase">Điểm yếu</p>
                              <ul className="text-xs space-y-1 text-slate-700">
                                {result.competitorInsights.weaknesses.map((w, i) => <li key={i} className="flex gap-2">• {w}</li>)}
                              </ul>
                            </div>
                            <div className="space-y-2">
                              <p className="text-[10px] font-bold text-purple-600 uppercase">Gợi ý vượt mặt</p>
                              <ul className="text-xs space-y-1 text-slate-700">
                                {result.competitorInsights.improvementSuggestions.map((s, i) => <li key={i} className="flex gap-2">• {s}</li>)}
                              </ul>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      <div className="grid grid-cols-1 gap-6">
                        {result.adCopies && (Object.entries(result.adCopies) as [string, AdCopy][]).map(([type, copy]) => (
                          <Card key={type} className="border-none shadow-md hover:shadow-lg transition-shadow overflow-hidden group">
                            <div className="bg-slate-50 px-6 py-3 border-b flex items-center justify-between">
                              <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-none capitalize">
                                {type === 'emotional' ? 'Cảm xúc' : type === 'benefitDriven' ? 'Lợi ích' : 'Trực tiếp'}
                              </Badge>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => copyToClipboard(`${copy.hook}\n\n${copy.body}\n\n${copy.cta}`, `Mẫu ${type}`)}
                                className="h-8 px-3 text-slate-500 hover:text-blue-600 flex items-center gap-2 font-medium"
                              >
                                <Copy className="w-4 h-4" /> Sao chép bài viết
                              </Button>
                            </div>
                            <CardContent className="p-6 space-y-4">
                              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 font-mono text-sm whitespace-pre-wrap select-all">
                                {`${copy.hook}\n\n${copy.body}\n\n${copy.cta}`}
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </TabsContent>

                    <TabsContent value="preview" className="mt-6">
                      <div className="space-y-8">
                        <div className="flex items-center justify-center gap-4">
                          <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Xem trước mẫu quảng cáo</p>
                        </div>
                        <div className="grid grid-cols-1 gap-12">
                          {result.adCopies && (Object.entries(result.adCopies) as [string, AdCopy][]).map(([type, copy]) => (
                            <div key={type} className="space-y-4">
                              <p className="text-center text-xs font-bold text-slate-400 uppercase">Mẫu {type === 'emotional' ? 'Cảm xúc' : type === 'benefitDriven' ? 'Lợi ích' : 'Trực tiếp'}</p>
                              <AdPreview copy={copy} mediaUrl={previewUrl} mediaType={file?.type || history.find(h => h.result === result)?.mediaType} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="targeting" className="mt-6 space-y-6">
                      {result.targeting && (
                        <>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Card className="border-none shadow-md">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest">Nhân khẩu học</CardTitle>
                              </CardHeader>
                              <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                  <span className="text-sm text-slate-500">Độ tuổi</span>
                                  <span className="font-bold text-slate-800">{result.targeting.demographics.age}</span>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                  <span className="text-sm text-slate-500">Giới tính</span>
                                  <span className="font-bold text-slate-800">{result.targeting.demographics.gender}</span>
                                </div>
                                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                                  <span className="text-sm text-slate-500">Vị trí</span>
                                  <span className="font-bold text-slate-800">{result.targeting.demographics.location}</span>
                                </div>
                              </CardContent>
                            </Card>

                            <Card className="border-none shadow-md">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest">Sở thích</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="flex flex-wrap gap-2">
                                  {result.targeting.interests.map((interest, i) => (
                                    <Badge key={i} className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-none px-3 py-1">
                                      {interest}
                                    </Badge>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>

                            <Card className="border-none shadow-md">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-bold text-slate-400 uppercase tracking-widest">Hành vi</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="flex flex-wrap gap-2">
                                  {result.targeting.behaviors.map((behavior, i) => (
                                    <Badge key={i} className="bg-purple-50 text-purple-700 hover:bg-purple-100 border-none px-3 py-1">
                                      {behavior}
                                    </Badge>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>

                            <Card className="border-none shadow-md bg-blue-600 text-white">
                              <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-bold opacity-70 uppercase tracking-widest">Gợi ý Lookalike</CardTitle>
                              </CardHeader>
                              <CardContent>
                                <p className="text-sm font-medium leading-relaxed">
                                  {result.targeting.lookalikeSuggestions}
                                </p>
                              </CardContent>
                            </Card>
                          </div>

                          <Card className="border-none shadow-xl bg-slate-900 text-white overflow-hidden relative">
                            <div className="absolute top-0 right-0 p-8 opacity-10">
                              <Target className="w-32 h-32" />
                            </div>
                            <CardHeader>
                              <CardTitle className="flex items-center gap-2">
                                <Zap className="w-5 h-5 text-yellow-400 fill-yellow-400" />
                                Mẹo tối ưu từ Đình Hiển AI
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4 relative z-10">
                              <p className="text-slate-300 text-sm">
                                Dựa trên phân tích hình ảnh, chúng tôi khuyên bạn nên tập trung vào <b>{result.targeting.interests[0]}</b> trong 3 ngày đầu tiên để máy học Facebook tối ưu hóa nhanh nhất.
                              </p>
                              <div className="flex items-center gap-4 pt-2">
                                <div className="flex -space-x-2">
                                  {[1,2,3].map(i => (
                                    <div key={i} className="w-8 h-8 rounded-full border-2 border-slate-900 bg-slate-700 flex items-center justify-center text-[10px] font-bold">
                                      {i}
                                    </div>
                                  ))}
                                </div>
                                <p className="text-xs text-slate-400">Hơn 500+ nhà quảng cáo đã thành công với chiến lược này.</p>
                              </div>
                            </CardContent>
                          </Card>
                        </>
                      )}
                    </TabsContent>
                  </Tabs>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t bg-white py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-slate-500 font-bold">Đình Hiển - FB Ads Pro AI</p>
          <p className="text-xs text-slate-400 mt-1">Giải pháp tối ưu quảng cáo toàn diện bằng trí tuệ nhân tạo.</p>
          <div className="flex items-center justify-center gap-6 mt-4">
            <a href="#" className="text-xs text-slate-400 hover:text-blue-600 transition-colors">Điều khoản</a>
            <a href="#" className="text-xs text-slate-400 hover:text-blue-600 transition-colors">Bảo mật</a>
            <a href="#" className="text-xs text-slate-400 hover:text-blue-600 transition-colors">Hỗ trợ</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
