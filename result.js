// 1. ประกาศฟังก์ชันสำหรับอัปเดตกราฟวงกลมไว้ด้านบนสุด (คลีนและเรียกใช้ง่าย)
function updateCircularProgress(scoreValue, maxScore = 10) {
    const circle = document.getElementById('scoreProgress');
    const displayScore = document.getElementById('displayScore');

    // คำนวณเส้นรอบวงกราฟ
    if (circle && !isNaN(scoreValue)) {
        const circumference = 565.5; // 2 * PI * 90
        const percent = Math.max(0, Math.min(scoreValue, maxScore)) / maxScore;
        const offset = circumference * (1 - percent);

        console.log('Score:', scoreValue, 'Percent:', percent, 'Offset:', offset);
        circle.style.strokeDashoffset = offset;
    }

    // อัปเดตตัวเลขคะแนนตรงกลาง
    if (displayScore && !isNaN(scoreValue)) {
        displayScore.textContent = `${scoreValue}/${maxScore}`;
    }
}

// 2. ฟังก์ชันโหลดประวัติใน Sidebar
function loadHistorySidebar() {
    const token = localStorage.getItem('userToken');
    if (!token) return;

    fetch('http://10.4.53.25:4004/api/history', {
        method: 'GET',
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(res => res.json())
    .then(data => {
        const historyList = document.getElementById('historyList');
        if (!historyList) return;

        if (!Array.isArray(data) || data.length === 0) {
            historyList.innerHTML = '<div style="padding: 15px; color: #888; font-size: 14px;">ยังไม่มีประวัติการซ้อม</div>';
            return;
        }

        historyList.innerHTML = data.map(item => {
            const date = new Date(item.created_at);
            const dateStr = date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
            const levelNames = { easy: 'ง่าย', medium: 'กลาง', hard: 'ยาก' };
            const levelLabel = levelNames[item.level] || item.level || '';
            const title = item.title || 'ไม่ระบุหัวข้อ';

            return `
                <a href="result.html?history_id=${item.id}" class="history-item" data-history-id="${item.id}">
                    <i class="fa-regular fa-comment"></i>
                    <div class="history-info">
                        <span class="history-title-text">${title}</span>
                        <span class="history-meta">${levelLabel} | ${dateStr}</span>
                    </div>
                </a>
            `;
        }).join('');
    })
    .catch(err => {
        console.error("Error loading history:", err);
    });
}

// 3. ฟังก์ชันแสดงผล result จากข้อมูลที่กำหนด
function displayResult(score, accuracy, fluency, timeScore, level, personality, title) {
    const feedbackText = document.getElementById('feedbackText');
    const levelDisplay = document.getElementById('levelDisplay');
    const personalityDisplay = document.getElementById('personalityDisplay');
    const titleDisplay = document.getElementById('titleDisplay');
    const displayScore = document.getElementById('displayScore');

    const scoreValue = parseInt(score);
    const validScore = (!isNaN(scoreValue) && scoreValue >= 0 && scoreValue <= 10);

    if (validScore) {
        updateCircularProgress(scoreValue, 10);

        const levelNames = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
        if (levelDisplay) levelDisplay.textContent = 'ระดับ: ' + (levelNames[level] || level || '-');

        const personalityNames = {
            kind: 'ใจดี',
            strict: 'เจ้าระเบียบ',
            academic: 'วิชาการ',
            unpredictable: 'เดาใจยาก'
        };
        if (personalityDisplay) personalityDisplay.textContent = 'บุคลิก: ' + (personalityNames[personality] || personality || '-');
        if (titleDisplay) titleDisplay.textContent = 'หัวข้อ: ' + (title || '-');

        if (feedbackText) {
            const acc = parseInt(accuracy) || 0;
            const flu = parseInt(fluency) || 0;
            const tim = parseInt(timeScore) || 0;

            let accLabel = '';
            let accDetail = '';
            if (acc >= 8) {
                accLabel = 'ดีมาก';
                accDetail = 'เนื้อหาตรงประเด็น ข้อมูลถูกต้องครบถ้วน มีตัวอย่างและเหตุผลประกอบชัดเจน สมบูรณ์แบบ';
            } else if (acc >= 6) {
                accLabel = 'ดี';
                accDetail = 'เนื้อหาครอบคลุมพอสมควร ตอบตรงประเด็นหลักได้ แต่ควรเพิ่มตัวอย่างประกอบและรายละเอียดให้ครบถ้วนขึ้น';
            } else if (acc >= 4) {
                accLabel = 'พอใช้';
                accDetail = 'เนื้อหาขาดหายบางส่วน ตอบได้เพียงครึ่งเดียว หรือยังไม่ครอบคลุมทุกประเด็น ควรศึกษาเนื้อหาให้ลึกซึ้งขึ้นและเพิ่มข้อมูลอ้างอิง';
            } else {
                accLabel = 'ต้องปรับปรุง';
                accDetail = 'เนื้อหาไม่ตรงประเด็น ข้อมูลผิดพลาดหรือขาดหายมาก ควรทำความเข้าใจเนื้อหาอย่างละเอียดก่อนแล้วซ้อมอีกครั้ง';
            }

            let fluLabel = '';
            let fluDetail = '';
            if (flu >= 8) {
                fluLabel = 'ดีมาก';
                fluDetail = 'พูดลื่นไหล ไม่มีคำฟุ่มเฟือย(เอ่อ/อ่า) ประโยคสมบูรณ์ อ่านแล้วเข้าใจได้ทันที';
            } else if (flu >= 6) {
                fluLabel = 'ดี';
                fluDetail = 'พูดได้ดี มีจังหวะหยุดคิดบ้างเล็กน้อย แต่ภาพรวมยังสื่อสารได้เข้าใจ ควรซ้อมพูดให้ต่อเนื่องมากขึ้น';
            } else if (flu >= 4) {
                fluLabel = 'พอใช้';
                fluDetail = 'มีคำฟุ่มเฟือย(เอ่อ/อ่า)พอสมควร จังหวะหยุดคิดบ่อย ประโยคขาดๆหายๆบ้าง แต่ยังพอสื่อสารได้ ควรซ้อมพูดหน้ากระจกเน้นความต่อเนื่อง';
            } else {
                fluLabel = 'ต้องปรับปรุง';
                fluDetail = 'ประโยคขาดหายชัดเจน ใช้คำฟุ่มเฟือยมาก โครงสร้างไม่ต่อเนื่อง ต้องซ้อมพูดจากสคริปต์จนจำได้ขึ้นใจก่อนพูดจริง';
            }

            let timeLabel = '';
            let timeDetail = '';
            if (tim >= 8) {
                timeLabel = 'ดีมาก';
                timeDetail = 'ส่งคำตอบทันภายในเวลาที่กำหนด ไม่มีปัญหาเรื่องเวลา';
            } else if (tim >= 6) {
                timeLabel = 'ดี';
                timeDetail = 'ส่งคำตอบทันเวลา แต่รู้สึกเร่งรีบบ้าง ควรฝึกจับเวลาจริงและเก็บคำตอบให้กระชับขึ้น';
            } else if (tim >= 4) {
                timeLabel = 'พอใช้';
                timeDetail = 'ส่งคำตอบทันแต่แทบหมดเวลา รีบพูดจนจบทำให้ขาดความลื่นไหล ควรซ้อมจับเวลาและเก็บเนื้อหาให้กระชับ';
            } else {
                timeLabel = 'ต้องปรับปรุง';
                timeDetail = 'ไม่ทันเวลาหรือใช้เวลาเกินกำหนดมาก ควรซ้อมจับเวลาจริงและเรียบเรียงคำตอบให้กระชับ';
            }

            const avgScore = Math.round((acc + flu + tim) / 3);
            let summary = '';
            if (avgScore >= 8) {
                summary = 'ผลงานโดยรวมยอดเยี่ยม! รักษามาตรฐานนี้ไว้ได้เลย และนำไปประยุกต์ใช้ในการพรีเซนต์จริงได้เลยครับ';
            } else if (avgScore >= 6) {
                summary = 'ผลงานโดยรวมทำได้ดี แต่ควรเน้นปรับปรุงเรื่อง ' +
                    (acc <= flu && acc <= tim ? 'ความถูกต้องของเนื้อหา' : flu <= acc && flu <= tim ? 'ความลื่นไหลในการพูด' : 'การจัดการเวลา') +
                    ' เพื่อให้สมบูรณ์ยิ่งขึ้นครับ';
            } else if (avgScore >= 4) {
                summary = 'ควรกลับไปซ้อมอีกครั้ง เน้นฝึกทั้งเนื้อหา การพูด และการจับเวลา อย่าท้อใจนะครับ สู้ๆ ครับ!';
            } else {
                summary = 'ยังต้องปรับปรุงหลายจุด อย่าท้อ ค่อยๆ ซ้อมไปทีละจุด เริ่มจากเนื้อหาให้เข้าใจก่อนแล้วค่อยซ้อมพูดครับ';
            }

            feedbackText.innerHTML =
                '📋 รายงานผลการประเมินของคุณ\n\n' +
                '🎯 ความถูกต้องของเนื้อหา: ' + acc + '/10 (' + accLabel + ')\n   ' + accDetail + '\n\n' +
                '🎤 ความลื่นไหลในการพูด: ' + flu + '/10 (' + fluLabel + ')\n   ' + fluDetail + '\n\n' +
                '⏱️ การจัดการเวลา: ' + tim + '/10 (' + timeLabel + ')\n   ' + timeDetail + '\n\n' +
                '💡 คำแนะนำ: ' + summary;
        }
    } else {
        if (displayScore) displayScore.textContent = '?/10';
        const circle = document.getElementById('scoreProgress');
        if (circle) circle.style.strokeDashoffset = 565.5;

        if (feedbackText) feedbackText.textContent = 'ไม่พบข้อมูลการซ้อม กรุณาเริ่มต้น Training ใหม่จากหน้า Level';
    }
}

// 4. ทำงานเมื่อ DOM โหลดเสร็จเรียบร้อย
document.addEventListener('DOMContentLoaded', function () {
    const token = localStorage.getItem('userToken');
    const displayUsername = document.getElementById('displayUsername');
    if (token && displayUsername) {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(atob(base64).split('').map(function (c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            const userData = JSON.parse(jsonPayload);
            if (userData.username) {
                displayUsername.textContent = userData.username.toUpperCase();
            }
        } catch (e) {
            console.error('Token decode error:', e);
        }
    }

    // โหลดประวัติใน sidebar
    loadHistorySidebar();

    // ตรวจสอบว่ามี history_id ใน URL หรือไม่ (สำหรับดูประวัติ)
    const urlParams = new URLSearchParams(window.location.search);
    const historyId = urlParams.get('history_id');

    if (historyId) {
        fetch('http://10.4.53.25:4004/api/history/' + historyId, {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        })
        .then(res => res.json())
        .then(data => {
            if (data && data.id) {
                displayResult(
                    data.score,
                    data.accuracy,
                    data.fluency,
                    data.time_score,
                    data.level,
                    data.personality,
                    data.title
                );
            }
        })
        .catch(err => {
            console.error("Error loading history:", err);
        });
    } else {
        const finalScore = sessionStorage.getItem("userFinalScore");
        const scoreAccuracy = sessionStorage.getItem("scoreAccuracy");
        const scoreFluency = sessionStorage.getItem("scoreFluency");
        const scoreTime = sessionStorage.getItem("scoreTime");
        const chosenLevel = sessionStorage.getItem("chosenLevel");
        const chosenPersonality = sessionStorage.getItem("chosenPersonality");
        const presentationTitle = sessionStorage.getItem("presentationTitle");

        displayResult(
            finalScore,
            scoreAccuracy,
            scoreFluency,
            scoreTime,
            chosenLevel,
            chosenPersonality,
            presentationTitle
        );
    }

    const btnSavePdf = document.getElementById('btnSavePdf');
    const btnNewScript = document.getElementById('btnNewScript');

    if (btnSavePdf) {
        btnSavePdf.addEventListener('click', function () {
            window.print();
        });
    }

    if (btnNewScript) {
        btnNewScript.addEventListener('click', function () {
            window.location.href = 'new-script.html';
        });
    }

    // Sidebar toggle
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");

    if (menuToggle && sidebar && mainWrapper) {
        menuToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            sidebar.classList.toggle("active");
            if (window.innerWidth > 768) {
                mainWrapper.classList.toggle("shifted");
            }
        });

        document.addEventListener("click", (e) => {
            if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove("active");
                mainWrapper.classList.remove("shifted");
            }
        });
    }
});