document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // ส่วนที่ 0: Toggle Password (ใช้ได้ทุกหน้าที่มี password field)
    // ==========================================
    const currentPage0 = window.location.pathname.split("/").pop();

    if (currentPage0 === 'login.html' || currentPage0 === 'signUp.html') {
        const passwordInput = document.getElementById("password");
        const togglePassword = document.getElementById("togglePassword");
        if (togglePassword && passwordInput) {
            togglePassword.addEventListener("click", () => {
                const isPassword = passwordInput.getAttribute("type") === "password";
                if (isPassword) {
                    passwordInput.setAttribute("type", "text");
                    togglePassword.classList.remove("fa-eye-slash");
                    togglePassword.classList.add("fa-eye");
                } else {
                    passwordInput.setAttribute("type", "password");
                    togglePassword.classList.remove("fa-eye");
                    togglePassword.classList.add("fa-eye-slash");
                }
            });
        }
    }

    // ==========================================
    // ส่วนที่ 1: ระบบจัดการหน้าต่างป๊อปอัป (Contact Modal)
    // ==========================================
    const modal = document.getElementById("contactModal");
    const contactBtn = document.querySelector(".btn-contact");
    const closeBtn = document.querySelector(".close-btn");

    // 1. เมื่อคลิกปุ่ม contact us ให้เปิดป๊อปอัปขึ้นมา
    if (contactBtn) {
        contactBtn.addEventListener("click", () => {
            modal.style.display = "flex";
        });
    }

    // 2. เมื่อคลิกปุ่มกากบาท (X) ให้ปิดป๊อปอัป
    if (closeBtn) {
        closeBtn.addEventListener("click", () => {
            modal.style.display = "none";
        });
    }

    // 3. เมื่อคลิกพื้นที่ว่างๆ นอกตัวกล่องป๊อปอัป ให้ปิดป๊อปอัปด้วย
    window.addEventListener("click", (event) => {
        if (event.target === modal) {
            modal.style.display = "none";
        }
    });


    // ==========================================
    // ส่วนที่ 2: ระบบยิง Login API ยืนยันตัวตน (Fix ค่าเทส)
    // ==========================================
    const loginBtn = document.querySelector('.js-login-submit');

    if (loginBtn) {
        loginBtn.addEventListener('click', async function (e) {
            e.preventDefault(); // ป้องกันหน้าเว็บรีเฟรชตัวเอง

            // URL หลังบ้าน พอร์ต 4004 ตามที่รันเซิร์ฟเวอร์ไว้
            const API_URL = 'http://10.4.53.25:4004/api/login';

            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            // ล็อกค่าไว้สำหรับยิงทดสอบระบบเบื้องต้น
            const testData = {
                username: username,
                password: password
            };

            console.log("กำลังส่งข้อมูลทดสอบไปยัง API...", testData);

            try {
                // ยิงคำขอไปหาเซิร์ฟเวอร์ Express
                const response = await fetch(API_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(testData)
                });

                const result = await response.json();

                // เช็คผลลัพธ์ที่ตอบกลับมา
                if (response.ok) {
                    console.log("✅ เข้าสู่ระบบสำเร็จ!", result);
                    // alert(เข้าสู่ระบบสำเร็จ! \nMessage: ${result.message});

                    // บันทึก JWT Token ลงเครื่องตามข้อกำหนด
                    localStorage.setItem('userToken', result.token);
                    console.log("💾 บันทึก JWT Token ลง LocalStorage เรียบร้อย:", result.token);

                    // ถอดรหัส JWT เพื่อเช็ค role_id สำหรับ redirect
                    const decoded = JSON.parse(atob(result.token.split('.')[1]));
                    console.log("🔍 Decoded token:", decoded);

                    if (decoded.role_id === 2) {
                        window.location.href = 'admin.html';
                    } else {
                        window.location.href = 'home.html';
                    }

                } else {
                    console.error("❌ ล็อกอินไม่สำเร็จ:", result.message);
                    // Bug #17 Fix: แสดง error ให้ user เห็น
                    let errorMsg = document.getElementById('loginError');
                    if (!errorMsg) {
                        errorMsg = document.createElement('div');
                        errorMsg.id = 'loginError';
                        errorMsg.style.cssText = 'color: #dc3545; background: #f8d7da; border: 1px solid #f5c6cb; padding: 10px 15px; border-radius: 6px; margin-bottom: 15px; text-align: center;';
                        const form = document.querySelector('.js-login-form') || document.querySelector('form');
                        if (form) form.insertBefore(errorMsg, form.firstChild);
                    }
                    errorMsg.textContent = result.message || 'เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบชื่อผู้ใช้และรหัสผ่าน';
                    errorMsg.style.display = 'block';
                }

            } catch (error) {
                console.error("💥 เกิดข้อผิดพลาดในการเชื่อมต่อ:", error);
                alert("ไม่สามารถเชื่อมต่อกับ API หลังบ้านได้ กรุณาตรวจสอบการรันเซิร์ฟเวอร์หลังบ้าน");
            }
        });
    }
    // else {
    //     console.error("หาปุ่ม class 'btn-login' ไม่เจอในหน้า HTML");
    // }

});


document.addEventListener("DOMContentLoaded", () => {

    // Bug #18 Fix: ตรวจสอบ auth ก่อนเข้าถึง level.html
    const currentPage = window.location.pathname.split("/").pop();
    if (currentPage === 'level.html') {
        const token = localStorage.getItem('userToken');
        if (!token) {
            window.location.href = 'login.html';
            return;
        }
    }

    // ==========================================================================
    // 2. ระบบหน้า Level: สลับปุ่มความยาก และบันทึกข้อมูลลง Session
    // ==========================================================================
    const levelButtons = document.querySelectorAll(".btn-level");
    let selectedLevel = "easy";

    if (levelButtons.length > 0) {
        levelButtons.forEach(button => {
            button.addEventListener("click", () => {
                levelButtons.forEach(btn => btn.classList.remove("active"));
                button.classList.add("active");
                selectedLevel = button.getAttribute("data-level");
            });
        });
    }

    const levelForm = document.querySelector(".level-form");
    if (levelForm) {
        levelForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const inputSubject = document.querySelector(".input-subject");
            const selectPersonality = document.querySelector(".select-personality");

            const subjectValue = inputSubject ? inputSubject.value : "";
            const personalityValue = selectPersonality ? selectPersonality.value : "";

            // บันทึกลง sessionStorage ก่อน
            sessionStorage.setItem("chosenLevel", selectedLevel);
            sessionStorage.setItem("chosenPersonality", personalityValue);
            sessionStorage.setItem("presentationTitle", subjectValue);


            // เรียก Training API เพื่อสร้าง session
            try {
                const response = await fetch('http://10.4.53.25:4004/api/training/start', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        level: selectedLevel,
                        personality: personalityValue,
                        title: subjectValue,
                        script: '' // script จะถูกเพิ่มในหน้า Present
                    })
                });

                if (!response.ok) {
                    throw new Error('Failed to start training');
                }

                const result = await response.json();
                console.log('Training started:', result);

                // เก็บ session_id ไว้ใช้งาน
                sessionStorage.setItem("trainingSessionId", result.session_id);
                sessionStorage.setItem("firstQuestion", JSON.stringify(result.first_question));

            } catch (error) {
                console.error('Error starting training:', error);
                alert('เกิดข้อผิดพลาดในการเริ่มต้น Training: ' + error.message);
                return;
            }

            window.location.href = "present.html";
        });
    }


    // ==========================================================================
    // 3. ระบบหน้า Present Script
    // ==========================================================================
    const fileInput = document.getElementById("fileInput");
    const fileLabel = document.getElementById("fileLabel");

    if (fileInput && fileLabel) {
        fileInput.addEventListener("change", () => {
            if (fileInput.files.length > 0) {
                fileLabel.innerHTML = `<span style="color: #3b7ddd; font-weight: 700;"><i class="fa-solid fa-file-lines"></i> ${fileInput.files[0].name}</span>`;
            } else {
                fileLabel.innerHTML = '<span class="placeholder-text">Choose your presentation file...</span>';
            }
        });
    }

    const scriptForm = document.querySelector(".script-form");
    if (scriptForm) {
        scriptForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            // Bug #4 Fix: ตรวจสอบ session ก่อน redirect
            const sessionId = sessionStorage.getItem("trainingSessionId");
            if (!sessionId) {
                alert('กรุณาเริ่มต้น Training จากหน้า Level ก่อน');
                window.location.href = "level.html";
                return;
            }

            const textareaScript = document.querySelector(".textarea-script");
            const scriptValue = textareaScript ? textareaScript.value.trim() : "";

            // Bug #9 Fix: ตรวจสอบว่ากรอก script หรือไม่
            if (!scriptValue) {
                alert('กรุณากรอกสคริปต์การนำเสนอ');
                return;
            }

            // บันทึก script ลง sessionStorage เพื่อแสดงในหน้า new-script.html
            sessionStorage.setItem("presentationScript", scriptValue);

            // อัปโหลด PDF ก่อนถ้ามีไฟล์
            let pdf_text = '';
            if (fileInput && fileInput.files.length > 0) {
                try {
                    const formData = new FormData();
                    formData.append('presentation', fileInput.files[0]);
                    const pdfResp = await fetch('http://10.4.53.25:4004/api/upload-presentation', {
                        method: 'POST',
                        body: formData
                    });
                    if (pdfResp.ok) {
                        const pdfResult = await pdfResp.json();
                        pdf_text = pdfResult.pdf_text || '';
                    }
                } catch (pdfErr) {
                    console.log('PDF upload skipped or failed:', pdfErr);
                }
            }

            try {
                const response = await fetch('http://10.4.53.25:4004/api/training/update-script', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        session_id: sessionId,
                        script: scriptValue,
                        pdf_text: pdf_text
                    })
                });

                if (response.ok) {
                    const result = await response.json();
                    // อัพเดท firstQuestion ใหม่ที่ใช้ script ที่ถูกต้อง
                    sessionStorage.setItem("firstQuestion", JSON.stringify(result.first_question));
                    window.location.href = "qa.html";
                } else {
                    // API ล้มเหลว - แจ้ง user แล้วกลับไป level
                    alert('เกิดข้อผิดพลาดในการอัพเดท Script กรุณาลองใหม่อีกครั้ง');
                    window.location.href = "level.html";
                }
            } catch (error) {
                console.error('Error updating script:', error);
                alert('ไม่สามารถเชื่อมต่อกับ Server กรุณาลองใหม่อีกครั้ง');
                window.location.href = "level.html";
            }
        });
    }

    // ==========================================================================
    // 4. Sidebar Toggle (shared across all pages)
    // ==========================================================================
    const scriptText = document.getElementById("scriptText");

    if (scriptText) {
        // ดึงสคริปต์คำพูดที่เคยพิมพ์บันทึกไว้ข้ามมาจากหน้า present.html
        const savedScript = sessionStorage.getItem("presentationScript");

        if (savedScript && savedScript.trim() !== "") {
            scriptText.innerText = savedScript;
        } else {
            // กรณีไม่มีข้อมูลกรอกหรือกดเข้าตรงๆ ให้แสดงข้อความจำลองเริ่มต้น
            scriptText.innerText = "ยินดีต้อนรับสู่ prepact! สคริปต์คำพูดพรีเซนต์งานของคุณจะแสดงผลอยู่ในกล่องข้อความขอบมนขนาดใหญ่นี้ เพื่อช่วยตรวจสอบความถูกต้องและซ้อมนำเสนออย่างมืออาชีพต่อไปครับ";
        }
    }

    // ฟังก์ชันดักจับเมื่อกดปุ่ม Finish! แล้วสั่งให้เด้งข้ามกลับไปหน้า Home หลัก
    const btnFinish = document.getElementById("btnFinish");
    if (btnFinish) {
        btnFinish.addEventListener("click", () => {
            console.log("Session Finished. Navigating back to Home...");

            // ล้างข้อมูลเก่าใน Session ออก (หากต้องการให้ซ้อมรอบใหม่แบบสะอาด)
            // sessionStorage.clear(); 

            window.location.href = "home.html";
        });
    }

    // ฟังก์ชันวิเคราะห์ Script ด้วย AI (ใช้ได้ทั้ง auto และ manual)
    async function analyzeScript() {
        const sessionId = sessionStorage.getItem("trainingSessionId");
        const btnAnalyze = document.getElementById("btnAnalyzeScript");
        const analysisResult = document.getElementById("scriptAnalysisResult");

        if (!sessionId) {
            if (analysisResult) {
                analysisResult.style.display = 'block';
                analysisResult.textContent = '❌ ไม่พบ Session กรุณาเริ่ม Training ใหม่จากหน้า Level';
            }
            return;
        }

        if (btnAnalyze) {
            btnAnalyze.disabled = true;
            btnAnalyze.textContent = 'กำลังวิเคราะห์...';
        }
        if (analysisResult) {
            analysisResult.style.display = 'block';
            analysisResult.textContent = 'กำลังวิเคราะห์สคริปต์ของคุณ กรุณารอสักครู่...';
        }

        try {
            const response = await fetch('http://10.4.53.25:4004/api/training/analyze-script', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_id: sessionId })
            });

            if (response.ok) {
                const result = await response.json();

                if (analysisResult) {
                    let text = '📋 รายงานการวิเคราะห์สคริปต์\n\n';

                    if (result.issues && result.issues.length > 0) {
                        text += '❌ จุดที่ต้องปรับปรุง:\n';
                        result.issues.forEach((issue, i) => {
                            text += (i + 1) + '. [' + issue.category + '] ' + issue.detail + '\n';
                        });
                        text += '\n';
                    }

                    if (result.suggestions && result.suggestions.length > 0) {
                        text += '✅ คำแนะนำ:\n';
                        result.suggestions.forEach((s, i) => {
                            text += (i + 1) + '. [' + s.category + '] ' + s.suggestion + '\n';
                        });
                        text += '\n';
                    }

                    if (result.overall_comment) {
                        text += '💡 สรุป: ' + result.overall_comment;
                    }

                    analysisResult.textContent = text;
                }
            } else {
                const err = await response.json();
                if (analysisResult) {
                    analysisResult.textContent = '❌ เกิดข้อผิดพลาด: ' + (err.message || 'ไม่สามารถวิเคราะห์ได้');
                }
            }
        } catch (error) {
            console.error('Analyze script error:', error);
            if (analysisResult) {
                analysisResult.textContent = '❌ เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง';
            }
        } finally {
            if (btnAnalyze) {
                btnAnalyze.disabled = false;
                btnAnalyze.textContent = '🔍 วิเคราะห์ Script';
            }
        }
    }

    // Auto-run เมื่อเข้าหน้า new-script.html
    const currentPageForAnalyze = window.location.pathname.split("/").pop();
    if (currentPageForAnalyze === 'new-script.html') {
        analyzeScript();
    }

    // ==========================================================================
    // 7. ระบบเปิด-ปิด Pop-up อธิบายเกณฑ์เลเวล (ทำงานเมื่ออยู่หน้า Level)
    // ==========================================================================
    const btnOpenRules = document.getElementById("btnOpenRules");
    const btnCloseRules = document.getElementById("btnCloseRules");
    const rulesModal = document.getElementById("rulesModal");

    if (btnOpenRules && btnCloseRules && rulesModal) {
        // กดปุ่มเครื่องหมายคำถาม -> เปิด Pop-up
        btnOpenRules.addEventListener("click", () => {
            rulesModal.classList.add("open");
        });

        // กดปุ่มกากบาท (X) -> ปิด Pop-up
        btnCloseRules.addEventListener("click", () => {
            rulesModal.classList.remove("open");
        });

        // ฟังก์ชันเสริม: ถ้าผู้ใช้คลิกพื้นที่มืดรอบๆ กล่องการ์ด ให้ปิด Pop-up ด้วย (แบบเดียวกับ Contact Us สากล)
        rulesModal.addEventListener("click", (e) => {
            if (e.target === rulesModal) {
                rulesModal.classList.remove("open");
            }
        });
    }

    // ==========================================================================
    // 8. ระบบเปิด-ปิด แถบประวัติฝั่งซ้าย (Sidebar) สำหรับหน้า Profile
    // ==========================================================================
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");

    if (menuToggle && sidebar && mainWrapper) {
        // กดปุ่มสามขีดเพื่อสลับเปิด-ปิด Sidebar
        menuToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            sidebar.classList.toggle("active");

            if (window.innerWidth > 768) {
                mainWrapper.classList.toggle("shifted");
            }
        });

        // คลิกพื้นที่อื่นด้านนอกเพื่อปิดแถบเมนูอัตโนมัติ
        document.addEventListener("click", (e) => {
            if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove("active");
                mainWrapper.classList.remove("shifted");
            }
        });
    }

    const personalitySelect = document.getElementById('personalitySelect');

    if (personalitySelect) {
        // 🚀 1. ดึงข้อมูลจากหลังบ้านมาสร้าง Option ให้เสร็จก่อน
        fetch('http://10.4.53.25:4004/api/ai_char')
            .then(res => res.json())
            .then(personalitys => {
                console.log(" ข้อมูลสอยมาจากตาราง personality:", personalitys);

                // เคลียร์ค่าเริ่มต้นใน Dropdown เผื่อไว้
                personalitySelect.innerHTML = '<option value="">-- เลือกบทบาทตัวละคร --</option>';

                // วนลูปข้อมูลสร้างแท็ก <option> พร้อมแอบฝังพาธรูปภาพ
                personalitys.forEach(personality => {
                    const option = document.createElement('option');
                    option.value = personality.id;
                    option.textContent = personality.personality;

                    // 🌟 แอบฝังพาธไว้ที่นี่เหมือนเดิม
                    option.dataset.avatar = personality.avatar_path || '';

                    personalitySelect.appendChild(option);
                });

                console.log("✅ วนลูปสร้าง Option และผูก dataset.avatar เสร็จสมบูรณ์แล้ว!");

                // 🌟 2. ย้ายตัวดักจับ 'change' เข้ามาไว้ในนี้!! 
                // เพื่อล็อกสเปกว่า "จะทำงานหลังจากที่ชิ้นงาน <option> ทุกตัวถูกสร้างและฝัง data เรียบร้อยแล้วเท่านั้น"
                personalitySelect.addEventListener('change', function () {
                    const selectedOption = personalitySelect.options[personalitySelect.selectedIndex];

                    if (selectedOption && personalitySelect.value !== "") {
                        // แกะค่าที่ฝังไว้ออกมา คราวนี้ได้ค่ามาแน่นอนร้อยเปอร์เซ็นต์ครับพี่ยอด!
                        const avatarPath = selectedOption.dataset.avatar;

                        console.log(" [ทดสอบสถานะ] คนใช้งานกำลังเลือกบทบาทชื่อ:", selectedOption.textContent);
                        console.log(" [ทดสอบสถานะ] ค่า avatar_path ที่แกะออกมาได้คือ:", avatarPath);

                        // เคลียร์ของเก่า และบันทึกของปัจจุบันลงเครื่องทันที
                        localStorage.removeItem('selected_character_avatar');
                        localStorage.setItem('selected_character_avatar', avatarPath);
                    }
                });

            })
            .catch(err => {
                console.error(" ไม่สามารถดึงข้อมูลบทบาทได้:", err);
            });
    }

    const useradminElement = document.getElementById("displayUsername");

    const token = localStorage.getItem('userToken');

    // หน้าที่ต้องเช็ค auth: present.html, result.html, new-script.html, home.html
    const authRequiredPages = ['present.html', 'result.html', 'new-script.html', 'home.html'];
    const currentPage2 = window.location.pathname.split("/").pop();

    if (authRequiredPages.includes(currentPage2) && !token) {
        alert("กรุณาเข้าสู่ระบบก่อนใช้งาน");
        window.location.href = 'login.html';
        return;
    }
    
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
});