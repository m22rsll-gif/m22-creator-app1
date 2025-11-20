import React, { useState, useEffect } from 'react';
import { Upload, Zap, Bot, Image as ImageIcon, X, ChevronRight, Sparkles, Terminal, Layout, Command, Copy, Check, Download, Shirt, AlertTriangle, Clock, Save, Trash2, CreditCard, Calendar, Lock, Plus, ExternalLink, Crown, Star, Gift, Instagram, LogIn, LogOut, User, Mail, UserPlus } from 'lucide-react';

// --- CONFIGURATION ---
// CORRECTION : L'image de démo est vide au démarrage pour permettre l'upload personnel
const DEMO_MODEL_IMAGE = ""; 
const INSTAGRAM_LINK = "https://www.instagram.com/m22.rsll/?hl=fr"; 

const PAYMENT_LINKS = {
  RECHARGE: "https://buy.stripe.com/eVq5kC6TTdp10pc84ofEk0j", 
  PLANS: {
    BASIC: "https://buy.stripe.com/3cI4gyced1Gjc7UdoIfEk0g", 
    PREMIUM: "https://buy.stripe.com/fZubJ0emlacP7RE3O8fEk0k",         
    UNLIMITED: "https://buy.stripe.com/5kQ5kC5PP70D3BodoIfEk0l"      
  }
};

const GlobalStyles = () => (
  <style>{`
    .scrollbar-hide::-webkit-scrollbar { display: none; }
    .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
  `}</style>
);

const getApiKey = () => localStorage.getItem('m22_api_key') || ''; 

const App = () => {
  // --- État des Crédits (Local Storage) ---
  const MAX_WEEKLY_CREDITS = 5; 
  const [credits, setCredits] = useState(() => {
    try { 
        const stored = localStorage.getItem('m22_credits');
        return stored !== null ? parseInt(stored) : 0; 
    } catch (e) { 
        return 0; 
    }
  });
  const [hasReceivedTrial, setHasReceivedTrial] = useState(() => {
    try { return localStorage.getItem('m22_trial_given') === 'true'; } catch (e) { return false; }
  });

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [modalType, setModalType] = useState(null); 
  const [useExperimentalModel, setUseExperimentalModel] = useState(true);
  const [retryCountdown, setRetryCountdown] = useState(0);
  
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('m22_api_key') || '');

  // Persistance de la clé API
  useEffect(() => {
      localStorage.setItem('m22_api_key', apiKey);
  }, [apiKey]);


  // --- Base de données Models (Local Storage) ---
  const [gems, setGems] = useState(() => {
    try {
        const saved = localStorage.getItem('m22_gems');
        const parsed = saved ? JSON.parse(saved) : null;
        if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
        }
        // Modèle par défaut AVEC referenceImage: null
        return [{
            id: 1, name: "M22 Virtual Try-On", icon: "shirt", color: "from-violet-600 to-indigo-600",
            referenceImage: null, 
            systemInstruction: "Expert Modele"
        }];
    } catch (e) { 
        return [{ id: 1, name: "M22 Virtual Try-On", icon: "shirt", color: "from-violet-600 to-indigo-600", referenceImage: null, systemInstruction: "Expert Modele" }]; 
    }
  });

  // États Images Studio
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [imageBase64, setImageBase64] = useState(null);
  const [productBase64, setProductBase64] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resultImage, setResultImage] = useState(null);
  const [resultText, setResultText] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [userPrompt, setUserPrompt] = useState("Ajustement standard, rendu photoréaliste.");

  const [activeTab, setActiveTab] = useState('run');
  const [selectedGemId, setSelectedGemId] = useState(1);
  const activeGem = gems.find(g => g.id === selectedGemId) || gems[0];

  // Persistance des Gems dans localStorage
  useEffect(() => {
    try { localStorage.setItem('m22_gems', JSON.stringify(gems)); } catch (e) {}
  }, [gems]);

  // Persistance des crédits (uniquement pour l'état local)
  useEffect(() => {
      localStorage.setItem('m22_credits', credits.toString());
  }, [credits]);


  // Chargement image active dans le studio
  useEffect(() => {
    if (activeGem?.referenceImage) {
        setSelectedImage(activeGem.referenceImage);
        
        if (activeGem.referenceImage.startsWith('data:')) {
             setImageBase64(activeGem.referenceImage.split(',')[1]);
        } else {
             // Si l'image est chargée via URL (non Base64), l'API ne peut pas l'utiliser directement
             setImageBase64(null); 
        }
    } else {
        setSelectedImage(null); 
        setImageBase64(null);
    }
  }, [selectedGemId, activeGem]);


  // --- Logique Crédits/Abonnements ---

  const updateCredits = (amount) => {
    setCredits(credits + amount);
  };

  const refillCredits = () => {
    updateCredits(500); // Admin reload
    alert("Crédits rechargés pour le test !");
  };

  const openPlans = () => {
      setModalType('plans');
      setShowUpgradeModal(true);
      setShowTrialModal(false);
  };

  const openRecharge = () => {
      setModalType('recharge');
      setShowUpgradeModal(true);
  };

  const handlePaymentRedirect = (url) => {
      window.open(url, '_blank');
      setShowUpgradeModal(false);
  };

  // --- ACTIVATION DU MODE DÉMO (Utilise maintenant l'image que l'utilisateur upload) ---
  const activateDemoModel = () => {
      if (hasReceivedTrial) return; 
      
      // NOTE: DEMO_MODEL_IMAGE est vide, donc cette fonction ne fait qu'ajouter des crédits
      updateCredits(3); // Ajout de 3 crédits gratuits
      
      setHasReceivedTrial(true);
      localStorage.setItem('m22_trial_given', 'true');
      setShowTrialModal(false);
      alert("✨ 3 crédits offerts activés ! Vous pouvez maintenant uploader votre modèle.");
  };


  const handleInstagramClickAndActivate = () => {
      window.open(INSTAGRAM_LINK, '_blank');
      activateDemoModel();
  };

  // --- Gestion Fichiers ---
  const handleModelDropZoneClick = () => {
    if (!activeGem.referenceImage) {
        setShowTrialModal(true); 
    } else {
        openPlans(); // Si déjà une image (même démo), on bloque avec le paywall
    }
  };

  const handleImageUpload = (e) => processFile(e.target.files[0], 'model');
  const handleProductUpload = (e) => processFile(e.target.files[0], 'product');
  const handleDrop = (e) => { e.preventDefault(); processFile(e.dataTransfer.files[0], 'model'); };
  const handleProductDrop = (e) => { e.preventDefault(); processFile(e.dataTransfer.files[0], 'product'); };

  const removeImage = (type) => {
    if (type === 'model') {
        openPlans(); 
    } else {
        setSelectedProduct(null);
        setProductBase64(null);
    }
    setResultText(null);
    setResultImage(null);
    setErrorMsg(null);
  };

  const processFile = (file, type) => {
    if (!file) return;

    // Si on essaie d'uploader un modèle alors qu'il est déjà verrouillé, on bloque
    if (type === 'model' && activeGem.referenceImage) {
        alert("Ce modèle est verrouillé. Passez Premium pour changer.");
        return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result.split(',')[1];
      if (type === 'product') { 
          setSelectedProduct(reader.result); 
          setProductBase64(base64String); 
      } else if (type === 'model') {
          // Si c'est le premier upload, on le verrouille (mode local)
          const newGems = gems.map(g => g.id === activeGem.id ? { ...g, referenceImage: reader.result } : g);
          setGems(newGems);
          setSelectedImage(reader.result); 
          setImageBase64(base64String);
          alert("Modèle téléchargé et verrouillé !"); 
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveReferenceUpload = (e, gemId) => {
      const current = gems.find(g => g.id === gemId);
      // Bloque l'upload si une image existe
      if(current.referenceImage) { e.preventDefault(); openPlans(); return; }
      
      processFile(e.target.files[0], 'model');
  };

  const removeSavedReference = (gemId) => {
      // Pour forcer le Paywall même pour la suppression
      openPlans();
  };

  const executeGem = async () => {
    const apiKey = getApiKey();
    if (!apiKey) { setErrorMsg("Clé API manquante. Veuillez coller votre clé dans l'onglet Settings."); return; }
    if (!imageBase64 || !productBase64) { setErrorMsg("Veuillez fournir les DEUX photos."); return; }
    if (credits <= 0) { openPlans(); return; }

    setLoading(true); setErrorMsg(null); setResultImage(null);
    
    // --- APPEL API ---
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image-preview:generateContent?key=${apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: `Instruction: ${activeGem.systemInstruction} \n Détails: ${userPrompt} \n IMPORTANT: Renvoie UNIQUEMENT l'image.` }, { inline_data: { mime_type: "image/jpeg", data: imageBase64 } }, { inline_data: { mime_type: "image/jpeg", data: productBase64 } }] }],
            generationConfig: { responseModalities: ["IMAGE"], temperature: 0.4 }
        })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      
      const imgData = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
      if (imgData) { 
          updateCredits(-1); 
          setResultImage(`data:image/png;base64,${imgData}`); 
      }
      else throw new Error("Pas d'image générée.");
    } catch (error) { setErrorMsg(error.message); } finally { setLoading(false); }
  };


  // Rendu des composants
  const NavItem = ({ id, icon: Icon, label }) => (
    <button onClick={() => setActiveTab(id)} className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${activeTab === id ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5'}`}>
      <Icon size={20} /> <span className="font-medium">{label}</span>
    </button>
  );

  const isProductUploadLocked = !selectedImage; // Le produit est bloqué si le modèle n'est pas choisi

  return (
    <div className="min-h-screen bg-[#0F1117] text-white font-sans selection:bg-indigo-500/30 relative overflow-hidden">
      <GlobalStyles />

      {/* --- MODAL DE BIENVENUE / TRIAL --- */}
      {showTrialModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4">
              <div className="bg-[#1A1D24] border border-indigo-500/30 rounded-3xl max-w-lg w-full p-8 shadow-2xl relative overflow-hidden text-center">
                   <button onClick={() => setShowTrialModal(false)} className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full z-10"><X/></button>
                   
                   <div className="mb-6 flex justify-center">
                       <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30">
                           <Gift size={40} className="text-white"/>
                       </div>
                   </div>
                   
                   <h3 className="text-2xl font-bold text-white mb-2">Débloquez l'Essai Gratuit</h3>
                   <p className="text-gray-400 mb-8">
                       Pour activer le modèle de base et vos 3 crédits offerts, suivez-nous sur Instagram !
                   </p>

                   <div className="space-y-4">
                       
                       {/* Étape 1 : REDIRECTION & ACTIVATION */}
                       <button 
                           onClick={handleInstagramClickAndActivate}
                           disabled={loading || hasReceivedTrial}
                           className={`w-full group relative overflow-hidden rounded-xl font-bold py-4 transition-all hover:scale-[1.02] ${hasReceivedTrial ? 'bg-gray-700 text-gray-500 cursor-not-allowed' : 'bg-pink-600 text-white hover:bg-pink-700'}`}
                       >
                           <div className="relative z-10 flex items-center justify-center">
                               <Instagram className="w-5 h-5 mr-2"/>
                               {hasReceivedTrial ? "Déjà réclamé" : "Obtenir 3 Crédits Gratuits"}
                           </div>
                           {loading && <div className="absolute inset-0 bg-gray-200 animate-pulse"/>}
                       </button>
                       
                       <div className="flex items-center justify-center space-x-4 text-xs text-gray-500 my-2">
                           <span className="h-px w-12 bg-white/10"></span>
                           <span>OU</span>
                           <span className="h-px w-12 bg-white/10"></span>
                       </div>

                       <button onClick={openPlans} className="w-full rounded-xl border border-white/10 bg-white/5 py-4 text-white hover:bg-white/10 transition-all font-medium flex items-center justify-center">
                           <Upload className="w-5 h-5 mr-2 text-gray-400"/>
                           Uploader MA propre photo (Abonnement)
                       </button>
                   </div>
                   
                   <p className="text-[10px] text-gray-500 mt-6">
                       Le modèle de base sera verrouillé après l'activation. Un plan payant est requis pour le remplacer par votre photo.
                   </p>
              </div>
          </div>
      )}

      {/* --- MODAL PLANS (TABLEAU DE PRIX) --- */}
      {showUpgradeModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md p-4">
              <div className="bg-[#1A1D24] border border-white/10 rounded-3xl max-w-7xl w-full p-6 md:p-10 shadow-2xl relative">
                  <button onClick={() => setShowUpgradeModal(false)} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-full z-10"><X/></button>
                  
                  <div className="text-center mb-10">
                      <h3 className="text-4xl font-bold mb-3 text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">Nos Offres</h3>
                      <p className="text-gray-400">Choisissez le plan adapté à vos besoins créatifs.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      
                      {/* 1. PACK SMALL */}
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col hover:border-yellow-500/50 transition-all group relative">
                          <div className="mb-4 flex justify-between items-center"><span className="text-yellow-500 font-bold text-sm flex items-center"><Zap size={14} className="mr-1"/> RECHARGE</span></div>
                          <div className="mb-2"><span className="text-3xl font-bold text-white">2,99€</span></div>
                          <div className="mb-6 text-sm text-gray-400">Paiement unique</div>
                          <ul className="space-y-3 mb-8 flex-1 text-sm text-gray-300"><li className="flex"><Check size={16} className="mr-2 text-yellow-500"/> 10 Photos HD</li><li className="flex"><Check size={16} className="mr-2 text-yellow-500"/> Sans expiration</li></ul>
                          <button onClick={() => handlePaymentRedirect(PAYMENT_LINKS.RECHARGE)} className="w-full py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium border border-white/10">Choisir Small</button>
                      </div>

                      {/* 2. PLAN BASIC */}
                      <div className="bg-white/5 border border-white/10 rounded-2xl p-6 flex flex-col hover:border-indigo-500/50 transition-all">
                          <div className="mb-4"><span className="bg-white/10 text-white px-3 py-1 rounded-full text-xs font-bold">BASIC</span></div>
                          <div className="mb-2"><span className="text-3xl font-bold text-white">10€</span></div>
                          <div className="mb-6 text-sm text-gray-400">par semaine</div>
                          <ul className="space-y-3 mb-8 flex-1 text-sm text-gray-300"><li className="flex"><Check size={16} className="mr-2 text-green-400"/> 30 Photos / semaine</li><li className="flex"><Check size={16} className="mr-2 text-green-400"/> Débloquer 1 Modèle</li></ul>
                          <button onClick={() => handlePaymentRedirect(PAYMENT_LINKS.PLANS.BASIC)} className="w-full py-3 border border-white/20 hover:bg-white/10 rounded-xl font-medium">Choisir Basic</button>
                      </div>

                      {/* 3. PLAN PREMIUM */}
                      <div className="bg-indigo-600/10 border border-indigo-500 rounded-2xl p-6 flex flex-col relative transform lg:-translate-y-4 shadow-2xl shadow-indigo-900/20">
                          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-indigo-500 text-white px-4 py-1 rounded-full text-xs font-bold shadow-lg">POPULAIRE</div>
                          <div className="mb-4"><span className="text-indigo-400 font-bold flex items-center"><Crown size={16} className="mr-2"/> PREMIUM</span></div>
                          <div className="mb-2"><span className="text-4xl font-bold text-white">20€</span></div>
                          <div className="mb-6 text-sm text-indigo-200">par semaine</div>
                          <ul className="space-y-3 mb-8 flex-1 text-sm text-gray-200"><li className="flex"><Check size={16} className="mr-2 text-indigo-400"/> 75 Photos / semaine</li><li className="flex"><Check size={16} className="mr-2 text-indigo-400"/> Débloquer 3 Modèles</li></ul>
                          <button onClick={() => handlePaymentRedirect(PAYMENT_LINKS.PLANS.PREMIUM)} className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-lg hover:shadow-indigo-500/50 transition-all">Passer Premium</button>
                      </div>

                      {/* 4. PLAN ILLIMITÉ */}
                      <div className="bg-gradient-to-b from-purple-900/20 to-transparent border border-purple-500/30 rounded-2xl p-6 flex flex-col hover:border-purple-500/60 transition-all">
                          <div className="mb-4"><span className="text-purple-400 font-bold flex items-center"><Star size={16} className="mr-2"/> ILLIMITÉ</span></div>
                          <div className="mb-2"><span className="text-3xl font-bold text-white">35€</span></div>
                          <div className="mb-6 text-sm text-gray-400">par semaine</div>
                          <ul className="space-y-3 mb-8 flex-1 text-sm text-gray-300"><li className="flex"><Check size={16} className="mr-2 text-purple-400"/> Photos Illimitées</li><li className="flex"><Check size={16} className="mr-2 text-purple-400"/> Débloquer 10 Modèles</li></ul>
                          <button onClick={() => handlePaymentRedirect(PAYMENT_LINKS.PLANS.UNLIMITED)} className="w-full py-3 border border-purple-500/30 hover:bg-purple-500/10 text-purple-200 rounded-xl font-medium">Choisir Illimité</button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="relative z-10 flex h-screen overflow-hidden">
        <aside className="w-64 border-r border-white/5 bg-[#0F1117]/90 flex flex-col p-4 hidden md:flex">
          <div className="flex items-center space-x-2 px-2 mb-8"><div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center"><Zap size={18}/></div><span className="text-xl font-bold">M22 Creator</span></div>
          <div className="space-y-2 flex-1"><NavItem id="run" icon={Layout} label="Studio" /><NavItem id="gems" icon={Bot} label="Mes Models" /><NavItem id="settings" icon={Command} label="Settings" /></div>
          
          <div className="mb-4 p-4 rounded-xl bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-white/5 relative overflow-hidden cursor-pointer hover:border-indigo-500/50 transition-all" onClick={openRecharge}>
             <div className="relative z-10">
                <div className="flex justify-between mb-2">
                    <span className="text-xs font-medium text-gray-400">Crédits</span>
                    <span className="font-bold">{credits}</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div 
                        className={`h-full rounded-full ${credits <= 0 ? 'bg-red-500' : 'bg-indigo-500'}`} 
                        style={{ width: `${Math.min(100, (credits / MAX_WEEKLY_CREDITS) * 100)}%` }}
                    />
                </div>
             </div>
             <div className="mt-3 flex justify-end"><span className="text-[10px] bg-white/10 px-2 py-1 rounded hover:bg-white/20 transition-colors">Recharger +</span></div>
          </div>
        </aside>

        <main className="flex-1 flex flex-col relative overflow-hidden">
          
          <div className="md:hidden h-16 border-b border-white/5 flex items-center justify-between px-4">
             <span className="font-bold text-lg">M22 Creator</span>
             <button onClick={() => setActiveTab('settings')}><Command size={20}/></button>
          </div>

          {/* CONTENT: WORKSPACE */}
          {activeTab === 'run' && (
            <div className="flex-1 flex flex-col lg:flex-row h-full overflow-hidden">
              
              {/* Zone Gauche : Inputs */}
              <div className="flex-1 p-6 lg:p-8 overflow-y-auto scrollbar-hide border-r border-white/5 flex flex-col">
                
                <div className="max-w-xl mx-auto w-full space-y-6 flex-1">
                  
                  <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h2 className="text-2xl font-bold">Studio M22</h2>
                        <p className="text-gray-400 text-sm">Utilisant: <span className="text-indigo-400 font-semibold">{activeGem.name}</span></p>
                      </div>
                      <button 
                        onClick={() => setUseExperimentalModel(!useExperimentalModel)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            useExperimentalModel 
                            ? 'bg-pink-500/10 border-pink-500/30 text-pink-400 hover:bg-pink-500/20' 
                            : 'bg-green-500/10 border-green-500/30 text-green-400 hover:bg-green-500/20'
                        }`}
                      >
                        {useExperimentalModel ? 'Mode Image' : 'Mode Texte'}
                      </button>
                  </div>

                  {/* Alerte Quota */}
                  {retryCountdown > 0 && (
                      <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-4 flex items-center space-x-3 animate-pulse">
                          <Clock className="text-orange-400" size={20} />
                          <div className="flex-1">
                              <p className="text-orange-200 font-bold text-sm">Quota Google atteint</p>
                              <p className="text-orange-300/70 text-xs">Réessayez dans {retryCountdown} secondes</p>
                          </div>
                          <div className="text-2xl font-mono font-bold text-orange-400 w-12 text-center">
                              {retryCountdown}
                          </div>
                      </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Input 1 : Modèle */}
                    <div 
                        onClick={handleModelDropZoneClick} // Reste ici pour le clic
                        className={`relative group border-2 border-dashed rounded-2xl transition-all duration-300 h-56 flex flex-col items-center justify-center cursor-pointer overflow-hidden
                        ${selectedImage ? 'border-indigo-500/30 bg-[#0A0C10]' : 'border-white/10 hover:border-indigo-500/50 hover:bg-white/5'}`}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                    >
                        {!selectedImage ? (
                        <>
                            <input type="file" accept="image/*" onChange={handleImageUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                            <Upload size={18} className="text-gray-400 mb-3" />
                            <p className="text-gray-300 font-medium text-sm">Photo Modèle</p>
                            <p className="text-xs text-gray-500 mt-1">Vide (glissez une image)</p>
                        </>
                        ) : (
                        <div className="relative w-full h-full">
                            <img src={selectedImage} alt="Ref" className="h-full w-full object-cover opacity-80" />
                            {activeGem.referenceImage && (
                                <div className="absolute top-2 left-2 bg-indigo-500/80 backdrop-blur px-2 py-1 rounded text-[10px] font-bold shadow-lg border border-white/10 flex items-center">
                                    <Save size={10} className="mr-1"/> Saved Model
                                </div>
                            )}
                            <button onClick={(e) => { e.stopPropagation(); removeImage('model'); }} className="absolute top-2 right-2 bg-black/50 p-1 rounded-full hover:bg-red-500"><X size={12} /></button>
                        </div>
                        )}
                    </div>

                    {/* Input 2 : Produit */}
                    <div 
                        className={`relative group border-2 border-dashed rounded-2xl transition-all duration-300 h-56 flex flex-col items-center justify-center cursor-pointer overflow-hidden
                        ${selectedProduct ? 'border-violet-500/30 bg-[#0A0C10]' : 'border-white/10 hover:border-violet-500/50 hover:bg-white/5'}`}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleProductDrop}
                    >
                        {!selectedProduct ? (
                        <>
                            <input type="file" accept="image/*" onChange={handleProductUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                            <Shirt size={18} className="text-gray-400 mb-3" />
                            <p className="text-gray-300 font-medium text-sm">Photo Produit</p>
                        </>
                        ) : (
                        <div className="relative w-full h-full">
                            <img src={selectedProduct} alt="Product" className="h-full w-full object-contain p-2 opacity-80" />
                            <button onClick={(e) => { e.stopPropagation(); removeImage('product'); }} className="absolute top-2 right-2 bg-black/50 p-1 rounded-full hover:bg-red-500"><X size={12} /></button>
                        </div>
                        )}
                    </div>
                  </div>

                  {/* Prompt */}
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Ajustements</label>
                    <textarea
                      value={userPrompt}
                      onChange={(e) => setUserPrompt(e.target.value)}
                      className="w-full h-20 bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:border-indigo-500 outline-none resize-none text-sm"
                      placeholder="Ex: Rentre le t-shirt dans le pantalon..."
                    />
                  </div>

                  {/* Action Button */}
                  <button 
                    onClick={executeGem}
                    disabled={loading || !imageBase64 || !productBase64 || retryCountdown > 0}
                    className={`w-full py-4 rounded-xl font-bold text-lg transition-all transform active:scale-[0.98] shadow-xl flex items-center justify-center space-x-3 ${
                      loading || !imageBase64 || !productBase64 || retryCountdown > 0
                        ? 'bg-gray-800 text-gray-500 cursor-not-allowed'
                        : `bg-gradient-to-r ${activeGem.color} text-white shadow-indigo-500/20 hover:shadow-indigo-500/40`
                    }`}
                  >
                    {loading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Traitement...</span>
                      </>
                    ) : retryCountdown > 0 ? (
                       <span>Attente ({retryCountdown}s)</span> 
                    ) : (
                      <>
                        <span>{`Générer (${credits} restant)`}</span>
                        <Sparkles size={20} />
                      </>
                    )}
                  </button>

                </div>
              </div>

              {/* Zone Droite : Résultat */}
              <div className="lg:w-1/2 bg-[#050608] border-l border-white/5 flex flex-col relative">
                <div className="absolute top-4 left-4 z-10">
                   <span className="text-xs font-bold text-gray-500 tracking-widest uppercase">Rendu Final</span>
                </div>
                <div className="flex-1 flex items-center justify-center p-6 overflow-hidden relative">
                  {loading ? (
                     <div className="text-center space-y-4 animate-pulse">
                        <div className="w-20 h-20 mx-auto bg-indigo-500/20 rounded-full flex items-center justify-center blur-xl">
                           <Sparkles className="text-indigo-400" size={40} />
                        </div>
                        <p className="text-indigo-300 font-medium">
                            {useExperimentalModel ? "Génération de l'image (Lourd)..." : "Analyse rapide..."}
                        </p>
                     </div>
                  ) : errorMsg ? (
                     <div className="max-w-md p-6 bg-red-500/10 border border-red-500/20 rounded-xl text-red-200 text-center">
                        <AlertTriangle size={32} className="mx-auto mb-3 text-red-400" />
                        <h3 className="font-bold mb-2">Erreur</h3>
                        <p className="text-sm mb-4">{errorMsg}</p>
                        {errorMsg.includes('Quota') && (
                            <button onClick={() => setUseExperimentalModel(false)} className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm transition-colors">
                                Passer en Mode Texte
                            </button>
                        )}
                     </div>
                  ) : resultImage ? (
                    <div className="relative w-full h-full flex flex-col items-center justify-center group">
                      <img src={resultImage} alt="Generated" className="max-h-full max-w-full rounded-lg shadow-2xl object-contain border border-white/10" />
                      <div className="absolute bottom-8 flex space-x-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                         <a href={resultImage} download="m22-creation.png" className="px-6 py-3 bg-white text-black rounded-full font-bold shadow-lg hover:scale-105 transition-transform flex items-center space-x-2">
                           <Download size={18}/><span>Télécharger</span>
                         </a>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center opacity-30">
                      <div className="flex items-center justify-center space-x-4 mb-4">
                          <ImageIcon size={48} className="text-gray-600" strokeWidth={1} />
                          <span className="text-2xl text-gray-700">+</span>
                          <Shirt size={48} className="text-gray-600" strokeWidth={1} />
                      </div>
                      <p className="text-sm text-gray-400 font-light">Chargez les photos et lancez M22</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* CONTENT: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="flex-1 p-10 overflow-y-auto">
               <div className="max-w-2xl mx-auto">
                  <h2 className="text-2xl font-bold mb-6">Configuration</h2>
                  <div className="bg-white/5 p-6 rounded-2xl border border-white/5 mb-8">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                      <Command size={20} className="mr-2 text-indigo-400"/>
                      API Key Gemini
                    </h3>
                    <input 
                      type="password" 
                      placeholder="Collez votre clé API ici" 
                      value={apiKey}
                      onChange={(e) => {
                          setApiKey(e.target.value);
                          localStorage.setItem('m22_api_key', e.target.value); // Sauvegarde immédiate
                      }}
                      className="w-full bg-[#0F1117] border border-white/10 rounded-lg px-4 py-3 text-white focus:border-indigo-500 outline-none"
                    />
                  </div>

                  {/* Ajout: Bouton de Debug pour tester le rechargement */}
                  <div className="bg-white/5 p-6 rounded-2xl border border-white/5 mb-8 opacity-50 hover:opacity-100 transition-opacity">
                    <h3 className="text-lg font-semibold mb-4 flex items-center">
                      <CreditCard size={20} className="mr-2 text-gray-400"/>
                      Zone Test Abonnement
                    </h3>
                    <p className="text-sm text-gray-400 mb-4">
                      Simulez un rechargement de crédits pour tester le comportement.
                    </p>
                    <button 
                        onClick={refillCredits}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors"
                    >
                        Forcer le rechargement (Admin)
                    </button>
                  </div>
               </div>
            </div>
          )}

          {/* CONTENT: MES MODELS */}
          {activeTab === 'gems' && (
            <div className="flex-1 p-10 overflow-y-auto">
               <div className="max-w-4xl mx-auto">
                  <h2 className="text-2xl font-bold mb-8">Mes Models</h2>
                  <div className="grid grid-cols-1 gap-6">
                    {gems.map(gem => (
                      <div key={gem.id} className="p-6 rounded-2xl bg-white/5 border border-white/5 hover:border-white/10 transition-all">
                        <div className="flex items-center space-x-4 mb-6">
                           <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gem.color} flex items-center justify-center shadow-lg`}>
                              <Bot className="text-white" size={32} />
                           </div>
                           <div>
                              <h3 className="text-2xl font-bold">{gem.name}</h3>
                              <p className="text-gray-400 text-sm mt-1">Gère l'identité visuelle et les instructions.</p>
                           </div>
                        </div>

                        {/* Section Photo de Référence par Défaut */}
                        <div className="bg-black/20 p-4 rounded-xl border border-white/5 mb-4 flex items-start space-x-4">
                            <div className="flex-shrink-0 w-32 h-32 bg-white/5 rounded-lg border border-white/10 flex items-center justify-center relative overflow-hidden group">
                                {gem.referenceImage ? (
                                    <>
                                        <img src={gem.referenceImage} alt="Reference Saved" className="w-full h-full object-cover" />
                                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button 
                                                onClick={() => removeSavedReference(gem.id)}
                                                className="p-2 bg-red-500 rounded-full text-white hover:scale-110 transition-transform"
                                                title="Supprimer la référence"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center p-2">
                                        <ImageIcon className="mx-auto text-gray-500 mb-1" size={24}/>
                                        <span className="text-[10px] text-gray-500 block">Aucune image</span>
                                    </div>
                                )}
                            </div>
                            
                            <div className="flex-1">
                                <h4 className="text-sm font-bold text-white mb-1 flex items-center">
                                    <Save size={14} className="mr-2 text-indigo-400"/>
                                    Photo de Référence par défaut
                                </h4>
                                <p className="text-xs text-gray-400 mb-3">
                                    Enregistrez une photo ici. Elle sera chargée automatiquement.
                                </p>
                                
                                <div className="relative inline-block">
                                    <input 
                                        type="file" 
                                        accept="image/*"
                                        onChange={(e) => handleSaveReferenceUpload(e, gem.id)}
                                        className={`absolute inset-0 w-full h-full opacity-0 cursor-pointer ${gem.referenceImage ? 'pointer-events-none' : ''}`}
                                    />
                                    <button 
                                        onClick={gem.referenceImage ? openPlans : undefined}
                                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center ${gem.referenceImage ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg' : 'bg-white/10 hover:bg-white/20 border border-white/10'}`}
                                    >
                                        <Upload size={14} className="mr-2"/>
                                        {gem.referenceImage ? "Changer (Premium)" : "Uploader"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#0F1117] p-4 rounded-xl border border-white/5 text-sm text-gray-400 font-mono whitespace-pre-wrap max-h-32 overflow-y-auto">
                           {gem.systemInstruction}
                        </div>
                      </div>
                    ))}
                  </div>
               </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
};

export default App;