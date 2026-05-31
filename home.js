document.addEventListener("DOMContentLoaded", () => {
    
    // ==========================================================================
    // 1. ระบบส่วนกลาง: ควบคุมการเปิด-ปิด แถบประวัติฝั่งซ้าย (ใช้ร่วมกันทุกหน้า)
    // ==========================================================================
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

    const token = localStorage.getItem('userToken');
    const usernameElement = document.getElementById('displayUsername');
    console.log(token)
    // 2. เช็คว่ามี Token ไหม ถ้าไม่มีให้เตะกลับไปหน้าล็อกอิน (ระบบป้องกันความปลอดภัย)
    // if (!token) {
    //     alert("กรุณาเข้าสู่ระบบก่อนใช้งาน");
    //     window.location.href = 'login.html'; // หรือหน้าหลักของคุณ
    //     return;
    // }

    try {
        // 3. ฟังก์ชันแกะข้อมูล (Payload) ออกมาจากก้อน JWT Token
        const base64Url = token.split('.')[1]; // ตัดเอาเฉพาะส่วนข้อมูลกลาง
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');

        // ถอดรหัสออกมาเป็น Object JSON
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        console.log(jsonPayload)
        const userData = JSON.parse(jsonPayload);
        console.log(userData)
        // 4. นำ Username จริงที่ได้จาก Token ไปแสดงผลแทนที่ค่าเดิม
        if (userData && userData.username) {
        console.log(userData.username)
            usernameElement.textContent = userData.username.toUpperCase(); 
        }

    } catch (error) {
        console.error("เกิดข้อผิดพลาดในการอ่านข้อมูล Token:", error);
        // ถ้า Token พังหรือหมดอายุ ให้ล้างค่าแล้วส่งกลับไปล็อกอินใหม่
        localStorage.removeItem('userToken');
        // window.location.href = 'login.html';
    }

    // ==========================================================================
    // 5. โหลดประวัติการซ้อมจาก API และแสดงใน Sidebar
    // ==========================================================================
    function loadHistory() {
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

    // เรียกใช้ฟังก์ชันโหลดประวัติเมื่อหน้าโหลดเสร็จ
    loadHistory();
});