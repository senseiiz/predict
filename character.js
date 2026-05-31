let uploadedAvatarPath = null;
document.addEventListener("DOMContentLoaded", () => {

    const imageUpload = document.getElementById('imageUpload');
    const uploadLabel = document.getElementById('uploadLabel');
    const uploadText = document.querySelector('.upload-box-text');

    // 🌟 ดักเก็บไอดีแท็ก <img> ที่ใช้โชว์รูปไว้ตรงนี้ เพื่อป้องกัน ReferenceError หลุดเข้า catch
    const lecturerAvatar = document.getElementById('lecturerAvatar');

    if (imageUpload) {
        // ดักจับเมื่อผู้ใช้เลือกไฟล์ภาพเสร็จแล้ว
        imageUpload.addEventListener('change', async function () {

            // 🎯 เปลี่ยนมาใช้ชื่อตัวแปรโดยตรงแทนคำว่า this เพื่อความชัวร์และตัดปัญหาเรื่องบริบทเพี้ยน
            const file = imageUpload.files[0];

            if (!file) {
                console.log("❌ ไม่พบไฟล์รูปภาพ หรือผู้ใช้ยกเลิก");
                return;
            }

            // เช็กประเภทไฟล์เบื้องต้น (ดักจับเฉพาะ gif, png, jpg, jpeg)
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
            if (!allowedTypes.includes(file.type)) {
                alert('⚠️ รองรับเฉพาะไฟล์รูปภาพ .jpg, .jpeg, .png และ .gif เท่านั้น');
                imageUpload.value = ''; // 🎯 ระบุชื่ออิลิเมนต์ตรงๆ ปลอดภัยกว่าใช้คำว่า this.value ครับ
                return;
            }

            // แพ็กไฟล์ใส่กล่อง FormData เพื่อเตรียมส่งข้ามไปหลังบ้าน
            const formData = new FormData();
            formData.append('avatar', file); // ตั้งชื่อคีย์ว่า 'avatar' (ตรงกับหลังบ้าน)

            if (uploadText) uploadText.innerText = '⏳ กำลังอัปโหลดรูปภาพ...';
            console.log("🟢 ระบบพร้อมยิงรูปภาพดิบไปที่โฟลเดอร์หลังบ้าน...");

            try {
                // ยิง API ส่งไฟล์รูปภาพไปยัง Server หลังบ้าน (ตัวรับรูปอย่างเดียว)
                const response = await fetch('/api/upload-avatar', {
                    method: 'POST',
                    headers: {
                        // 🌟 บรรทัดเด็ดปลดล็อกบั๊กนี้: ดึงเอาบัตรผ่าน Token แนบใส่กระเป๋าเสื้อไปให้หลังบ้านตรวจด้วยครับ
                        // หมายเหตุ: เช็คชื่อคีย์ใน localStorage.getItem('...') ให้ตรงกับระบบล็อกอินเดิมของพี่ยอดนะครับ (เช่น token หรือ adminToken)
                        'Authorization': 'Bearer ' + localStorage.getItem('token')

                        // ❌ ย้ำอีกครั้ง: ห้ามใส่ 'Content-Type': 'multipart/form-data' ตรงนี้เด็ดขาดนะครับ ปล่อยว่างไว้เลย
                    },
                    body: formData // ส่งก้อนข้อมูลรูปภาพดิบไป
                });

                const result = await response.json();

                if (response.ok) {
                    // 🎯 ความสำเร็จ: เอาพาธจริงที่หลังบ้านคายออกมา ไปเก็บไว้ในตัวแปรส่วนกลาง
                    uploadedAvatarPath = result.filePath;
                    console.log("🎯 รูปเซฟลงโฟลเดอร์สำเร็จ พาธคือ:", uploadedAvatarPath);

                    if (uploadText) uploadText.innerText = '✅ อัปโหลดรูปภาพสำเร็จ!';

                    // เปลี่ยนรูปภาพตัวอย่างบนหน้าจอทันทีเพื่อให้ผู้ใช้เห็นพรีวิว
                    if (lecturerAvatar) {
                        lecturerAvatar.src = uploadedAvatarPath + '?t=' + Date.now();
                    } else {
                        console.warn("⚠️ เตือน: ไม่พบแท็กอิลิเมนต์ id='lecturerAvatar' บนหน้า HTML");
                    }
                } else {
                    alert('⚠️ อัปโหลดรูปภาพไม่สำเร็จ: ' + (result.message || 'เกิดข้อผิดพลาด'));
                    if (uploadText) uploadText.innerText = 'Click to upload image';
                }
            } catch (error) {
                console.error('💥 ระบบหลุดเข้าบล็อก Catch จังหวะยิง Fetch:', error);
                alert('⚠️ ไม่สามารถติดต่อเซิร์ฟเวอร์ระบบหลังบ้านได้');
                if (uploadText) uploadText.innerText = 'Click to upload image';
            }
        });
    }

    // ==========================================================================
    // 1. ระบบควบคุมการเปิด-ปิด แถบเมนูข้างจอ (Sidebar)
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

    // ==========================================================================
    // 2. ระบบพรีวิวรูปภาพตัวละคร (Image Real-time Preview) ในกล่องเส้นประสีฟ้า
    // ==========================================================================

    // ฟังก์ชันเสริมช่วยให้แอดมินกดคลิกที่ภาพเพื่ออัปโหลดใหม่ซ้ำได้ง่ายๆ 
    function rebindImageClick() {
        const newPreview = document.getElementById("currentPreview");
        if (newPreview) {
            newPreview.addEventListener("click", () => {
                document.getElementById("imageUpload").click();
            });
        }
    }
    const saveCharBtn = document.querySelector('.btn-character-submit');

    if (saveCharBtn) {
        saveCharBtn.addEventListener('click', async function (e) {
            e.preventDefault(); // ป้องกันอาการเอ๋อของหน้าเว็บไว้ก่อน

            // URL หลังบ้านของคุณ
            const API_URL = 'http://10.4.53.25:4004/api/character_add';

            // ดึงค่าดื้อๆ จาก id ของ input แต่ละกล่อง
            const title = document.getElementById('charTitle').value;
            const personality = document.getElementById('charPersonality').value;
            const difficulty_level = document.getElementById('charLevel').value;

            // ดึงตั๋ว Token จาก LocalStorage ที่เราได้มาตอนล็อกอิน/ลงทะเบียน
            const token = localStorage.getItem('userToken');

            // แพ็คข้อมูลเตรียมส่ง (ฟิลด์ตามโครงสร้างตารางใหม่ที่คุณพิมพ์สร้างไว้)
            const charData = {
                title: title,
                personality: personality,
                avatar_path: uploadedAvatarPath, // 🌟 ใช้ค่าจากตัวแปรส่วนกลางที่เราแอบเซฟไว้จากฟังก์ชันแรก (ถ้าไม่ได้อัพรูปค่าจะเป็น null)
                difficulty_level: difficulty_level
            };

            try {
                // ยิงข้ามมาหา API ตัวใหม่นี้
                const response = await fetch('/api/character_add', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('userToken')}`
                    },
                    body: JSON.stringify(charData)
                });

                const result = await response.json();

                // เช็คผลลัพธ์ที่ตอบกลับมา
                if (response.ok) {
                    console.log("✅ เพิ่มตัวละครสำเร็จ!", result);
                    alert(result.message);

                    // สั่งโหลดตารางใหม่ให้ข้อมูลอัปเดตทันที (ถ้ามีฟังก์ชันนี้)
                    // if (typeof loadAICharacters === 'function') {
                    //     loadAICharacters();
                    // }

                    // (แถม) ล้างค่าในช่องให้ว่างเปล่าหลังเซฟเสร็จ
                    document.getElementById('charTitle').value = '';
                    document.getElementById('charPersonality').value = '';
                    document.getElementById('charLevel').value = '';
                    window.location.href = 'admin.html'
                } else {
                    console.error("❌ บันทึกไม่สำเร็จ:", result.message);
                    alert(`บันทึกไม่สำเร็จ: ${result.message}`);
                }

            } catch (error) {
                console.error("💥 เกิดข้อผิดพลาดในการเชื่อมต่อ:", error);
                alert("ไม่สามารถเชื่อมต่อกับ API หลังบ้านได้ กรุณาตรวจสอบเซิร์ฟเวอร์");
            }
        });
    }

});

