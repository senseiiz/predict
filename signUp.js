document.addEventListener("DOMContentLoaded", () => {
    const passwordInput = document.getElementById("password");
    const togglePassword = document.getElementById("togglePassword");
    const roleSelect = document.getElementById('roleSelect');

    if (roleSelect) {
        // กรอก role_id = 1 (Student) อัตโนมัติ ไม่ต้องให้ user เลือก
        roleSelect.style.display = 'none';

        const defaultOption = document.createElement('option');
        defaultOption.value = 1;
        defaultOption.textContent = 'Student';
        defaultOption.selected = true;
        roleSelect.appendChild(defaultOption);
    }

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

    const toggleConfirmPassword = document.getElementById("toggleConfirmPassword");
    const confirmPasswordInput = document.getElementById("confirmPassword");
    if (toggleConfirmPassword && confirmPasswordInput) {
        toggleConfirmPassword.addEventListener("click", () => {
            const isPassword = confirmPasswordInput.getAttribute("type") === "password";
            if (isPassword) {
                confirmPasswordInput.setAttribute("type", "text");
                toggleConfirmPassword.classList.remove("fa-eye-slash");
                toggleConfirmPassword.classList.add("fa-eye");
            } else {
                confirmPasswordInput.setAttribute("type", "password");
                toggleConfirmPassword.classList.remove("fa-eye");
                toggleConfirmPassword.classList.add("fa-eye-slash");
            }
        });
    }

    const signUpBtn = document.querySelector('.btn-signup-submit');

    if (signUpBtn) {
        signUpBtn.addEventListener('click', async function (e) {
            e.preventDefault(); // ป้องกันหน้าเว็บรีเฟรชตัวเอง

            // URL หลังบ้าน พอร์ต 4004 ตามที่รันเซิร์ฟเวอร์ไว้
            const API_URL = 'http://10.4.53.25:4004/api/register';

            const username = document.getElementById('username').value;
            const email = document.getElementById('email').value;
            const birthDate = document.getElementById('birthDate').value;
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const roleId = document.getElementById('roleSelect').value || 1;
            console.log(roleId)
            // ล็อกค่าไว้สำหรับยิงทดสอบระบบเบื้องต้น
            const testData = {
                username: username,
                email: email,
                birthDate: birthDate,
                password: password,
                role_id: parseInt(roleId)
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
                    console.log("✅ ลงทะเบียนสำเร็จ!", result);
                    // alert(เข้าสู่ระบบสำเร็จ! \nMessage: ${result.message});

                    // บันทึก JWT Token ลงเครื่องตามข้อกำหนด
                    localStorage.setItem('userToken', result.token);
                    console.log("💾 บันทึก JWT Token ลง LocalStorage เรียบร้อย:", result.token);

                    // เช็ค role_id จาก response สำหรับ redirect
                    const decoded = JSON.parse(atob(result.token.split('.')[1]));
                    if (decoded.role_id === 2) {
                        window.location.href = 'admin.html';
                    } else {
                        window.location.href = 'home.html';
                    }
                } else {
                    console.error("❌ ลงทะเบียนไม่สำเร็จ:", result.message);
                    // alert(ล็อกอินไม่สำเร็จ: ${result.message});
                }

            } catch (error) {
                console.error("💥 เกิดข้อผิดพลาดในการเชื่อมต่อ:", error);
                alert("ไม่สามารถเชื่อมต่อกับ API หลังบ้านได้ กรุณาตรวจสอบการรันเซิร์ฟเวอร์หลังบ้าน");
            }
        });
    }

});