// frontend/components/navbar.js - Komponen Navigasi Global & Modal Pop-Up Login Sisa Kulkas AI
(function() {
    let currentUserSession = { logged_in: false, user: null };
    let intendedTargetUrl = null;

    // 1. Sisipkan Font & Style Modal Khusus ke <head>
    function injectModalStyles() {
        if (!document.getElementById('auth-modal-styles')) {
            const style = document.createElement('style');
            style.id = 'auth-modal-styles';
            style.innerHTML = `
                @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');

                .modal-overlay {
                    position: fixed;
                    inset: 0;
                    background: rgba(0, 0, 0, 0.65);
                    backdrop-filter: blur(6px);
                    display: none;
                    align-items: center;
                    justify-content: center;
                    z-index: 999999;
                    padding: 20px;
                    box-sizing: border-box;
                    animation: fadeIn 0.25s ease-out;
                }

                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }

                .modal-card {
                    background-color: #f7faeb;
                    max-width: 900px;
                    width: 100%;
                    border-radius: 32px;
                    display: flex;
                    align-items: stretch;
                    gap: 36px;
                    padding: 24px;
                    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
                    position: relative;
                    box-sizing: border-box;
                    max-height: 92vh;
                    overflow-y: auto;
                    font-family: 'Poppins', sans-serif;
                }

                /* Sisi Kiri: Foto Makanan Membulat Sesuai Desain */
                .modal-image-col {
                    flex: 1.1;
                    min-height: 520px;
                    border-radius: 26px;
                    overflow: hidden;
                    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
                }

                .modal-image-col img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    display: block;
                    border-radius: 26px;
                }

                /* Sisi Kanan: Form */
                .modal-form-col {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    padding-right: 12px;
                }

                .modal-close-btn {
                    position: absolute;
                    top: 18px;
                    right: 22px;
                    background: rgba(0, 0, 0, 0.06);
                    border: none;
                    width: 36px;
                    height: 36px;
                    border-radius: 50%;
                    font-size: 18px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #444;
                    font-weight: bold;
                    transition: background 0.2s, transform 0.1s;
                }

                .modal-close-btn:hover {
                    background: rgba(0, 0, 0, 0.12);
                    transform: scale(1.05);
                }

                .modal-title {
                    font-size: 32px;
                    font-weight: 800;
                    color: #0b110a;
                    text-align: center;
                    margin: 0 0 4px 0;
                    letter-spacing: -0.5px;
                }

                .modal-subtitle {
                    font-size: 13px;
                    color: #4b5563;
                    text-align: center;
                    margin-bottom: 20px;
                    line-height: 1.4;
                }

                .modal-input-pill {
                    width: 100%;
                    box-sizing: border-box;
                    padding: 12px 16px;
                    border: 1.5px solid #849673;
                    border-radius: 14px;
                    background-color: transparent;
                    font-size: 14px;
                    color: #1f2937;
                    outline: none;
                    font-family: inherit;
                    transition: all 0.2s ease;
                }

                .modal-input-pill::placeholder {
                    color: #b5c2ab;
                }

                .modal-input-pill:focus {
                    border-color: #4a6f34;
                    background-color: #ffffff;
                    box-shadow: 0 0 0 3px rgba(74, 111, 52, 0.15);
                }

                .modal-btn-submit {
                    width: 100%;
                    padding: 13px;
                    background-color: #55793e;
                    color: #ffffff;
                    border: none;
                    border-radius: 14px;
                    font-size: 15px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: background-color 0.2s ease, transform 0.1s ease;
                    box-shadow: 0 4px 10px rgba(85, 121, 62, 0.25);
                    font-family: inherit;
                }

                .modal-btn-submit:hover {
                    background-color: #456331;
                }

                .modal-btn-submit:active {
                    transform: scale(0.99);
                }

                .modal-btn-google {
                    width: 100%;
                    padding: 10px;
                    background-color: transparent;
                    border: 1.5px solid #849673;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 10px;
                    font-size: 14px;
                    color: #1f2937;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    font-family: inherit;
                }

                .modal-btn-google:hover {
                    background-color: #ffffff;
                    border-color: #55793e;
                }

                /* Responsif Mobile */
                @media (max-width: 820px) {
                    .modal-card {
                        flex-direction: column;
                        gap: 20px;
                        padding: 20px;
                    }
                    .modal-image-col {
                        display: none;
                    }
                    .modal-form-col {
                        padding-right: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
    }

    // 2. Fungsi Membuka Pop-Up Modal Login
    window.openLoginModal = function(targetUrl = null, featureName = null) {
        intendedTargetUrl = targetUrl;
        const modal = document.getElementById('global-auth-modal');
        const alertBox = document.getElementById('modal-login-alert');

        if (alertBox) {
            alertBox.style.display = 'none';
            alertBox.innerText = '';
        }

        if (modal) {
            modal.style.display = 'flex';
            const emailInput = document.getElementById('modal-email');
            if (emailInput) setTimeout(() => emailInput.focus(), 100);
        }
    };

    // 3. Fungsi Menutup Pop-Up Modal Login
    window.closeLoginModal = function() {
        const modal = document.getElementById('global-auth-modal');
        if (modal) modal.style.display = 'none';
        intendedTargetUrl = null;
    };

    // 4. Pencegat Navigasi Fitur Khusus Member
    window.guardFeatureNavigation = function(event, targetUrl, featureName) {
        if (!currentUserSession.logged_in) {
            event.preventDefault();
            window.openLoginModal(targetUrl, featureName);
            return false;
        }
        return true;
    };

    // 5. Inisialisasi Tampilan Navbar & Modal Persis Desain
    async function initNavbar() {
        injectModalStyles();

        // Atur style dasar
        document.body.style.margin = '0';
        document.body.style.fontFamily = 'Poppins, system-ui, -apple-system, sans-serif';

        // Cari atau buat wadah navbar di paling atas halaman
        let placeholder = document.getElementById('navbar-placeholder');
        if (!placeholder) {
            placeholder = document.createElement('div');
            placeholder.id = 'navbar-placeholder';
            if (document.body.firstChild) {
                document.body.insertBefore(placeholder, document.body.firstChild);
            } else {
                document.body.appendChild(placeholder);
            }
        }

        // Ambil data sesi dari backend
        try {
            const res = await fetch('/backend/user_session.php');
            currentUserSession = await res.json();
        } catch (e) {
            currentUserSession = { logged_in: false, user: null };
        }

        const isAuth = currentUserSession.logged_in;
        const lockIcon = isAuth ? '' : ' <span style="font-size: 11px; opacity: 0.85;">🔒</span>';

        // Render Navbar
        placeholder.innerHTML = `
            <nav style="background-color: #2e5a27; color: white; padding: 12px 24px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 2px 6px rgba(0,0,0,0.15); flex-wrap: wrap; gap: 10px;">
                <!-- Sisi Kiri: Logo & Navigasi Halaman -->
                <div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap;">
                    <a href="/frontend/views/recipes.html" style="font-size: 18px; font-weight: bold; text-decoration: none; color: white; display: flex; align-items: center; gap: 6px;">
                        <span>🍳</span> Sisa Kulkas AI
                    </a>
                    
                    <!-- Fitur Publik: Bebas Diakses Siapa Saja -->
                    <a href="/frontend/views/recipes.html" style="text-decoration: none; color: #e2f0df; font-weight: 500; font-size: 14px;">
                        Katalog Resep
                    </a>

                    <!-- Fitur Terkunci: Pop-up Login Jika Belum Masuk -->
                    <a href="/frontend/views/scanner.html" onclick="guardFeatureNavigation(event, '/frontend/views/scanner.html', 'Pindai Kulkas AI')" style="text-decoration: none; color: #e2f0df; font-weight: 500; font-size: 14px; display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        Pindai Kulkas (AI)${lockIcon}
                    </a>

                    <a href="/frontend/views/favorites.html" onclick="guardFeatureNavigation(event, '/frontend/views/favorites.html', 'Resep Favorit')" style="text-decoration: none; color: #e2f0df; font-weight: 500; font-size: 14px; display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        Resep Favorit${lockIcon}
                    </a>

                    <a href="/frontend/views/chat.html" onclick="guardFeatureNavigation(event, '/frontend/views/chat.html', 'Chef Kulkas Chatbot AI')" style="text-decoration: none; color: #e2f0df; font-weight: 500; font-size: 14px; display: flex; align-items: center; gap: 4px; cursor: pointer;">
                        Chef Kulkas AI${lockIcon}
                    </a>
                </div>

                <!-- Sisi Kanan: Status Akun -->
                <div id="nav-auth-section" style="display: flex; align-items: center; gap: 12px; font-size: 14px;">
                    ${
                        isAuth
                        ? `
                            <span style="color: white;">Halo, <strong>${String(currentUserSession.user.name).replaceAll('&','&amp;').replaceAll('<','&lt;')}</strong></span>
                            <a href="/frontend/views/dashboard.php" style="color: #d8edd4; text-decoration: underline; font-size: 13px;">Profil</a>
                            ${currentUserSession.user.role === 'admin' ? '<a href="/frontend/views/admin.php" style="background: #ffeeba; color: #856404; padding: 4px 10px; border-radius: 4px; text-decoration: none; font-size: 12px; font-weight: bold;">🛡️ Portal Admin</a>' : ''}
                            <a href="/backend/logout.php" style="color: #ffb4b4; text-decoration: none; font-weight: bold; font-size: 13px; margin-left: 6px; border: 1px solid #ffb4b4; padding: 3px 8px; border-radius: 4px;">Keluar</a>
                        `
                        : `
                            <span style="font-size: 12px; color: #c0dec0;">Mode Tamu</span>
                            <button type="button" onclick="openLoginModal()" style="background: transparent; color: white; border: 1px solid rgba(255,255,255,0.7); padding: 5px 14px; border-radius: 6px; font-size: 13px; font-weight: bold; cursor: pointer;">Masuk Akun</button>
                            <a href="/frontend/views/register.html" style="color: #2e5a27; background: #e2f0df; text-decoration: none; font-weight: bold; padding: 5px 14px; border-radius: 6px; font-size: 13px;">Daftar</a>
                        `
                    }
                </div>
            </nav>
        `;

        // 6. Pasang Pop-Up Modal Login Persis Desain Awal (Hanya dibuat 1 kali)
        if (!document.getElementById('global-auth-modal')) {
            const modalEl = document.createElement('div');
            modalEl.id = 'global-auth-modal';
            modalEl.className = 'modal-overlay';
            modalEl.innerHTML = `
                <div class="modal-card">
                    
                    <!-- Tombol Silang Tutup Modal -->
                    <button type="button" class="modal-close-btn" onclick="closeLoginModal()">✕</button>

                    <!-- Sisi Kiri: Foto Makanan Sesuai Desain Awal -->
                    <div class="modal-image-col">
                        <img src="/frontend/assets/login-food.jpg" alt="Makanan Lezat Sisa Kulkas AI">
                    </div>

                    <!-- Sisi Kanan: Formulir Masuk Sesuai Desain Awal -->
                    <div class="modal-form-col">
                        <h1 class="modal-title">Mulai Sekarang</h1>
                        <p class="modal-subtitle">Silahkan Masuk ke Akun Anda untuk Melanjutkan</p>

                        <!-- Alert Box Pesan Error/Sukses -->
                        <div id="modal-login-alert" style="display: none; background: #fde8e8; color: #c0392b; border: 1px solid #f8b4b4; padding: 9px 12px; border-radius: 10px; font-size: 13px; margin-bottom: 14px; text-align: center;"></div>

                        <form onsubmit="handleModalLogin(event)">
                            
                            <!-- Kolom Email -->
                            <div style="margin-bottom: 14px;">
                                <label style="display: block; font-size: 13px; font-weight: 600; color: #111827; margin-bottom: 6px;">Email</label>
                                <input type="email" id="modal-email" required class="modal-input-pill" placeholder="Masukan Email anda">
                            </div>

                            <!-- Kolom Kata Sandi + Forgot Password -->
                            <div style="margin-bottom: 14px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                                    <label style="font-size: 13px; font-weight: 600; color: #111827;">Kata Sandi</label>
                                    <a href="/frontend/views/forgot_password.html" style="font-size: 12px; color: #0284c7; text-decoration: none; font-weight: 500;">Forgot Password?</a>
                                </div>
                                <input type="password" id="modal-password" required class="modal-input-pill" placeholder="Masukan Kata Sandi Anda">
                            </div>

                            <!-- Checkbox Persetujuan -->
                            <div style="display: flex; align-items: center; gap: 8px; margin-top: 10px; margin-bottom: 18px;">
                                <input type="checkbox" id="modal-terms" checked required style="width: 16px; height: 16px; accent-color: #55793e; cursor: pointer;">
                                <label for="modal-terms" style="font-size: 12px; color: #1f2937; cursor: pointer;">I agree to the Terms & Privacy</label>
                            </div>

                            <!-- Tombol Submit Log In -->
                            <button type="submit" id="modal-submit-btn" class="modal-btn-submit">Log In</button>

                            <!-- Tautan Sign Up -->
                            <p style="text-align: center; font-size: 13px; color: #374151; margin-top: 14px; margin-bottom: 12px;">
                                Belum punya akun? <a href="/frontend/views/register.html" style="color: #0284c7; text-decoration: none; font-weight: 600;">Sign Up</a>
                            </p>

                            <!-- Pembatas "or" -->
                            <div style="display: flex; align-items: center; margin: 8px 0 12px 0; color: #9ca3af; font-size: 12px;">
                                <div style="flex: 1; height: 1px; background: #cbd5e1;"></div>
                                <span style="padding: 0 10px; color: #6b7280;">or</span>
                                <div style="flex: 1; height: 1px; background: #cbd5e1;"></div>
                            </div>

                            <!-- Tombol Login with Google -->
                            <button type="button" class="modal-btn-google" onclick="alert('Fitur Google Login adalah mockup prototipe sesuai PRD. Silakan login langsung menggunakan email dan password!')">
                                <svg width="18" height="18" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3h3.86c2.26-2.09 3.68-5.17 3.68-9.1z"/>
                                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.31 21.36 7.37 24 12 24z"/>
                                    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
                                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.31 2.64 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                                </svg>
                                <span>Login with <strong>Google</strong></span>
                            </button>

                        </form>
                    </div>

                </div>
            `;

            // Tutup jika klik area hitam di luar modal
            modalEl.addEventListener('click', function(e) {
                if (e.target === modalEl) {
                    closeLoginModal();
                }
            });

            document.body.appendChild(modalEl);
        }
    }

    // 7. Handler Pengiriman Form Login dari Pop-Up
    window.handleModalLogin = async function(event) {
        event.preventDefault();
        const email = document.getElementById('modal-email').value.trim();
        const password = document.getElementById('modal-password').value;
        const alertBox = document.getElementById('modal-login-alert');
        const submitBtn = document.getElementById('modal-submit-btn');

        alertBox.style.display = 'none';
        submitBtn.disabled = true;
        submitBtn.innerText = 'Memeriksa akun...';

        try {
            const res = await sessionPost('/backend/login.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({ email: email, password: password })
            });

            const data = await res.json();

            if (data.success) {
                alertBox.style.background = '#def7ec';
                alertBox.style.color = '#03543f';
                alertBox.style.borderColor = '#bcf0da';
                alertBox.innerText = '✓ Login berhasil! Mengalihkan...';
                alertBox.style.display = 'block';

                setTimeout(() => {
                    if (intendedTargetUrl && data.user.role!=='admin') {
                        window.location.href = intendedTargetUrl;
                    } else if (data.redirect) {
                        window.location.href = data.redirect;
                    } else {
                        window.location.reload();
                    }
                }, 700);
            } else {
                alertBox.style.background = '#fde8e8';
                alertBox.style.color = '#c0392b';
                alertBox.style.borderColor = '#f8b4b4';
                alertBox.innerText = '⚠ ' + data.message;
                alertBox.style.display = 'block';
                submitBtn.disabled = false;
                submitBtn.innerText = 'Log In';
            }
        } catch (err) {
            alertBox.style.background = '#fde8e8';
            alertBox.style.color = '#c0392b';
            alertBox.style.borderColor = '#f8b4b4';
            alertBox.innerText = 'Gagal menghubungi server. Silakan coba lagi.';
            alertBox.style.display = 'block';
            submitBtn.disabled = false;
            submitBtn.innerText = 'Log In';
        }
    };

    // Jalankan segera
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initNavbar);
    } else {
        initNavbar();
    }
})();
