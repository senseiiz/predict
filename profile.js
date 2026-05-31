
document.addEventListener("DOMContentLoaded", () => {

    // ==========================================================================
    // 1. ระบบเปิด-ปิด แถบประวัติฝั่งซ้าย (Sidebar) สำหรับหน้า Profile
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

    // ==========================================================================
    // 2. โหลดข้อมูลผู้ใช้จาก API /api/profile
    // ==========================================================================
    const token = localStorage.getItem('userToken');

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    fetch('http://10.4.53.25:4004/api/profile', {
        method: 'GET',
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(res => {
        if (!res.ok) throw new Error('Unauthorized');
        return res.json();
    })
    .then(user => {
        const titleEl = document.getElementById('profileUsernameTitle');
        const usernameEl = document.getElementById('fieldUsername');
        const roleEl = document.getElementById('fieldRole');
        const birthdateEl = document.getElementById('fieldBirthdate');
        const emailEl = document.getElementById('fieldEmail');

        if (titleEl && user.username) titleEl.textContent = user.username.toUpperCase();
        if (usernameEl && user.username) usernameEl.textContent = user.username;
        if (roleEl && user.role_name) roleEl.textContent = user.role_name;
        if (birthdateEl && user.birthday) {
            const date = new Date(user.birthday);
            birthdateEl.textContent = date.toLocaleDateString('th-TH', { day: '2-digit', month: 'long', year: 'numeric' });
        }
        if (emailEl && user.email) emailEl.textContent = user.email;
    })
    .catch(err => {
        console.error('โหลดข้อมูลโปรไฟล์ไม่สำเร็จ:', err);
        localStorage.removeItem('userToken');
        window.location.href = 'login.html';
    });

    // ==========================================================================
    // 3. ระบบดักจับการกดปุ่ม Logout ออกจากระบบ
    // ==========================================================================
    const rowLogout = document.getElementById("rowLogout");

    if (rowLogout) {
        rowLogout.addEventListener("click", () => {
            if (confirm("คุณต้องการออกจากระบบใช่หรือไม่?")) {
                sessionStorage.clear();
                localStorage.removeItem('userToken');
                window.location.href = "login.html";
            }
        });
    }

    // ==========================================================================
    // 4. ระบบเปลี่ยนรหัสผ่าน (Change Password)
    // ==========================================================================
    const rowChangePassword = document.getElementById("rowChangePassword");

    if (rowChangePassword) {
        rowChangePassword.addEventListener("click", (e) => {
            e.preventDefault();

            // สร้าง modal สำหรับเปลี่ยนรหัสผ่าน
            const modalHtml = `
                <div id="changePasswordModal" style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:1000;">
                    <div style="background:white;padding:30px;border-radius:12px;width:400px;max-width:90%;">
                        <h3 style="margin-bottom:20px;font-size:20px;">เปลี่ยนรหัสผ่าน</h3>
                        <div style="margin-bottom:15px;">
                            <label style="display:block;margin-bottom:5px;font-size:14px;">รหัสผ่านปัจจุบัน</label>
                            <input type="password" id="currentPassword" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;box-sizing:border-box;">
                        </div>
                        <div style="margin-bottom:15px;">
                            <label style="display:block;margin-bottom:5px;font-size:14px;">รหัสผ่านใหม่</label>
                            <input type="password" id="newPassword" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;box-sizing:border-box;">
                        </div>
                        <div style="margin-bottom:20px;">
                            <label style="display:block;margin-bottom:5px;font-size:14px;">ยืนยันรหัสผ่านใหม่</label>
                            <input type="password" id="confirmNewPassword" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;box-sizing:border-box;">
                        </div>
                        <div id="changePasswordError" style="color:#dc3545;margin-bottom:10px;display:none;font-size:14px;"></div>
                        <div style="display:flex;gap:10px;justify-content:flex-end;">
                            <button id="btnCancelChangePassword" style="padding:10px 20px;border:none;background:#e0e0e0;border-radius:6px;cursor:pointer;">ยกเลิก</button>
                            <button id="btnConfirmChangePassword" style="padding:10px 20px;border:none;background:#5692e8;color:white;border-radius:6px;cursor:pointer;">ยืนยัน</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.insertAdjacentHTML('beforeend', modalHtml);

            const modal = document.getElementById('changePasswordModal');
            const btnCancel = document.getElementById('btnCancelChangePassword');
            const btnConfirm = document.getElementById('btnConfirmChangePassword');
            const errorDiv = document.getElementById('changePasswordError');

            btnCancel.addEventListener('click', () => {
                modal.remove();
            });

            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.remove();
                }
            });

            btnConfirm.addEventListener('click', async () => {
                const currentPwd = document.getElementById('currentPassword').value;
                const newPwd = document.getElementById('newPassword').value;
                const confirmPwd = document.getElementById('confirmNewPassword').value;

                errorDiv.style.display = 'none';

                if (!currentPwd || !newPwd || !confirmPwd) {
                    errorDiv.textContent = 'กรุณากรอกข้อมูลให้ครบ';
                    errorDiv.style.display = 'block';
                    return;
                }

                if (newPwd !== confirmPwd) {
                    errorDiv.textContent = 'รหัสผ่านใหม่ไม่ตรงกัน';
                    errorDiv.style.display = 'block';
                    return;
                }

                if (newPwd.length < 6) {
                    errorDiv.textContent = 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร';
                    errorDiv.style.display = 'block';
                    return;
                }

                try {
                    const token = localStorage.getItem('userToken');
                    const response = await fetch('http://10.4.53.25:4004/api/change-password', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': 'Bearer ' + token
                        },
                        body: JSON.stringify({
                            currentPassword: currentPwd,
                            newPassword: newPwd
                        })
                    });

                    const result = await response.json();

                    if (response.ok) {
                        alert('เปลี่ยนรหัสผ่านสำเร็จแล้ว!');
                        modal.remove();
                    } else {
                        errorDiv.textContent = result.message || 'เกิดข้อผิดพลาด';
                        errorDiv.style.display = 'block';
                    }
                } catch (err) {
                    errorDiv.textContent = 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์';
                    errorDiv.style.display = 'block';
                }
            });
        });
    }
});