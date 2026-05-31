// ========================================================
// Prepact AI Training Pipeline - TTS/ASR Module
// ========================================================

// ========================================================
// TEXT-TO-SPEECH (TTS) - iApp.co.th API
// ========================================================
class TTSService {
    constructor() {
        this.apiKey = null;
        this.isSpeaking = false;
    }

    setApiKey(key) {
        this.apiKey = key;
    }

    async speak(text, options = {}) {
        if (!this.apiKey) {
            console.warn('TTS API key not set, using Web Speech API fallback');
            return this.speakWithWebSpeech(text);
        }

        if (this.isSpeaking) {
            window.speechSynthesis.cancel();
        }

        this.isSpeaking = true;
        const speed = options.speed || 1.0;

        try {
            const response = await fetch("https://api.iapp.co.th/v3/store/audio/tts", {
                method: "POST",
                headers: {
                    "apikey": this.apiKey,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ text, speed })
            });

            if (!response.ok) {
                throw new Error(`TTS API Error: ${response.status}`);
            }

            const pcm = new Uint8Array(await response.arrayBuffer());
            const wav = this.pcmToWav(pcm, 24000, 1);
            const audio = new Audio(URL.createObjectURL(new Blob([wav], { type: "audio/wav" })));

            return new Promise((resolve, reject) => {
                audio.onended = () => {
                    this.isSpeaking = false;
                    resolve();
                };
                audio.onerror = (e) => {
                    this.isSpeaking = false;
                    reject(e);
                };
                audio.play();
            });

        } catch (error) {
            this.isSpeaking = false;
            console.error('TTS Error:', error);
            throw error;
        }
    }

    // Fallback to Web Speech API if API fails
    speakWithWebSpeech(text) {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();

            return new Promise((resolve) => {
                // Voices may need to be loaded
                const setVoice = () => {
                    const utterance = new SpeechSynthesisUtterance(text);
                    utterance.lang = 'th-TH';

                    // Try to find Thai voice
                    const voices = window.speechSynthesis.getVoices();
                    const thaiVoice = voices.find(v => v.lang.startsWith('th'));
                    if (thaiVoice) {
                        utterance.voice = thaiVoice;
                    }

                    utterance.rate = 1.0;
                    utterance.pitch = 1.0;
                    utterance.onend = resolve;
                    utterance.onerror = resolve;
                    window.speechSynthesis.speak(utterance);
                };

                const voices = window.speechSynthesis.getVoices();
                if (voices.length === 0) {
                    window.speechSynthesis.onvoiceschanged = () => setVoice();
                } else {
                    setVoice();
                }
            });
        }
        return Promise.reject(new Error('Web Speech API not supported'));
    }

    stop() {
        window.speechSynthesis.cancel();
        this.isSpeaking = false;
    }

    pcmToWav(pcm, sampleRate, channels) {
        const buf = new ArrayBuffer(44 + pcm.byteLength);
        const v = new DataView(buf);
        const write = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
        write(0, "RIFF"); v.setUint32(4, 36 + pcm.byteLength, true);
        write(8, "WAVE"); write(12, "fmt ");
        v.setUint32(16, 16, true); v.setUint16(20, 1, true);
        v.setUint16(22, channels, true); v.setUint32(24, sampleRate, true);
        v.setUint32(28, sampleRate * channels * 2, true);
        v.setUint16(32, channels * 2, true); v.setUint16(34, 16, true);
        write(36, "data"); v.setUint32(40, pcm.byteLength, true);
        new Uint8Array(buf, 44).set(pcm);
        return buf;
    }
}

// ========================================================
// SPEECH-TO-TEXT (ASR) - HuggingFace Whisper
// ========================================================
class ASRService {
    constructor() {
        this.hfToken = null;
        this.modelEndpoint = "https://api-inference.huggingface.co/models/biodatlab/whisper-th-medium-combined";
        this.recognition = null;
        this.isListening = false;
    }

    setToken(token) {
        this.hfToken = token;
    }

    // Use Web Speech API for real-time recognition
    initWebSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn('Web Speech API not supported');
            return null;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;  // Keep listening until manually stopped
        recognition.interimResults = false;  // Show results while speaking
        recognition.lang = 'th-TH';
        return recognition;
    }

    // Start listening with Web Speech API
    startListeningWebSpeech(onResult, onError) {
        // Bug #5 Fix: หยุด recognition เดิมก่อนเริ่มใหม่
        if (this.recognition) {
            try {
                this.recognition.abort();
            } catch (e) {
                // Ignore if not running
            }
        }

        this.recognition = this.initWebSpeechRecognition();

        if (!this.recognition) {
            if (typeof onError === 'function') onError('⚠️ เบราว์เซอร์ไม่รองรับ Speech Recognition');
            return;
        }

        // เปิดสวิตช์ควบคุมหลักของหลังบ้าน
        this.isListening = true;

        this.recognition.continuous = true;
        this.recognition.interimResults = true;

        this.recognition.onstart = () => {
            console.log('ASR: Listening started');
        };

        // 🌟 ต่อท่อลำเลียงข้อมูลส่งกลับไปให้หน้าบ้านผ่านทาง Callback Function 
        this.recognition.onresult = (event) => {
            let finalTranscript = '';
            let interimTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            if ((finalTranscript || interimTranscript) && typeof onResult === 'function') {
                const isFinalResult = event.results[event.results.length - 1].isFinal;
                onResult(finalTranscript, interimTranscript, isFinalResult);
            }
        };

        this.recognition.onerror = (event) => {
            console.error('ASR Error:', event.error);
            if (event.error === 'not-allowed') {
                if (typeof onError === 'function') onError('not-allowed');
            }
        };

        // 🌟 ลูปคืนชีพไมค์อัจฉริยะ: ตรวจสอบสถานะเข้มงวด
        this.recognition.onend = () => {
            // ตราบใดที่สัญญาณหลังบ้านยังเป็น true (หลุดเองอัตโนมัติ) ให้ทำกาารรีสตาร์ทไมค์ต่อเนื่อง
            if (this.isListening) {
                console.log('ASR Stopped automatically. Re-igniting in 400ms...');
                setTimeout(() => {
                    if (this.isListening) {
                        try {
                            this.recognition.start();
                            console.log('ASR Re-ignited successfully!');
                        } catch (e) {
                            console.log('Could not restart ASR immediately, retrying...');
                            setTimeout(() => {
                                if (this.isListening) { try { this.recognition.start(); } catch(err) {} }
                            }, 300);
                        }
                    }
                }, 400);
            } else {
                console.log('ASR Stopped manually by user. Quiet zone.');
            }
        };

        try {
            this.recognition.start();
        } catch (e) {
            console.log('Recognition start error:', e);
            this.isListening = false;
            if (typeof onError === 'function') onError(e.message);
        }
    }

    // 🌟 สร้างฟังก์ชัน คัตเอาต์ใหญ่ สำหรับกดหยุดปิดสัญญาณเสียงเด็ดขาด
    stopListening(isStop) {
        this.isListening = false;
        if (this.recognition) {
            try {
                // เคลียร์ค่า onend ชั่วคราวก่อนกดปิด เพื่อตัดจังหวะไม่ให้ตัวมันเองสั่งออโต้รันตอนไมค์แครช
                this.recognition.onend = null; 
                this.recognition.abort();
                console.log('ASR System: Hardware Mic completely shut down.');
            } catch (e) {
                console.log('Mic already closed');
            }
        }
    }

    // Use HuggingFace API for transcription (alternative method)
    async transcribeWithAPI(audioBlob) {
        if (!this.hfToken) {
            throw new Error('HuggingFace token not set');
        }

        const response = await fetch(this.modelEndpoint, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${this.hfToken}`
            },
            body: audioBlob
        });

        if (response.status === 503) {
            // Model is loading, wait and retry
            const err = await response.json();
            const wait = (err.estimated_time ?? 20) * 1000;
            await new Promise(r => setTimeout(r, wait));
            return this.transcribeWithAPI(audioBlob);
        }

        if (!response.ok) {
            throw new Error(`ASR API Error: ${response.status}`);
        }

        const data = await response.json();
        return data.text;
    }
}

// ========================================================
// AI Training Conversation Pipeline
// ========================================================
class TrainingPipeline {
    constructor() {
        this.tts = new TTSService();
        this.asr = new ASRService();
        this.sessionId = null;
        this.currentQuestion = null;
        this.questionNumber = 0;
        this.totalQuestions = 5;
        this.API_BASE = 'http://10.4.53.25:4004';
    }

    // Initialize with API keys
    init(ttsApiKey, hfToken) {
        this.tts.setApiKey(ttsApiKey);
        this.asr.setToken(hfToken);
    }

    // Start a new training session
    async startSession(level, personality, title, script) {
        try {
            const response = await fetch(`${this.API_BASE}/api/training/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ level, personality, title, script })
            });

            if (!response.ok) {
                throw new Error('Failed to start training session');
            }

            const result = await response.json();
            this.sessionId = result.session_id;
            this.currentQuestion = result.first_question;
            this.questionNumber = 1;

            return result;
        } catch (error) {
            console.error('Start session error:', error);
            throw error;
        }
    }

    // Ask current question with TTS
    async askQuestion() {
        if (!this.currentQuestion) {
            throw new Error('No current question');
        }

        const questionText = this.currentQuestion.question;
        console.log(`Question ${this.questionNumber}: ${questionText}`);

        // Speak the question
        try {
            await this.tts.speak(questionText);
        } catch (e) {
            // Fallback to web speech
            await this.tts.speakWithWebSpeech(questionText);
        }

        return questionText;
    }

    // Listen for user's answer with ASR
    listenForAnswer(onResult, onError) {
        this.asr.startListeningWebSpeech(onResult, onError);
    }

    stopListening() {
        this.asr.stopListening();
    }

    // Submit answer and get next question
    async submitAnswer(answer) {
        if (!this.sessionId) {
            throw new Error('No active session');
        }

        try {
            const response = await fetch(`${this.API_BASE}/api/training/answer`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: this.sessionId,
                    answer: answer
                })
            });

            const result = await response.json();

            if (result.is_complete) {
                this.currentQuestion = null;
                return {
                    isComplete: true,
                    score: result.final_score,
                    score_accuracy: result.score_accuracy,
                    score_fluency: result.score_fluency,
                    score_time: result.score_time,
                    totalQuestions: this.totalQuestions
                };
            }

            this.currentQuestion = result.next_question;
            this.questionNumber++;

            return {
                isComplete: false,
                question: this.currentQuestion,
                questionNumber: this.questionNumber
            };

        } catch (error) {
            console.error('Submit answer error:', error);
            throw error;
        }
    }

    // End session and get summary
    async endSession() {
        if (!this.sessionId) {
            return null;
        }

        const token = localStorage.getItem('userToken') || '';

        try {
            const response = await fetch(`${this.API_BASE}/api/training/end`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + token
                },
                body: JSON.stringify({ session_id: this.sessionId })
            });

            const result = await response.json();
            this.sessionId = null;
            return result;

        } catch (error) {
            console.error('End session error:', error);
            throw error;
        }
    }

    // Get current question without speaking
    getCurrentQuestion() {
        return this.currentQuestion;
    }

    // Get remaining time for current question
    getTimeRemaining() {
        return this.currentQuestion?.time_limit_seconds || 120;
    }
}

// Export for use in other files
window.TTSService = TTSService;
window.ASRService = ASRService;
window.TrainingPipeline = TrainingPipeline;