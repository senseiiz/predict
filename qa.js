
let isRecordingAnswer = false;
document.addEventListener('DOMContentLoaded', function () {
    // ==========================================
    // TRAINING Q&A FLOW WITH TTS/ASR
    // ==========================================

    const currentPage = window.location.pathname.split("/").pop();
    if (currentPage !== 'qa.html') return;

    const token = localStorage.getItem('userToken');
    if (!token) {
        alert("กรุณาเข้าสู่ระบบก่อนใช้งาน");
        window.location.href = 'login.html';
        return;
    }

    // ==========================================
    // UI ELEMENTS
    // ==========================================
    const speakBtn = document.getElementById('speakBtn');
    const playQuestionBtn = document.getElementById('playQuestionBtn');
    const textOutput = document.getElementById('textOutput');
    const submitAnswerBtn = document.getElementById('submitAnswerBtn');
    const lecturerAvatar = document.getElementById("lecturerAvatar");
    const questionDisplay = document.getElementById("questionDisplay");
    const questionNumberDisplay = document.getElementById("questionNumberDisplay");
    const timerDisplay = document.getElementById("timerDisplay");
    const statusMessage = document.getElementById("statusMessage");
    const useradminElement = document.getElementById('displayUsername');

    // ==========================================
    // TRAINING PIPELINE INSTANCE
    // ==========================================
    const pipeline = new TrainingPipeline();

    // Load saved API keys from localStorage
    const savedTtsKey = localStorage.getItem('ttsApiKey');
    const savedHfToken = localStorage.getItem('hfToken');
    if (savedTtsKey || savedHfToken) {
        pipeline.init(savedTtsKey, savedHfToken);
    } else {
        // Fetch TTS key from backend
        fetch('http://10.4.53.25:4004/api/config/tts-key')
            .then(res => res.json())
            .then(data => {
                if (data.apiKey) {
                    pipeline.init(data.apiKey, null);
                }
            })
            .catch(err => console.log('Could not fetch TTS key:', err));
    }

    // ==========================================
    // STATE
    // ==========================================
    let currentSessionId = sessionStorage.getItem("trainingSessionId");
    let currentQuestion = JSON.parse(sessionStorage.getItem("firstQuestion") || "null");
    let questionCount = currentQuestion ? 1 : 0;
    let timerInterval = null;
    let timeRemaining = 120;
    let isRecordingAnswer = false;

    // ==========================================
    // USER INFO
    // ==========================================
    if (useradminElement && token) {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            const userData = JSON.parse(jsonPayload);
            if (useradminElement && userData.username) {
                useradminElement.textContent = userData.username.toUpperCase();
            }
        } catch (error) {
            console.error("Token decode error:", error);
        }
    }

    // ==========================================
    // SET AVATAR
    // ==========================================
    // 🛠️ 3. ตรวจสอบเงื่อนไขเพื่อเอารูปไปเสียบใช้งาน
    if (lecturerAvatar) {
        const savedAvatar = localStorage.getItem('selected_character_avatar');

        console.log(" ดึงพาธรูปภาพตัวละครจากหน้าเก่ามาได้คือ:", savedAvatar);

        if (savedAvatar && savedAvatar.trim() !== '') {

            // 🎯 หมัดเด็ดล็อกเป้า: บังคับวิ่งไปดึงตรงๆ จาก IP เซิร์ฟเวอร์หลังบ้านของพี่ยอดเลยครับ
            // (เอาเครื่องหมาย / ด้านหน้า savedAvatar ออกเพื่อไม่ให้เบิ้ล หรือตรวจสอบให้ URL ต่อกันสวยงาม)
            const cleanPath = savedAvatar.startsWith('/') ? savedAvatar : '/' + savedAvatar;

            // 🌟 ใส่ IP หลังบ้านของพี่ยอด (http://10.4.53.25:4004/) นำหน้าพาธไปเลยครับ!
            lecturerAvatar.src = `http://10.4.53.25:4004${cleanPath}`;

            console.log("🔗 บังคับลิงก์ src วิ่งไปดึงที่หลังบ้าน:", lecturerAvatar.src);
            console.log(" เปลี่ยนรูปโปรไฟล์ AI ในกล่องวิดีโอเป็นรูปที่เลือกสำเร็จ!");
        } else {
            lecturerAvatar.src = 'kind.gif';
            console.log(" ไม่พบรูปภาพเฉพาะตัวละคร ใช้รูปภาพดีฟอลต์ (kind.gif) แทน");
        }
    } else {
        console.error(" บั๊ก: หาแท็กที่มี id='lecturerAvatar' บนหน้าเว็บนี้ไม่เจอ ลองเช็กสเปลลิ่งดูนะครับ");
    }

    // ==========================================
    // CHECK SESSION
    // ==========================================
    if (!currentSessionId || !currentQuestion) {
        showStatus('❌ กรุณาเริ่มต้น Training จากหน้า Level ก่อน', 'error');
        setTimeout(() => window.location.href = 'level.html', 2000);
        return;
    }

    // Initialize pipeline session
    pipeline.sessionId = currentSessionId;
    pipeline.currentQuestion = currentQuestion;
    pipeline.questionNumber = questionCount;

    // ==========================================
    // DISPLAY QUESTION
    // ==========================================
    function displayQuestion(question) {
        if (questionDisplay) {
            questionDisplay.textContent = question.question || question;
        }
        timeRemaining = question.time_limit_seconds || 120;
        questionNumberDisplay.textContent = `คำถามที่ ${questionCount}/5`;
        updateTimerDisplay();
    }

    function updateTimerDisplay() {
        if (timerDisplay) {
            const mins = Math.floor(timeRemaining / 60);
            const secs = timeRemaining % 60;
            timerDisplay.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
            timerDisplay.className = timeRemaining <= 30 ? "timer-display timer-warning" : "timer-display";
        }
    }

    function showStatus(message, type = 'info') {
        if (statusMessage) {
            statusMessage.textContent = message;
            statusMessage.className = `status-message status-${type}`;
            setTimeout(() => {
                statusMessage.textContent = '';
                statusMessage.className = 'status-message';
            }, 3000);
        }
    }

    // ==========================================
    // SPEAK QUESTION (TTS)
    // ==========================================
    async function speakQuestion() {
        if (!currentQuestion) return;

        const questionText = currentQuestion.question;
        showStatus('🔊 กำลังอ่านคำถาม...', 'info');
        if (speakBtn) {
            speakBtn.disabled = true;
        }
        // Stop timer while speaking
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }

        try {
            await pipeline.tts.speak(questionText);
        } catch (e) {
            console.log('TTS failed, using Web Speech API fallback');
            try {
                await pipeline.tts.speakWithWebSpeech(questionText);
            } catch (fallbackError) {
                console.error('Web Speech fallback also failed:', fallbackError);
                showStatus('⚠️ ไม่สามารถอ่านคำถามได้', 'error');
                return;
            }
        }

        showStatus('', 'info');

        // Start timer AFTER TTS finishes
        startTimer();
        if (speakBtn) {
            speakBtn.disabled = false;
        }
    }

    // Play question button
    if (playQuestionBtn) {
        playQuestionBtn.addEventListener('click', speakQuestion);
    }

    // ==========================================
    // LISTEN FOR ANSWER (ASR - Web Speech)
    // ==========================================
    function startAnswerRecording() {
        if (!pipeline.asr.recognition) {
            pipeline.asr.recognition = pipeline.asr.initWebSpeechRecognition();
        }

        if (!pipeline.asr.recognition) {
            showStatus('⚠️ เบราว์เซอร์ไม่รองรับ Speech Recognition', 'error');
            return;
        }

        isRecordingAnswer = true;
        speakBtn.innerHTML = '<i class="fa-solid fa-stop"></i>';
        speakBtn.classList.add('recording');
        showStatus('🎤 กำลังฟังเสียง... พูดคำตอบได้เลย', 'info');

        // 🌟 ท่อไอดีรับข้อมูลเสียง แปลเสร็จแล้วยัดลงกล่องและไถหน้าจอลงล่างสุดทันที
        const onResultHandler = (finalTranscript, interimTranscript, isFinal) => {
            const textToAppend = finalTranscript || interimTranscript;

            if (textToAppend && isFinal) {
                const currentText = textOutput.value || '';
                textOutput.value = currentText ? currentText + ' ' + textToAppend.trim() : textToAppend.trim();

                // ใช้ requestAnimationFrame ช่วยปรับแต่งกล่องขนาดความสูงเรียลไทม์ไม่ให้กระทบ CPU
                requestAnimationFrame(() => {
                    const inputEvent = new Event('input', { bubbles: true });
                    textOutput.dispatchEvent(inputEvent);

                    setTimeout(() => {
                        textOutput.scrollTop = textOutput.scrollHeight;
                    }, 50);
                });
            } else if (interimTranscript) {
                showStatus('🎤 กำลังฟัง: ' + interimTranscript, 'info');
            }
        };

        // ฟังก์ชันเมื่อเจอปัญหาไมค์ใช้งานไม่ได้
        const onErrorHandler = (errorStatus) => {
            if (errorStatus === 'not-allowed') {
                showStatus('⚠️ กรุณาอนุญาตการใช้ไมโครโฟน', 'error');
                stopAnswerRecording();
            }
        };

        // สั่งเปิดไมค์ทำงานหลังบ้านพร้อมส่ง Callback คู่หูเข้าไปรันระบบ
        pipeline.asr.startListeningWebSpeech(onResultHandler, onErrorHandler);
    }

    // ==========================================
    // STOP RECORDING ANSWER
    // ==========================================
    function stopAnswerRecording() {
        // 🌟 บรรทัดทองคำ: สับคัตเอาต์ใหญ่ตัดระบบหลังบ้านทันทีก่อนกระชากปลั๊กไมค์
        console.log(isRecordingAnswer)
        if (isRecordingAnswer == false && pipeline && pipeline.asr) {
            pipeline.asr.stopListening();
            speakBtn.innerHTML = '<i class="fa-solid fa-microphone"></i>';
            speakBtn.classList.remove('recording');
            showStatus('🛑 หยุดบันทึกเสียงเรียบร้อย', 'success');
        }

        // คืนสถานะตัวแปรและหน้าตา UI ของปุ่มทั้งหมดให้เป็นปกติ
        isRecordingAnswer = false;
    }

    // Speak button - hold to record answer
    if (speakBtn) {
        // For click-to-talk behavior
        console.log(`ปุ่มกดไมค์ ${isRecordingAnswer}`)
        speakBtn.addEventListener('click', function () {
            if (!isRecordingAnswer) {
                startAnswerRecording();
                // Auto-stop after 10 seconds
                setTimeout(() => {
                    if (isRecordingAnswer) {
                        stopAnswerRecording();
                    }
                }, 10000);
            } else {
                stopAnswerRecording();
            }
        });
    }

    // ==========================================
    // TIMER
    // ==========================================
    function startTimer() {
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();
            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                showStatus('⏰ หมดเวลา!', 'warning');
                if (textOutput && textOutput.value.trim()) {
                    submitAnswer();
                }
            }
        }, 1000);
    }

    // ==========================================
    // SUBMIT ANSWER
    // ==========================================
    if (submitAnswerBtn) {
        submitAnswerBtn.addEventListener('click', submitAnswer);
    }

    async function submitAnswer() {
        const answer = textOutput ? textOutput.value.trim() : "";
        if (!answer) {
            showStatus('⚠️ กรุณาพิมพ์หรือพูดคำตอบก่อน', 'warning');
            return;
        }

        clearInterval(timerInterval);
        submitAnswerBtn.disabled = true;
        submitAnswerBtn.textContent = "กำลังส่งคำตอบ...";
        showStatus('⏳ กำลังประเมินคำตอบ...', 'info');

        // Stop any ongoing recording
        stopAnswerRecording();

        try {
            const result = await pipeline.submitAnswer(answer);

            if (result.isComplete) {
                // Training complete - call endSession to save to database
                pipeline.endSession().then(() => {
                    sessionStorage.setItem("userFinalScore", result.score);
                    sessionStorage.setItem("scoreAccuracy", result.score_accuracy);
                    sessionStorage.setItem("scoreFluency", result.score_fluency);
                    sessionStorage.setItem("scoreTime", result.score_time);
                    showStatus('🎉 Training เสร็จสมบูรณ์! คะแนน: ' + result.score, 'success');
                    setTimeout(() => window.location.href = 'result.html', 2000);
                });
            } else {
                // Next question
                questionCount = result.questionNumber;
                currentQuestion = result.question;
                sessionStorage.setItem("firstQuestion", JSON.stringify(currentQuestion));

                displayQuestion(currentQuestion);

                // Auto-play next question - timer starts AFTER TTS finishes (inside speakQuestion)
                setTimeout(() => {
                    speakQuestion();
                }, 1000);

                textOutput.value = "";
                submitAnswerBtn.disabled = false;
                submitAnswerBtn.textContent = "ส่งคำตอบ";
            }

        } catch (error) {
            console.error("Submit answer error:", error);
            showStatus('❌ เกิดข้อผิดพลาด: ' + error.message, 'error');
            submitAnswerBtn.disabled = false;
            submitAnswerBtn.textContent = "ส่งคำตอบ";
            startTimer();
        }
    }

    // ==========================================
    // INITIALIZATION
    // ==========================================
    displayQuestion(currentQuestion);

    // Ask question with TTS - timer starts AFTER TTS finishes (inside speakQuestion)
    setTimeout(() => {
        speakQuestion();
    }, 1000);

    // ==========================================
    // CLEANUP ON PAGE EXIT (Bug #3 Fix)
    // ==========================================
    window.addEventListener('beforeunload', () => {
        if (timerInterval) {
            clearInterval(timerInterval);
        }
        if (pipeline && pipeline.asr && pipeline.asr.recognition) {
            try {
                pipeline.asr.recognition.stop();
            } catch (e) {
                // Ignore
            }
        }
    });

    // ==========================================
    // SIDEBAR TOGGLE (from script.js)
    // ==========================================
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");

    if (menuToggle && sidebar && mainWrapper) {
        menuToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            sidebar.classList.toggle("active");
            if (window.innerWidth > 768) {
                mainWrapper.classList.toggle("shifted");
            }
        });

        document.addEventListener('click', (e) => {
            if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove("active");
                mainWrapper.classList.remove("shifted");
            }
        });
    }
});