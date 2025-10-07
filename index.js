import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Modality, Type } from '@google/genai';

const App = () => {
  const [prompt, setPrompt] = useState('');
  const [images, setImages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);

  const [apiKey, setApiKey] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [ai, setAi] = useState(null);

  const [audioSettings, setAudioSettings] = useState({ voice: 'Voz neutra y clara' });
  
  const initialStoryState = {
    isActive: false,
    phase: 'idle', // 'planning', 'awaitingApproval', 'animating', 'done', 'error'
    currentStep: 0,
    message: '',
    currentPlan: null, // { script, actionDescription }
    videos: [], // array of { url, plan }
    error: null,
    initialImageSrc: null,
    lastFrame: null, // { b64, mimeType }
  };
  const [storyGenerationState, setStoryGenerationState] = useState(initialStoryState);

  useEffect(() => {
    const savedApiKey = localStorage.getItem('gemini-api-key');
    if (savedApiKey) {
      try {
        const newAi = new GoogleGenAI({ apiKey: savedApiKey });
        setAi(newAi);
        setApiKey(savedApiKey);
        setApiKeyInput(savedApiKey);
      } catch (e) {
        console.error("Failed to initialize with saved API key:", e);
        setError("La clave de API guardada no es válida.");
        localStorage.removeItem('gemini-api-key');
      }
    }
  }, []);

  const handleSaveApiKey = () => {
    if (apiKeyInput.trim()) {
      try {
        const newAi = new GoogleGenAI({ apiKey: apiKeyInput });
        setAi(newAi);
        setApiKey(apiKeyInput);
        localStorage.setItem('gemini-api-key', apiKeyInput);
        setError(null);
      } catch (e) {
        console.error("Failed to initialize GoogleGenAI:", e);
        setError("La clave de API proporcionada no es válida.");
        setAi(null); setApiKey('');
        localStorage.removeItem('gemini-api-key');
      }
    } else {
      setError("Por favor, introduce una clave de API.");
    }
  };

  const ideaAssistantConfig = {
    '🧬 Nicho': ['Belleza', 'Tecnología', 'Comida', 'Moda', 'Viajes', 'Fitness', 'Gaming', 'Finanzas', 'Libros (BookTok)', 'Mascotas', 'Limpieza (CleanTok)', 'Crecimiento Personal', 'Baile', 'Comedia', 'Psicología y emociones', 'Curiosidades / Datos random', 'Misterios / Teorías', 'Historia contada fácil', 'Noticias virales', 'Cultura pop / Famosos', 'Crímenes reales', 'Astrología / Signos', 'Relaciones y pareja', 'Chismes / Confesiones', 'Opiniones impopulares', 'Humor de pareja', 'Sarcasmo / Indirectas', 'Frases / Reflexiones', 'Reacciones', 'Conversaciones tipo chat', 'Mini series cómicas', 'Finales inesperados', 'Negocios y marketing digital', 'IA y automatización', 'Productividad y organización', 'Gadgets y productos virales', 'Transformaciones (antes/después)', 'Hacks de estudio / trabajo', '“Lo que nadie te dice…”', 'Consejos para la vida adulta', 'Cosas que deberías saber', 'Rarezas / Cosas extrañas', 'ASMR / Satisfying', 'Opinión / Debate', 'Tips para freelancers', 'Estilo de vida minimalista'],
    '🎬 Acción': ['Unboxing', 'Tutorial', 'Reseña', 'GRWM', 'Haul', 'DIY', 'Storytime', 'POV', 'Life Hack', 'Detrás de cámaras', 'Un día en mi vida', 'Transición', 'Transformación', 'Reacción', 'Tutorial paso a paso', 'Comparativa (barato vs caro)', 'Opinión / review', 'Top 5 o ranking', 'Lista de consejos', 'Antes y después', 'Narración con voz en off', 'Texto en pantalla con música', 'Conversación ficticia', 'Escena actuada (sketch)', 'Historia en partes (parte 1, parte 2…)', 'Entrevista / Preguntas en la calle', 'Test o quiz interactivo', 'Mini documental', 'Desmontando un mito', 'Experimento', 'Lo que pedir vs lo que llega', 'Simulación (chat, llamada, noticia)', 'Retos / challenges', 'Recomendaciones personales', 'Opiniones de seguidores', 'Dramatización con final inesperado', '“Si tuviera que empezar de cero…”', '“Cosas que haría diferente…”', 'Resumen de hechos o noticias', 'Voice-over narrativo', 'Consejos rápidos (microtips)'],
    '🏙️ Ambiente': ['Escritorio minimalista', 'Cocina moderna', 'Fondo de ciudad', 'Naturaleza', 'Estudio con neón', 'Habitación acogedora', 'Interior de coche', 'Cafetería estética', 'Gimnasio', 'Playa', 'Oficina productiva', 'Biblioteca / Librería', 'Casa inteligente', 'Restaurante elegante', 'Calle urbana', 'Atardecer cinematográfico', 'Habitación gamer', 'Terraza o rooftop', 'Biblioteca vintage', 'Bosque o jardín', 'Mercado callejero', 'Estación de tren o aeropuerto', 'Clase o sala de estudio', 'Sala de cine o teatro', 'Taller / estudio creativo', 'Tienda o centro comercial'],
    '🎨 Estilo Visual': ['Cinemático', 'Luz natural suave', 'Vibrante y colorido', 'Retro 90s', 'Lujo y elegancia', 'Estilo documental', 'Cámara en mano', 'Look de ensueño', 'Blanco y negro', 'Estilo vlog', 'Texto en pantalla minimalista', 'ASMR visual', 'Storytelling con voz en off', 'Aesthetic minimalista', 'Stop motion creativo', 'Estilo vintage / polaroid', 'Ilustrado o animado', 'Estilo podcast (fijo con micro)', 'Vertical con subtítulos dinámicos', 'Tipo trailer de película', 'Flashback / efecto nostálgico', 'Efecto glitch o futurista', 'Tipo diario visual', 'Estilo comercial / publicitario'],
  };

  const handleTagClick = (tag) => setPrompt(prev => prev ? `${prev}, ${tag}` : tag);
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        const b64 = result.split(',')[1];
        setUploadedImage({ b64, mimeType: file.type, url: result });
      };
      reader.readAsDataURL(file);
    }
  };
  const handleRemoveImage = () => setUploadedImage(null);

  const generateImages = async () => {
    if (!ai) { setError('Por favor, guarda una clave de API válida.'); return; }
    if (!prompt && !uploadedImage) { setError('Por favor, describe una escena o sube una imagen.'); return; }
    setIsLoading(true); setError(null); setImages([]);
    try {
      let imageDataUrls = [];
      if (uploadedImage) {
        const imagePart = { inlineData: { data: uploadedImage.b64, mimeType: uploadedImage.mimeType } };
        const textPart = { text: prompt || 'Genera una variación de alta calidad de esta imagen.' };
        const requests = Array(4).fill(0).map(() => 
            ai.models.generateContent({
                model: 'gemini-2.5-flash-image', contents: { parts: [imagePart, textPart] },
                config: { responseModalities: [Modality.IMAGE, Modality.TEXT] }
            })
        );
        const responses = await Promise.all(requests);
        imageDataUrls = responses.map(response => {
            const imagePart = response.candidates[0].content.parts.find(p => p.inlineData);
            return imagePart?.inlineData ? `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}` : '';
        }).filter(Boolean);
      } else {
        const response = await ai.models.generateImages({
          model: 'imagen-4.0-generate-001',
          prompt: `UGC video style, ${prompt}, vertical format 9:16, hyperrealistic`,
          config: { numberOfImages: 4, outputMimeType: 'image/jpeg', aspectRatio: '9:16' },
        });
        imageDataUrls = response.generatedImages.map(img => `data:image/jpeg;base64,${img.image.imageBytes}`);
      }
      setImages(imageDataUrls);
    } catch (err) {
      console.error(err);
      setError('Hubo un error al generar las imágenes.');
    } finally {
      setIsLoading(false);
    }
  };

  const generateScriptHelper = async (imageBytes, mimeType, originalPrompt, isContinuation, voiceStyle) => {
    if (!ai) throw new Error("API client not initialized.");
    const scriptPrompt = isContinuation
      ? `Eres un director de contenido UGC y un storyteller experto. Esta imagen es el fotograma final del video anterior. La idea original era '${originalPrompt}'. 
      Tu tarea es planificar la siguiente escena. Debes:
      1. Describir la siguiente acción visual: ¿Qué hace el personaje a continuación? Debe ser un avance claro y dinámico. Sé específico.
      2. Escribir un guion de voz en off: Un guion corto (2-3 frases) que coincida con la acción y con un estilo de voz de '${voiceStyle}'.
      Devuelve tu respuesta únicamente como un objeto JSON.`
      : `Eres un director de contenido UGC. Basado en esta imagen y la idea original '${originalPrompt}', planifica la primera escena. Debes:
      1. Describir la acción visual inicial.
      2. Escribir un guion de voz en off corto (2-3 frases) con un estilo de voz de '${voiceStyle}'.
      Devuelve tu respuesta únicamente como un objeto JSON.`;
      
    const imagePart = { inlineData: { data: imageBytes, mimeType } };
    const textPart = { text: scriptPrompt };
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    script: { type: Type.STRING, description: 'El guion corto para la voz en off.' },
                    actionDescription: { type: Type.STRING, description: 'Descripción de la acción visual.' },
                },
                required: ["script", "actionDescription"],
            },
        },
    });
    try {
      return JSON.parse(response.text);
    } catch (e) {
      console.error("Error al parsear JSON de la IA:", response.text, e);
      throw new Error("La IA no pudo generar un plan de escena válido.");
    }
  };

  const getLastFrameAsBase64 = (videoUrl) => {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.style.display = 'none'; video.muted = true; video.playsInline = true; video.src = videoUrl; video.crossOrigin = "anonymous";
      video.addEventListener('seeked', () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = video.videoWidth; canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error("Could not get canvas context"));
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          const match = dataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
          if (!match) return reject(new Error("Could not create base64 image from frame."));
          const [, mimeType, b64] = match;
          video.remove(); resolve({ b64, mimeType });
        } catch (e) { reject(e); }
      }, { once: true });
      video.addEventListener('loadedmetadata', () => { video.currentTime = video.duration; });
      video.addEventListener('error', (e) => { video.remove(); reject(e); });
      document.body.appendChild(video); video.load();
    });
  };

  const planCurrentScene = useCallback(async () => {
    try {
        const step = storyGenerationState.currentStep;
        let imageInfo;
        if (step === 1) {
            const match = storyGenerationState.initialImageSrc.match(/^data:(image\/\w+);base64,(.*)$/);
            if (!match) throw new Error("Formato de imagen inicial inválido.");
            imageInfo = { mimeType: match[1], b64: match[2] };
        } else {
            imageInfo = storyGenerationState.lastFrame;
        }
        
        const plan = await generateScriptHelper(imageInfo.b64, imageInfo.mimeType, prompt, step > 1, audioSettings.voice);
        setStoryGenerationState(prev => ({ ...prev, phase: 'awaitingApproval', currentPlan: plan }));
    } catch (err) {
        setStoryGenerationState(prev => ({ ...prev, phase: 'error', error: err instanceof Error ? err.message : "Error desconocido." }));
    }
  }, [storyGenerationState.currentStep, storyGenerationState.initialImageSrc, storyGenerationState.lastFrame, prompt, audioSettings.voice, ai]);


  const animateCurrentScene = useCallback(async () => {
    try {
        const step = storyGenerationState.currentStep;
        let imageInfo;
        if (step === 1) {
            const match = storyGenerationState.initialImageSrc.match(/^data:(image\/\w+);base64,(.*)$/);
            imageInfo = { mimeType: match[1], b64: match[2] };
        } else {
            imageInfo = storyGenerationState.lastFrame;
        }

        const { script, actionDescription } = storyGenerationState.currentPlan;
        const videoPrompt = `¡Acción! Anima esta imagen para un video UGC de forma dinámica.
ACCIÓN CLAVE: "${actionDescription}".
GUION HABLADO (con voz de ${audioSettings.voice}): "${script}".
Es crucial que la animación muestre un progreso claro y movimiento. La persona debe realizar la acción descrita y sincronizar sus labios con el guion en español.`;
        
        let operation = await ai.models.generateVideos({
            model: 'veo-2.0-generate-001', prompt: videoPrompt,
            image: { imageBytes: imageInfo.b64, mimeType: imageInfo.mimeType },
            config: { numberOfVideos: 1 }
        });
        while (!operation.done) {
            await new Promise(resolve => setTimeout(resolve, 5000));
            operation = await ai.operations.getVideosOperation({ operation });
        }
        
        if (operation.error) throw new Error(`La generación del video ${step} falló: ${operation.error.message || 'Error'}`);
        if (operation.response?.promptFeedback?.blockReason) throw new Error(`El video ${step} fue bloqueado.`);
        
        const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
        if (!downloadLink) throw new Error(`No se pudo obtener el enlace de descarga para el video ${step}.`);
        
        const response = await fetch(downloadLink);
        if (!response.ok) throw new Error(`Error al descargar el video ${step}`);
        
        const videoBlob = await response.blob();
        const videoUrl = URL.createObjectURL(videoBlob);
        
        const newVideos = [...storyGenerationState.videos, { url: videoUrl, plan: storyGenerationState.currentPlan }];
        
        if (newVideos.length < 4) {
            const lastFrame = await getLastFrameAsBase64(videoUrl);
            setStoryGenerationState(prev => ({
                ...prev,
                videos: newVideos,
                lastFrame: lastFrame,
                currentStep: prev.currentStep + 1,
                phase: 'planning',
                message: `Planificando escena ${prev.currentStep + 1}/4...`
            }));
        } else {
            setStoryGenerationState(prev => ({ ...prev, videos: newVideos, phase: 'done', message: '¡Tu historia está lista!' }));
        }
    } catch (err) {
        setStoryGenerationState(prev => ({ ...prev, phase: 'error', error: err instanceof Error ? err.message : "Error desconocido." }));
    }
  }, [ai, audioSettings.voice, storyGenerationState]);

  useEffect(() => {
    if (storyGenerationState.phase === 'planning' && storyGenerationState.isActive) {
      planCurrentScene();
    } else if (storyGenerationState.phase === 'animating' && storyGenerationState.isActive) {
      animateCurrentScene();
    }
  }, [storyGenerationState.phase, storyGenerationState.isActive, planCurrentScene, animateCurrentScene]);
  
  const handleCreateStory = (imgSrc) => {
    if (!ai) {
      setStoryGenerationState({ phase: 'error', isActive: true, error: 'Por favor, guarda una clave de API válida.' });
      return;
    }
    setStoryGenerationState({
      ...initialStoryState,
      isActive: true,
      phase: 'planning',
      currentStep: 1,
      message: 'Planificando escena 1/4...',
      initialImageSrc: imgSrc,
    });
  };

  const handleApprovePlan = () => {
    setStoryGenerationState(prev => ({
      ...prev,
      phase: 'animating',
      message: `Animando video ${prev.currentStep}/4... (esto puede tardar)`
    }));
  };

  const handleRelaunchPlan = () => {
    setStoryGenerationState(prev => ({
      ...prev,
      phase: 'planning',
      message: `Buscando una nueva idea para la escena ${prev.currentStep}...`
    }));
  };

  const closeStoryModal = () => {
    storyGenerationState.videos.forEach(v => URL.revokeObjectURL(v.url));
    setStoryGenerationState(initialStoryState);
  };
  
  const StoryModal = () => {
    const sgs = storyGenerationState;
    const handleDownloadAll = () => {
      sgs.videos.forEach((video, index) => {
        const a = document.createElement('a');
        a.href = video.url;
        a.download = `ugc-story-part-${index + 1}.mp4`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
      });
    };

    const renderContent = () => {
        if (sgs.phase === 'error') {
            return React.createElement('div', { className: 'loader-container' },
                React.createElement('h2', { style: { color: '#e53e3e' } }, 'Error en la Generación'),
                React.createElement('p', { className: 'error-message' }, sgs.error),
                React.createElement('button', { onClick: closeStoryModal, className: 'generate-button' }, 'Cerrar')
            );
        }

        if (sgs.phase === 'done') {
            return React.createElement(React.Fragment, null,
                React.createElement('h2', null, '¡Tu historia en video está lista!'),
                React.createElement('div', { className: 'story-grid' },
                    sgs.videos.map((video, index) => (
                        React.createElement('div', { key: index, className: 'story-video-card' },
                            React.createElement('video', { src: video.url, controls: true, loop: true, playsInline: true, className: 'video-player-small' }),
                            React.createElement('a', { href: video.url, download: `ugc-story-part-${index + 1}.mp4`, className: 'download-video-btn-small' }, `Parte ${index + 1}`)
                        )
                    ))
                ),
                React.createElement('button', { onClick: handleDownloadAll, className: 'generate-button download-all-btn' }, 'Descargar los 4 Videos (Compilar)')
            );
        }

        if (sgs.phase === 'awaitingApproval') {
            return React.createElement('div', { className: 'approval-view' },
                React.createElement('h2', null, `Plan para el Video ${sgs.currentStep}/4`),
                React.createElement('div', { className: 'plan-details' },
                    React.createElement('h4', null, '🎬 Acción Propuesta:'),
                    React.createElement('p', null, sgs.currentPlan.actionDescription),
                    React.createElement('h4', null, '🎙️ Guion Propuesto:'),
                    React.createElement('p', null, `"${sgs.currentPlan.script}"`)
                ),
                React.createElement('div', { className: 'modal-actions' },
                    React.createElement('button', { onClick: handleRelaunchPlan, className: 'generate-button relaunch-btn' }, '🔄 Relanzar Idea'),
                    React.createElement('button', { onClick: handleApprovePlan, className: 'generate-button approve-btn' }, '✅ Aprobar y Animar')
                )
            );
        }
        
        // Default to progress view for 'planning' and 'animating'
        return React.createElement('div', { className: 'loader-container' },
            React.createElement('h2', null, 'Creando tu historia...'),
            React.createElement('div', { className: 'story-progress-grid' },
                [...Array(4)].map((_, index) => (
                    React.createElement('div', { key: index, className: `progress-slot ${sgs.videos[index] ? 'completed' : ''}` },
                        sgs.videos[index] ? (
                            React.createElement('video', { src: sgs.videos[index].url, muted: true, playsInline: true, autoPlay: true, loop: true, className: 'progress-video-preview' })
                        ) : (
                            React.createElement(React.Fragment, null,
                                (sgs.phase === 'planning' || sgs.phase === 'animating') && index + 1 === sgs.currentStep && React.createElement('div', { className: 'spinner' }),
                                React.createElement('span', { className: 'progress-number' }, index + 1)
                            )
                        )
                    )
                ))
            ),
            React.createElement('p', { className: 'progress-message' }, sgs.message)
        );
    };

    return (
        React.createElement('div', { className: 'modal-overlay' },
            React.createElement('div', { className: 'modal-content story-modal-content' },
                React.createElement('button', { onClick: closeStoryModal, className: 'close-modal-btn', 'aria-label': 'Cerrar' }, '×'),
                renderContent()
            )
        )
    );
  }

  return (
    React.createElement('div', { className: 'container' },
      storyGenerationState.isActive && React.createElement(StoryModal, null),
      React.createElement('header', null,
        React.createElement('h1', null, 'Creador de Video UGC'),
        React.createElement('p', null, 'Genera ideas visuales para tu próximo video viral.')
      ),
      
      React.createElement('main', null,
          React.createElement('div', { className: 'api-key-section' },
            React.createElement('input', { type: 'password', placeholder: 'Pega tu clave de API de Google Gemini aquí', value: apiKeyInput, onChange: (e) => setApiKeyInput(e.target.value), 'aria-label': 'API Key Input' }),
            React.createElement('button', { onClick: handleSaveApiKey }, 'Guardar Clave')
          ),
          React.createElement('p', { className: 'api-key-warning' }, 'Tu clave de API se guarda localmente en tu navegador.'),

          React.createElement('div', { className: 'prompt-builder' },
            React.createElement('textarea', {
              value: prompt, onChange: (e) => setPrompt(e.target.value),
              placeholder: uploadedImage ? "Describe los cambios o el estilo a aplicar..." : "Describe la escena para tu video UGC...",
              'aria-label': 'Descripción de la escena'
            }),

            React.createElement('div', { className: 'separator' }, React.createElement('span', null, 'O')),
            
            React.createElement('div', { className: 'image-uploader' },
              uploadedImage ? (
                  React.createElement('div', { className: 'image-preview-container' },
                      React.createElement('img', { src: uploadedImage.url, alt: 'Referencia', className: 'image-preview' }),
                      React.createElement('button', { onClick: handleRemoveImage, className: 'remove-image-btn', 'aria-label': 'Quitar imagen' }, '×')
                  )
              ) : (
                  React.createElement('label', { htmlFor: 'file-upload', className: 'file-upload-label' }, '✨ O Subir una Imagen de Referencia')
              ),
              React.createElement('input', { id: 'file-upload', type: 'file', onChange: handleImageUpload, accept: 'image/*', style: { display: 'none' } })
            ),

            React.createElement('div', { className: 'audio-options' },
              React.createElement('div', { className: 'audio-option-group' },
                React.createElement('label', { htmlFor: 'voice-select' }, '🎙️ Estilo de Voz'),
                React.createElement('select', { 
                  id: 'voice-select', 
                  value: audioSettings.voice,
                  onChange: e => setAudioSettings(prev => ({ ...prev, voice: e.target.value }))
                },
                  React.createElement('option', null, 'Voz neutra y clara'),
                  React.createElement('option', null, 'Voz masculina energética'),
                  React.createElement('option', null, 'Voz femenina calmada'),
                  React.createElement('option', null, 'Narrador de documental'),
                  React.createElement('option', null, 'Tono conversacional y amigable')
                )
              )
            ),

            React.createElement('div', { className: 'idea-assistant' },
              Object.entries(ideaAssistantConfig).map(([category, tags]) => (
                React.createElement('div', { key: category, className: 'assistant-category' },
                  React.createElement('h3', null, category),
                  React.createElement('div', { className: 'tags' },
                    tags.map(tag => (
                      React.createElement('button', { key: tag, className: 'tag', onClick: () => handleTagClick(tag) }, tag)
                    ))
                  )
                )
              ))
            ),
            React.createElement('button', { className: 'generate-button', onClick: generateImages, disabled: isLoading || storyGenerationState.isActive || !ai },
              isLoading ? 'Generando...' : '🎨 Generar 4 Ideas Visuales'
            )
          ),

          isLoading && React.createElement('div', { className: 'loader-container' },
            React.createElement('div', { className: 'spinner' }),
            React.createElement('p', null, 'Buscando la toma perfecta...')
          ),
          error && React.createElement('p', { className: 'error-message' }, error),
          images.length > 0 && React.createElement('div', { className: 'results-grid' },
            images.map((imgSrc, index) => (
              React.createElement('div', { key: index, className: 'result-card' },
                React.createElement('img', { src: imgSrc, alt: `Generated image ${index + 1}` }),
                React.createElement('div', { className: 'card-actions' },
                    React.createElement('button', { onClick: () => handleCreateStory(imgSrc), disabled: storyGenerationState.isActive || !ai },
                        '🎬 Crear Historia Interactiva'
                    )
                )
              )
            ))
          )
      )
    )
  );
};

const root = createRoot(document.getElementById('root'));
root.render(React.createElement(App, null));
