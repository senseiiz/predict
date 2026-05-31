document.addEventListener("DOMContentLoaded", () => {

    // ==========================================================================
    // 1. ระบบควบคุมการเปิด-ปิด แถบเมนูซ้ายมือ (Sidebar) สำหรับหน้า Admin
    // ==========================================================================
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");
    const mainWrapper = document.getElementById("mainWrapper");

    if (menuToggle && sidebar && mainWrapper) {
        menuToggle.addEventListener("click", (e) => {
            e.stopPropagation(); // ป้องกันการกดซ้อนกัน
            sidebar.classList.toggle("active");

            if (window.innerWidth > 768) {
                mainWrapper.classList.toggle("shifted");
            }
        });

        // คลิกพื้นที่อื่นๆ นอกเหนือจากตัวเมนู ให้ทำการหดแถบกลับอัตโนมัติ
        document.addEventListener("click", (e) => {
            if (!sidebar.contains(e.target) && !menuToggle.contains(e.target)) {
                sidebar.classList.remove("active");
                mainWrapper.classList.remove("shifted");
            }
        });
    }

    // ==========================================================================
    // 2. ฟังก์ชันปุ่มเพิ่มข้อมูลไอซีแรคเตอร์ (+ Add) สีเขียว
    // ==========================================================================
    const btnAddNew = document.querySelector(".btn-add-new");
    if (btnAddNew) {
        btnAddNew.addEventListener("click", () => {
            console.log("Admin clicked '+ Add' button.");
            window.location.href = "character.html";
            
        });
    }

    // ==========================================================================
    // 3. ฟังก์ชันกลุ่มปุ่มแก้ไขข้อมูล (Update) สีน้ำเงิน
    // ==========================================================================
    const updateButtons = document.querySelectorAll(".btn-update");
    updateButtons.forEach(button => {
        button.addEventListener("click", (e) => {
            // ดึงข้อมูลจากแถว (Row) ที่แอดมินกดคลิกขึ้นมาดู
            const row = e.target.closest("tr");
            const firstColumnValue = row.cells[0].innerText; // ดึงชื่อหรือ Title ช่องแรก

            console.log("Clicked Update on: " + firstColumnValue);
            alert(`ต้องการแก้ไขข้อมูลของ: "${firstColumnValue}" ใช่หรือไม่? \n(ระบบกำลังนำข้อมูลไปใส่ฟอร์มแก้ไข)`);

            // 💡 ตรงนี้สามารถใช้ fetch() ยิง METHOD: PUT ไปหา Router หลังบ้านเพื่อบันทึกข้อมูลใหม่ได้ครับ
        });
    });

    // ==========================================================================
    // 4. ฟังก์ชันกลุ่มปุ่มลบข้อมูล (Delete) สีแดงแสด
    // ==========================================================================
    const deleteButtons = document.querySelectorAll(".btn-delete");
    deleteButtons.forEach(button => {
        button.addEventListener("click", (e) => {
            const row = e.target.closest("tr");
            const firstColumnValue = row.cells[0].innerText;

            // แสดงหน้าต่างยืนยันการลบ (Confirm Dialog) เพื่อความปลอดภัยป้องกันมือลั่น
            if (confirm(`⚠️ คุณแน่ใจใช่หรือไม่ว่าต้องการลบข้อมูลของ "${firstColumnValue}" ออกจากระบบฐานข้อมูลเด็ดขาด?`)) {
                console.log("Confirmed deletion of: " + firstColumnValue);

                // เอฟเฟกต์ลบแถวออกจากหน้าจอตัวเว็บจำลองทันทีเมื่อกดยืนยัน
                row.style.transition = "opacity 0.3s";
                row.style.opacity = "0";
                setTimeout(() => {
                    row.remove();
                }, 300);

                // 💡 ตรงนี้สามารถเขียนคำสั่ง fetch() ส่ง ID ไปให้ Node.js ด้วย METHOD: DELETE ลบข้อมูลใน MySQL จริงได้เลยครับ
            }
        });
    });

    loadUserDetail();
    loadAICharacters();
    loadStats();

    // ตั้งระบบเช็กการกดปุ่มในตาราง
    setupTableActionListeners();
});

async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        if (!response.ok) throw new Error('Failed to load stats');

        const stats = await response.json();

        // อัปเดตการ์ด Visiter
        const visiteEl = document.querySelector('.stat-card:nth-child(1) .stat-number');
        if (visiteEl) visiteEl.textContent = stats.visitors || 0;

        // อัปเดตการ์ด User
        const userEl = document.querySelector('.stat-card:nth-child(2) .stat-number');
        if (userEl) userEl.textContent = stats.users || 0;

        // อัปเดตการ์ด Project
        const projectEl = document.querySelector('.stat-card:nth-child(3) .stat-number');
        if (projectEl) projectEl.textContent = stats.projects || 0;

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

async function loadAICharacters() {
    try {
        // ดึงข้อมูลจากเส้น API ที่ได้ทำไว้
        const response = await fetch('/api/ai_char');

        if (!response.ok) {
            throw new Error('ไม่สามารถเชื่อมต่อเพื่อดึงข้อมูลจากเซิร์ฟเวอร์ได้');
        }

        const characters = await response.json();
        
        // ส่ง Array ข้อมูลไปวาดลงบนตาราง HTML
        renderTableCharacter(characters);

    } catch (error) {
        console.error("Error loading AI characters:", error);
        alert("เกิดข้อผิดพลาด: ไม่สามารถโหลดข้อมูลตัวละคร AI ได้");
    }
}

async function loadUserDetail() {
    try {
        // ดึงข้อมูลจากเส้น API ที่ได้ทำไว้
        const response = await fetch('/api/user_detail');

        if (!response.ok) {
            throw new Error('ไม่สามารถเชื่อมต่อเพื่อดึงข้อมูลจากเซิร์ฟเวอร์ได้');
        }

        const users = await response.json();
        
        // ส่ง Array ข้อมูลไปวาดลงบนตาราง HTML
        renderTableUser(users);

    } catch (error) {
        console.error("Error loading AI characters:", error);
        alert("เกิดข้อผิดพลาด: ไม่สามารถโหลดข้อมูลตัวละคร AI ได้");
    }
}

// ฟังก์ชันสำหรับวนลูปสร้างแถว (tr) และแทรกลงใน tbody
function renderTableCharacter(data) {
    const tableBody = document.getElementById('character-table-body');
    console.log(data)
    // เคลียร์ค่าแถวตัวอย่างเก่าทิ้งก่อน (ถ้ามี)
    tableBody.innerHTML = '';

    // หากไม่มีข้อมูลในฐานข้อมูลเลย ให้แสดงข้อความแจ้งเตือนกลางตาราง
    // if (data.length === 0) {
    //     tableBody.innerHTML = <tr><td colspan="5" class="text-center val-blue">ไม่พบข้อมูลตัวละคร AI</td></tr>;
    //     return;
    // }

    // วนลูปสร้าง HTML แถวตารางทีละแถว
    data.forEach(char => {
        // จุดนี้ก็ต้องใช้ Backticks ครอบสตริงยาว ๆ เหมือนกันครับ
        const row = `
            <tr>
                <td class="val-blue font-bold">${char.title}</td>
                
                <td class="val-blue font-bold">${char.personality}</td>
                <td class="val-blue font-bold text-center">${char.difficulty_level}</td>
                <td class="actions-cell">
                    <button type="button" class="btn-action btn-delete" data-id="${char.id}">Delete</button>
                </td>
            </tr>`
            ;
        tableBody.insertAdjacentHTML('beforeend', row);
    });
}

function renderTableUser(data) {
    const tableBody = document.getElementById('user-table-body');
    console.log(data)
    // เคลียร์ค่าแถวตัวอย่างเก่าทิ้งก่อน (ถ้ามี)
    tableBody.innerHTML = '';

    // หากไม่มีข้อมูลในฐานข้อมูลเลย ให้แสดงข้อความแจ้งเตือนกลางตาราง
    // if (data.length === 0) {
    //     tableBody.innerHTML = <tr><td colspan="5" class="text-center val-blue">ไม่พบข้อมูลตัวละคร AI</td></tr>;
    //     return;
    // }

    // วนลูปสร้าง HTML แถวตารางทีละแถว
    data.forEach(char => {
        // จุดนี้ก็ต้องใช้ Backticks ครอบสตริงยาว ๆ เหมือนกันครับ
        const row = `
            <tr>
                <td class="val-blue font-bold">${char.username}</td>
                <td class="val-blue font-bold">${char.role_name}</td>
                <td class="val-blue font-bold text-center">${char.email}</td>
                <td class="val-blue font-bold text-center">${formatThaiDate(char.created_at)}</td>
                <td class="actions-cell">
                    <button type="button" class="btn-action btn-delete" data-id="${char.id}">Delete</button>
                </td>
            </tr>`
            ;
        tableBody.insertAdjacentHTML('beforeend', row);
    });
}

// ==========================================
// 2. ส่วนดักจับเหตุการณ์การกดปุ่ม (Event Handling)
// ==========================================

// ฟังก์ชันตั้งค่า Event ให้ปุ่มในตาราง (ใช้หลักการ Event Delegation เพื่อรองรับ Element ที่เพิ่มมาทีหลัง)
function setupTableActionListeners() {
    const tableCharBody = document.getElementById('character-table-body');

    tableCharBody.addEventListener('click', function (event) {
        // ตรวจสอบว่าคลิกโดนปุ่ม Update หรือไม่
        if (event.target.classList.contains('btn-update')) {
            const characterId = event.target.getAttribute('data-id');
            handleUpdateAction(characterId);
        }

        // ตรวจสอบว่าคลิกโดนปุ่ม Delete หรือไม่
        if (event.target.classList.contains('btn-delete')) {
            const characterId = event.target.getAttribute('data-id');
            handleDeleteCharacterAction(characterId);
        }
    });
    const tableUserBody = document.getElementById('user-table-body');

    tableUserBody.addEventListener('click', function (event) {
        // ตรวจสอบว่าคลิกโดนปุ่ม Update หรือไม่
        if (event.target.classList.contains('btn-update')) {
            const characterId = event.target.getAttribute('data-id');
            handleUpdateAction(characterId);
        }

        // ตรวจสอบว่าคลิกโดนปุ่ม Delete หรือไม่
        if (event.target.classList.contains('btn-delete')) {
            const userId = event.target.getAttribute('data-id');
            handleDeleteUserAction(userId);
        }
    });
}

// ฟังก์ชันจัดการเมื่อกดปุ่ม Update
function handleUpdateUserAction(id) {
    console.log("ต้องการแก้ไข Character ID:", id);
    // TODO: นำ ID นี้ไปเปิดหน้าต่าง Modal ดึงข้อมูลเก่ามาแสดง เพื่อเตรียมส่งคำสั่ง PUT/PATCH ไปบันทึกต่อไป
}

function handleUpdateCharacterAction(id) {
    console.log("ต้องการแก้ไข Character ID:", id);
    // TODO: นำ ID นี้ไปเปิดหน้าต่าง Modal ดึงข้อมูลเก่ามาแสดง เพื่อเตรียมส่งคำสั่ง PUT/PATCH ไปบันทึกต่อไป
}

// ฟังก์ชันจัดการเมื่อกดปุ่ม Delete
async function handleDeleteUserAction(id) {
    if (confirm(`คุณมั่นใจใช่ไหมว่าจะลบผู้ใช้ ID ที่ ${id} นี้ออกจากระบบ?`)) {
        console.log("ส่งคำสั่งลบเพื่อลบ ID:", id);
        try {
        const token = localStorage.getItem('userToken');
        console.log(token)
        const response = await fetch('/api/user_delete', {
            method: 'DELETE', // 1. ต้องเปลี่ยนเป็น DELETE Method ให้ตรงกับหลังบ้าน
            headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('userToken')}`
        },
            body: JSON.stringify({ 
                username: id // 3. แปะชื่อผู้ใช้ที่ต้องการลบใส่ใน Body
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'เกิดข้อผิดพลาดในการลบข้อมูล');
        }

        alert(result.message); // แสดงข้อความลบสำเร็จ
        // TODO: สั่งสั่งรีเฟรชตารางผู้ใช้ตรงนี้เพื่อให้ข้อมูลอัปเดตล่าสุด

    } catch (error) {
        console.error("Error deleting user:", error);
        alert(error.message);
    }
        // TODO: ยิง fetch API แบบ DELETE ไปยังหลังบ้านของคุณ เช่น /api/ai_char/${id}
    }
}

async function handleDeleteCharacterAction(id) {
    if (confirm(`คุณมั่นใจใช่ไหมว่าจะลบตัวละคร ID ที่ ${id} นี้ออกจากระบบ?`)) {
        console.log("ส่งคำสั่งลบเพื่อลบ ID:", id);
        try {
        const token = localStorage.getItem('userToken');
        console.log(token)
        const response = await fetch('/api/character_delete', {
            method: 'DELETE', // 1. ต้องเปลี่ยนเป็น DELETE Method ให้ตรงกับหลังบ้าน
            headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('userToken')}`
        },
            body: JSON.stringify({ 
                character_id:  id
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'เกิดข้อผิดพลาดในการลบข้อมูล');
        }

        alert(result.message); // แสดงข้อความลบสำเร็จ
        // TODO: สั่งสั่งรีเฟรชตารางผู้ใช้ตรงนี้เพื่อให้ข้อมูลอัปเดตล่าสุด

    } catch (error) {
        console.error("Error deleting user:", error);
        alert(error.message);
    }
        // TODO: ยิง fetch API แบบ DELETE ไปยังหลังบ้านของคุณ เช่น /api/ai_char/${id}
    }
}

function formatThaiDate(isoString) {
    if (!isoString) return "-";

    const date = new Date(isoString);

    // ตรวจสอบว่าแปลงค่าวันที่สำเร็จหรือไม่
    if (isNaN(date.getTime())) return "-";

    // จัดฟอร์แมตให้แสดงผลเฉพาะ วัน เดือน(ชื่อเต็ม) ปีพ.ศ.
    return date.toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'long',  // 'long' = มกราคม, 'short' = ม.ค.
        year: 'numeric' // แสดงเป็น ปี พ.ศ. โดยอัตโนมัติ
    });
}
